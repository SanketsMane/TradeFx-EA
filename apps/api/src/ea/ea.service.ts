import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'node:crypto';
import { EaAccountType, LicenseStatus, Platform, Prisma, Side } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { normalizeLicenseCode } from '../common/license-code';
import { AuditService } from '../common/audit/audit.service';
import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
import { EaVerifyDto } from './dto/ea-verify.dto';
import { EaTradesDto } from './dto/ea-trades.dto';

/** How often the EA must re-verify (seconds). It keeps trading between checks. */
const CHECK_IN_SECONDS = 3600;
/** Grace period: if the server is unreachable, the EA may keep trading this long. */
const OFFLINE_GRACE_SECONDS = 6 * 3600;

export type VerifyResult =
  | { allowed: true; reason: null; checkInSeconds: number; graceSeconds: number; nonce: string; sig: string }
  | { allowed: false; reason: string };

@Injectable()
export class EaService {
  private readonly log = new Logger('EaService');
  private readonly secret: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    config: ConfigService,
  ) {
    // Dedicated signing secret; falls back to the JWT secret so the app still boots.
    this.secret = config.get<string>('EA_SIGNING_SECRET') || config.get<string>('JWT_SECRET') || 'dev-ea-secret';
  }

  /** Signs an allow response so the EA can confirm it came from our server. */
  private sign(parts: string[]): string {
    return createHmac('sha256', this.secret).update(parts.join('|')).digest('hex');
  }

  /** Decide whether this EA, on this account, may trade — and bind on first use. */
  async verify(dto: EaVerifyDto, ip?: string): Promise<VerifyResult> {
    const code = normalizeLicenseCode(dto.code);
    const login = dto.login.trim();
    const accountType = dto.accountType as EaAccountType;

    const license = await this.prisma.botLicense.findUnique({
      where: { code },
      include: { eaActivation: true },
    });
    if (!license) return { allowed: false, reason: 'Invalid licence code' };
    if (license.status === LicenseStatus.REVOKED) return { allowed: false, reason: 'Licence revoked' };
    if (license.status === LicenseStatus.SUSPENDED) return { allowed: false, reason: 'Licence suspended' };
    if (license.expiresAt && license.expiresAt.getTime() < Date.now()) {
      if (license.status !== LicenseStatus.EXPIRED) {
        await this.prisma.botLicense.update({ where: { id: license.id }, data: { status: LicenseStatus.EXPIRED } });
      }
      return { allowed: false, reason: 'Licence expired' };
    }

    // Only overwrite fields the EA actually sent, so a light re-check never
    // wipes the last known balance/equity shown on the monitor.
    const snapshot: Prisma.EaActivationUpdateInput = { lastSeenAt: new Date(), lastIp: ip ?? null };
    if (dto.eaVersion != null) snapshot.eaVersion = dto.eaVersion;
    if (dto.balance != null) snapshot.balance = new Prisma.Decimal(dto.balance);
    if (dto.equity != null) snapshot.equity = new Prisma.Decimal(dto.equity);
    if (dto.openPositions != null) snapshot.openPositions = dto.openPositions;

    const act = license.eaActivation;
    if (!act) {
      // First run: bind the licence to THIS account.
      await this.prisma.$transaction([
        this.prisma.eaActivation.create({
          data: {
            licenseId: license.id,
            accountLogin: login,
            accountType,
            broker: dto.broker ?? null,
            server: dto.server,
            platform: (dto.platform as Platform) ?? Platform.MT5,
            eaVersion: dto.eaVersion ?? null,
            balance: dto.balance != null ? new Prisma.Decimal(dto.balance) : null,
            equity: dto.equity != null ? new Prisma.Decimal(dto.equity) : null,
            openPositions: dto.openPositions ?? 0,
            lastIp: ip ?? null,
            lastSeenAt: new Date(),
          },
        }),
        this.prisma.botLicense.update({
          where: { id: license.id },
          data:
            license.status === LicenseStatus.UNASSIGNED
              ? { status: LicenseStatus.ACTIVE, activatedAt: new Date() }
              : {},
        }),
      ]);
      this.log.log(`licence ${code} bound to account ${login} (${accountType})`);
      // Tell the customer their EA is live (best-effort, never blocks the EA).
      await this.notifications.createForUsers([license.userId], {
        type: 'INFO',
        title: 'Expert Advisor activated',
        body: `Your ${license.productName} is now live on account ${login} (${accountType.toLowerCase()}).`,
        meta: { kind: 'ea_activated', licenseId: license.id },
      });
      return this.allow(code, login);
    }

    if (act.status === 'BLOCKED') return { allowed: false, reason: 'This installation has been blocked' };
    if (act.accountLogin !== login || act.accountType !== accountType) {
      return { allowed: false, reason: 'Licence is already in use on a different account' };
    }

    // If the activation was pre-registered in the portal (account number only),
    // the broker server is unknown until the EA first reports it. Fill it in on
    // first contact without overwriting an already-known server on later checks.
    if (act.server == null && dto.server) snapshot.server = dto.server;
    if (act.broker == null && dto.broker != null) snapshot.broker = dto.broker;
    if (dto.platform != null) snapshot.platform = dto.platform as Platform;

    await this.prisma.eaActivation.update({ where: { id: act.id }, data: snapshot });
    return this.allow(code, login);
  }

  private allow(code: string, login: string): VerifyResult {
    const nonce = `${Date.now()}`;
    return {
      allowed: true,
      reason: null,
      checkInSeconds: CHECK_IN_SECONDS,
      graceSeconds: OFFLINE_GRACE_SECONDS,
      nonce,
      sig: this.sign([code, login, 'ALLOW', nonce]),
    };
  }

  /** The activation for a (code, login) pair, if it exists and matches. */
  private async matchedActivation(code: string, login: string) {
    const license = await this.prisma.botLicense.findUnique({
      where: { code: normalizeLicenseCode(code) },
      include: { eaActivation: true },
    });
    const act = license?.eaActivation;
    if (!act || act.status === 'BLOCKED' || act.accountLogin !== login.trim()) return null;
    return act;
  }

  /** Store the EA's trades (idempotent upsert by ticket). */
  async ingestTrades(dto: EaTradesDto): Promise<{ stored: number }> {
    const act = await this.matchedActivation(dto.code, dto.login);
    if (!act) return { stored: 0 };
    const hadTradesBefore = await this.prisma.eaTrade.count({ where: { activationId: act.id } });
    let stored = 0;
    for (const t of dto.trades) {
      const data = {
        strategy: t.strategy ?? null,
        symbol: t.symbol,
        side: t.side as Side,
        lots: new Prisma.Decimal(t.lots),
        openPrice: new Prisma.Decimal(t.openPrice),
        openTime: new Date(t.openTime),
        sl: t.sl != null ? new Prisma.Decimal(t.sl) : null,
        tp: t.tp != null ? new Prisma.Decimal(t.tp) : null,
        closePrice: t.closePrice != null ? new Prisma.Decimal(t.closePrice) : null,
        closeTime: t.closeTime ? new Date(t.closeTime) : null,
        profit: t.profit != null ? new Prisma.Decimal(t.profit) : null,
        reason: t.reason ?? null,
        open: t.open ?? t.closeTime == null,
      };
      await this.prisma.eaTrade.upsert({
        where: { activationId_ticket: { activationId: act.id, ticket: t.ticket } },
        create: { activationId: act.id, ticket: t.ticket, ...data },
        update: data,
      });
      stored++;
    }
    await this.prisma.eaActivation.update({ where: { id: act.id }, data: { lastSeenAt: new Date() } });
    if (hadTradesBefore === 0 && stored > 0) void this.notifyFirstTrade(act.id, dto.trades);
    return { stored };
  }

  /** Send the one-time "first trade" email (best-effort). */
  private async notifyFirstTrade(activationId: string, trades: EaTradesDto['trades']) {
    try {
      const first = [...trades].sort((a, b) => a.openTime.localeCompare(b.openTime))[0];
      if (!first) return;
      const a = await this.prisma.eaActivation.findUnique({
        where: { id: activationId },
        include: { license: { select: { productName: true, user: { select: { email: true, fullName: true } } } } },
      });
      if (!a) return;
      await this.mail.sendEaFirstTrade({
        account: a.accountLogin,
        product: a.license.productName,
        customer: a.license.user?.email,
        symbol: first.symbol,
        side: first.side,
        lots: first.lots,
        openPrice: first.openPrice,
        openTime: first.openTime,
        strategy: first.strategy,
      });
    } catch (e) {
      this.log.warn(`first-trade email failed: ${String(e)}`);
    }
  }

  // ---- admin monitor (called by the dashboard, JWT-protected) -------------

  async listActivations() {
    const rows = await this.prisma.eaActivation.findMany({
      orderBy: { lastSeenAt: 'desc' },
      include: {
        license: { select: { code: true, productName: true, status: true, user: { select: { email: true, fullName: true } } } },
        _count: { select: { trades: true } },
      },
    });
    const now = Date.now();
    return rows.map((r) => ({
      id: r.id,
      account: r.accountLogin,
      accountType: r.accountType,
      broker: r.broker,
      server: r.server,
      platform: r.platform,
      status: r.status,
      eaVersion: r.eaVersion,
      showcase: r.showcase,
      balance: r.balance,
      equity: r.equity,
      openPositions: r.openPositions,
      lastSeenAt: r.lastSeenAt,
      online: r.lastSeenAt ? now - r.lastSeenAt.getTime() < 3 * CHECK_IN_SECONDS * 1000 : false,
      tradeCount: r._count.trades,
      customer: r.license.user,
      product: r.license.productName,
      licenseCode: r.license.code,
    }));
  }

  async recentTrades(activationId: string, limit = 200) {
    return this.prisma.eaTrade.findMany({
      where: { activationId },
      orderBy: { openTime: 'desc' },
      take: Math.min(limit, 1000),
    });
  }

  /**
   * Set (or clear) which activation is the PUBLIC performance showcase.
   * At most one activation is the showcase at a time: turning one on turns
   * every other one off, in a single transaction. Staff-only (enforced by the
   * global guard on the controller route).
   */
  async setShowcase(activationId: string, on: boolean, actorId?: string) {
    const activation = await this.prisma.eaActivation.findUnique({ where: { id: activationId } });
    if (!activation) throw new NotFoundException('Activation not found');

    await this.prisma.$transaction(async (tx) => {
      if (on) {
        // Clear any existing showcase first, then flag this one — one at a time.
        await tx.eaActivation.updateMany({
          where: { showcase: true, id: { not: activationId } },
          data: { showcase: false },
        });
        await tx.eaActivation.update({ where: { id: activationId }, data: { showcase: true } });
      } else {
        await tx.eaActivation.update({ where: { id: activationId }, data: { showcase: false } });
      }
    });

    await this.audit.log({
      userId: actorId,
      action: on ? 'EA_SHOWCASE_SET' : 'EA_SHOWCASE_CLEARED',
      entityType: 'EaActivation',
      entityId: activationId,
    });

    return { id: activationId, showcase: on };
  }
}
