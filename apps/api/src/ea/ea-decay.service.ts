import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
import { sumProfit } from '../common/ea-metrics';

/**
 * Watches per-strategy performance on live EAs and warns the owner when one
 * strategy's realised P&L turns sharply negative over a rolling window.
 *
 * Motivation: a strategy can be profitable in one market regime and bleed in
 * another (e.g. S9/S13 on Sanket's Gold decayed when the regime shifted). The
 * backtest cannot see that in real time; the live trade stream can. This sweep
 * reads closed trades from `ea_trades`, groups them by `strategy`, and alerts
 * once per (activation, strategy) cooldown when a strategy is both active enough
 * (>= min trades) and losing more than the threshold.
 *
 * It is advisory only: it never disables a strategy or touches trading. Dedup is
 * by a recent STRATEGY_DECAY notification carrying the same activation+strategy
 * in `meta`, so a persistent loss is not re-alerted every sweep.
 *
 * Plain interval, like EaLivenessService: single instance, idempotent sweep.
 */
@Injectable()
export class EaDecayService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(EaDecayService.name);
  private timer: ReturnType<typeof setInterval> | null = null;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly notifications: NotificationsService,
    private readonly config: ConfigService,
  ) {}

  private num(key: string, fallback: number): number {
    const raw = this.config.get<string>(key);
    const n = raw == null ? NaN : Number(raw);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  }

  /** Rolling window of closed trades to judge a strategy on. Default 7 days. */
  get windowDays(): number {
    return this.num('EA_DECAY_WINDOW_DAYS', 7);
  }

  /** Minimum closed trades in the window before a verdict is meaningful. */
  get minTrades(): number {
    return this.num('EA_DECAY_MIN_TRADES', 5);
  }

  /**
   * Loss threshold. A strategy alerts when its net P&L over the window is at or
   * below the NEGATIVE of this value (default 50 => alert at net <= -50). Stored
   * as a positive magnitude in config for readability.
   */
  get lossThreshold(): number {
    return this.num('EA_DECAY_LOSS_THRESHOLD', 50);
  }

  /** Cooldown before the same (activation, strategy) can alert again. Default 3 days. */
  get cooldownDays(): number {
    return this.num('EA_DECAY_COOLDOWN_DAYS', 3);
  }

  private get enabled(): boolean {
    return (this.config.get<string>('EA_DECAY_ALERTS') ?? 'true').toLowerCase() !== 'false';
  }

  onApplicationBootstrap(): void {
    if (!this.enabled) {
      this.logger.log('EA strategy-decay alerts disabled (EA_DECAY_ALERTS=false)');
      return;
    }
    const everyMin = this.num('EA_DECAY_CHECK_MINUTES', 360);
    this.timer = setInterval(() => void this.tick(), everyMin * 60_000);
    this.timer.unref?.();
    this.logger.log(
      `EA decay watch on: window ${this.windowDays}d, loss <= -${this.lossThreshold}, ` +
        `min ${this.minTrades} trades, cooldown ${this.cooldownDays}d, sweep every ${everyMin}m`,
    );
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const r = await this.sweep();
      if (r.alerted) this.logger.log(`EA decay: ${r.alerted} strategy alert(s) raised`);
    } catch (e) {
      this.logger.error(`EA decay sweep failed: ${e instanceof Error ? e.message : e}`);
    } finally {
      this.running = false;
    }
  }

  /**
   * One pass: for every active activation, group its closed trades in the window
   * by strategy and alert the owner about each losing strategy (subject to the
   * cooldown). Returns counts for tests. Safe to call repeatedly.
   */
  async sweep(now: Date = new Date()): Promise<{ scanned: number; alerted: number }> {
    const since = new Date(now.getTime() - this.windowDays * 86_400_000);
    const cooldownSince = new Date(now.getTime() - this.cooldownDays * 86_400_000);
    const threshold = new Prisma.Decimal(-this.lossThreshold);

    const activations = await this.prisma.eaActivation.findMany({
      where: { status: 'ACTIVE' },
      select: {
        id: true,
        accountLogin: true,
        license: {
          select: { productName: true, user: { select: { id: true, email: true } } },
        },
      },
    });

    let alerted = 0;
    for (const a of activations) {
      // Closed, realised trades in the window. Open trades carry floating P&L
      // that must not drive a decay verdict.
      const trades = await this.prisma.eaTrade.findMany({
        where: {
          activationId: a.id,
          open: false,
          closeTime: { gte: since },
          strategy: { not: null },
        },
        select: { strategy: true, profit: true },
      });
      if (!trades.length) continue;

      // Group by strategy.
      const byStrategy = new Map<string, { profit: Prisma.Decimal | null }[]>();
      for (const t of trades) {
        const key = t.strategy as string;
        const arr = byStrategy.get(key) ?? [];
        arr.push({ profit: t.profit });
        byStrategy.set(key, arr);
      }

      for (const [strategy, rows] of byStrategy) {
        if (rows.length < this.minTrades) continue;
        const net = sumProfit(rows);
        if (net.greaterThan(threshold)) continue; // net > -threshold => not losing enough

        // Dedup: skip if we already alerted this (activation, strategy) within cooldown.
        const recent = await this.prisma.notification.findFirst({
          where: {
            type: NotificationType.STRATEGY_DECAY,
            createdAt: { gte: cooldownSince },
            meta: { path: ['activationId'], equals: a.id },
          },
          select: { id: true, meta: true },
        });
        if (recent && (recent.meta as { strategy?: string } | null)?.strategy === strategy) {
          continue;
        }

        const userId = a.license.user?.id;
        const email = a.license.user?.email;
        const productName = a.license.productName;
        const netStr = net.toFixed(2);

        if (userId) {
          await this.notifications.createForUsers([userId], {
            type: NotificationType.STRATEGY_DECAY,
            title: `${strategy} is losing on ${productName}`,
            body: `Strategy ${strategy} has a net P&L of ${netStr} over ${rows.length} closed trades in the last ${this.windowDays} days on account ${a.accountLogin}.`,
            meta: {
              activationId: a.id,
              accountLogin: a.accountLogin,
              strategy,
              windowDays: this.windowDays,
              tradeCount: rows.length,
              netProfit: netStr,
            },
          });
        }
        if (email) {
          await this.mail.sendStrategyDecay(email, {
            productName,
            accountLogin: a.accountLogin,
            strategy,
            windowDays: this.windowDays,
            tradeCount: rows.length,
            netProfit: netStr,
          });
        }
        alerted++;
      }
    }

    return { scanned: activations.length, alerted };
  }
}
