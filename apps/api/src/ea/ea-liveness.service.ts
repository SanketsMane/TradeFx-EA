import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';

/**
 * Watches activated EAs and alerts the owner when one stops checking in.
 *
 * `lastSeenAt` is refreshed on every EA verify/telemetry call (see EaService), so
 * a stale `lastSeenAt` means the EA — or the VPS/terminal it runs on — is down.
 * We email the customer once per outage (deduped by `offlineAlertAt`) and again
 * when it recovers. Email is best-effort and never blocks the sweep.
 *
 * Runs on a plain interval rather than a cron dependency: production is a single
 * instance, and the sweep is idempotent, so there is nothing to coordinate.
 */
@Injectable()
export class EaLivenessService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(EaLivenessService.name);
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

  /** Minutes of silence before an EA counts as offline. Defaults to 3 hours. */
  get offlineMinutes(): number {
    return this.num('EA_OFFLINE_MINUTES', 180);
  }

  private get enabled(): boolean {
    return (this.config.get<string>('EA_OFFLINE_ALERTS') ?? 'true').toLowerCase() !== 'false';
  }

  onApplicationBootstrap(): void {
    if (!this.enabled) {
      this.logger.log('EA offline alerts disabled (EA_OFFLINE_ALERTS=false)');
      return;
    }
    const everyMin = this.num('EA_LIVENESS_CHECK_MINUTES', 15);
    this.timer = setInterval(() => void this.tick(), everyMin * 60_000);
    // Node keeps the event loop alive for timers; let the process exit cleanly.
    this.timer.unref?.();
    this.logger.log(`EA offline watch on: threshold ${this.offlineMinutes}m, sweep every ${everyMin}m`);
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  /** Guarded wrapper so overlapping ticks never run concurrently. */
  private async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const r = await this.sweep();
      if (r.offline || r.recovered) {
        this.logger.log(`EA liveness: ${r.offline} went offline, ${r.recovered} recovered`);
      }
    } catch (e) {
      this.logger.error(`EA liveness sweep failed: ${e instanceof Error ? e.message : e}`);
    } finally {
      this.running = false;
    }
  }

  /**
   * One pass: alert newly-offline EAs, then clear and notify recovered ones.
   * Returns counts so it is easy to assert in tests. Safe to call repeatedly.
   */
  async sweep(now: Date = new Date()): Promise<{ offline: number; recovered: number }> {
    const cutoff = new Date(now.getTime() - this.offlineMinutes * 60_000);
    const select = {
      id: true,
      accountLogin: true,
      lastSeenAt: true,
      license: {
        select: {
          productName: true,
          user: { select: { id: true, email: true } },
        },
      },
    } as const;

    // Newly offline: active, has reported before (lastSeenAt not null — a null
    // never satisfies `lt`), silent past the cutoff, and not already alerted.
    const offline = await this.prisma.eaActivation.findMany({
      where: { status: 'ACTIVE', offlineAlertAt: null, lastSeenAt: { lt: cutoff } },
      select,
    });

    let offlineCount = 0;
    for (const a of offline) {
      // Claim it first so a crash mid-loop can't re-alert the same outage.
      const claimed = await this.prisma.eaActivation.updateMany({
        where: { id: a.id, offlineAlertAt: null },
        data: { offlineAlertAt: now },
      });
      if (claimed.count === 0) continue;
      offlineCount++;

      const silentMin = a.lastSeenAt
        ? Math.max(1, Math.round((now.getTime() - a.lastSeenAt.getTime()) / 60_000))
        : this.offlineMinutes;
      const userId = a.license.user?.id;
      const email = a.license.user?.email;
      const productName = a.license.productName;

      if (userId) {
        await this.notifications.createForUsers([userId], {
          type: NotificationType.ACCOUNT_OFFLINE,
          title: `${productName} is offline`,
          body: `Account ${a.accountLogin} has not reported for about ${silentMin} minutes.`,
          meta: { activationId: a.id, accountLogin: a.accountLogin },
        });
      }
      if (email) {
        await this.mail.sendEaOffline(email, {
          productName,
          accountLogin: a.accountLogin,
          minutes: silentMin,
        });
      }
    }

    // Recovered: we had alerted, and it has checked in again within the window.
    const recovered = await this.prisma.eaActivation.findMany({
      where: { status: 'ACTIVE', offlineAlertAt: { not: null }, lastSeenAt: { gte: cutoff } },
      select,
    });

    let recoveredCount = 0;
    for (const a of recovered) {
      const cleared = await this.prisma.eaActivation.updateMany({
        where: { id: a.id, offlineAlertAt: { not: null } },
        data: { offlineAlertAt: null },
      });
      if (cleared.count === 0) continue;
      recoveredCount++;

      const userId = a.license.user?.id;
      const email = a.license.user?.email;
      const productName = a.license.productName;

      if (userId) {
        await this.notifications.createForUsers([userId], {
          type: NotificationType.ACCOUNT_ONLINE,
          title: `${productName} is back online`,
          body: `Account ${a.accountLogin} is reporting again.`,
          meta: { activationId: a.id, accountLogin: a.accountLogin },
        });
      }
      if (email) {
        await this.mail.sendEaRecovered(email, { productName, accountLogin: a.accountLogin });
      }
    }

    return { offline: offlineCount, recovered: recoveredCount };
  }
}
