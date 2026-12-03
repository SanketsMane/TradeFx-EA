import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  EaTrade,
  LicenseStatus,
  Prisma,
  Role,
  SizingMode,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { AccountsService } from '../accounts/accounts.service';
import { CopiersService } from '../copiers/copiers.service';
import { Actor } from '../common/scope';
import { isValidLicenseCode, normalizeLicenseCode } from '../common/license-code';
import { LinkAccountDto } from './dto/link-account.dto';

const LICENSE_VIEW = {
  id: true,
  code: true,
  productSlug: true,
  productName: true,
  status: true,
  issuedAt: true,
  activatedAt: true,
  expiresAt: true,
  linkedAccount: {
    select: { id: true, label: true, login: true, platform: true },
  },
} satisfies Prisma.BotLicenseSelect;

const ACCOUNT_VIEW = {
  id: true,
  label: true,
  login: true,
  server: true,
  platform: true,
  status: true,
  marginMode: true,
  currency: true,
} satisfies Prisma.AccountSelect;

function startOfToday(): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/** The online window: an EA that checked in within 3 hours is "live". */
const ONLINE_WINDOW_MS = 3 * 60 * 60 * 1000;

/** Serialise an EaTrade for the portal — decimals as strings, dates as ISO. */
export function serializeEaTrade(t: EaTrade) {
  return {
    id: t.id,
    ticket: t.ticket,
    strategy: t.strategy,
    symbol: t.symbol,
    side: t.side,
    lots: t.lots.toString(),
    openPrice: t.openPrice.toString(),
    openTime: t.openTime.toISOString(),
    sl: t.sl?.toString() ?? null,
    tp: t.tp?.toString() ?? null,
    closePrice: t.closePrice?.toString() ?? null,
    closeTime: t.closeTime?.toISOString() ?? null,
    profit: t.profit?.toString() ?? null,
    reason: t.reason,
    open: t.open,
  };
}

function sumProfit(rows: { profit: Prisma.Decimal | null }[]): Prisma.Decimal {
  return rows.reduce((acc, r) => acc.plus(r.profit ?? 0), new Prisma.Decimal(0));
}

@Injectable()
export class PortalService {
  private readonly logger = new Logger(PortalService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly accounts: AccountsService,
    private readonly copiers: CopiersService,
  ) {}

  // -------------------------------------------------------------------------
  // Licences
  // -------------------------------------------------------------------------
  listLicenses(actor: Actor) {
    return this.prisma.botLicense.findMany({
      where: { userId: actor.sub },
      orderBy: { issuedAt: 'desc' },
      select: LICENSE_VIEW,
    });
  }

  async getLicense(id: string, actor: Actor) {
    const license = await this.prisma.botLicense.findFirst({
      where: { id, userId: actor.sub },
      select: LICENSE_VIEW,
    });
    if (!license) throw new NotFoundException('Licence not found');
    return license;
  }

  // -------------------------------------------------------------------------
  // Performance
  // -------------------------------------------------------------------------

  /**
   * The customer's own EA installation for a licence, scoped to the caller.
   * Returns null when the EA has never connected (nothing to show yet).
   */
  private async activationForLicense(licenseId: string, actor: Actor) {
    const license = await this.prisma.botLicense.findFirst({
      where: { id: licenseId, userId: actor.sub },
      include: { eaActivation: true, linkedAccount: true },
    });
    if (!license) throw new NotFoundException('Licence not found');
    return license;
  }

  /**
   * Headline numbers for one licence, sourced from the EA's own telemetry
   * (EaActivation snapshot + EaTrade rows) — not the copier pipeline. Balance,
   * equity and open positions come from the EA's last check-in; realised P/L is
   * summed from closed trades with exact Decimal maths.
   */
  async performance(licenseId: string, actor: Actor) {
    const license = await this.activationForLicense(licenseId, actor);
    const activation = license.eaActivation;
    if (!activation) {
      throw new BadRequestException('This bot has not connected to a trading account yet.');
    }

    const midnight = startOfToday();
    const [closed, todayClosed, openCount, tradesToday, lastTrade] = await Promise.all([
      this.prisma.eaTrade.findMany({
        where: { activationId: activation.id, open: false },
        select: { profit: true },
      }),
      this.prisma.eaTrade.findMany({
        where: { activationId: activation.id, open: false, closeTime: { gte: midnight } },
        select: { profit: true },
      }),
      this.prisma.eaTrade.count({ where: { activationId: activation.id, open: true } }),
      this.prisma.eaTrade.count({
        where: { activationId: activation.id, openTime: { gte: midnight } },
      }),
      this.prisma.eaTrade.findFirst({
        where: { activationId: activation.id },
        orderBy: { openTime: 'desc' },
        select: { openTime: true },
      }),
    ]);

    const totalPnl = sumProfit(closed);
    const dailyPnl = sumProfit(todayClosed);
    const wins = closed.filter((r) => r.profit != null && new Prisma.Decimal(r.profit).gt(0)).length;

    const equity = new Prisma.Decimal(activation.equity ?? 0);
    const balance = new Prisma.Decimal(activation.balance ?? 0);
    const openingEquity = equity.minus(dailyPnl);
    const dailyRoiPct = openingEquity.gt(0)
      ? dailyPnl.div(openingEquity).times(100).toDecimalPlaces(2).toNumber()
      : 0;

    const online = activation.lastSeenAt
      ? Date.now() - activation.lastSeenAt.getTime() < ONLINE_WINDOW_MS
      : false;

    return {
      licenseId: license.id,
      productName: license.productName,
      accountLabel: license.linkedAccount?.label ?? `Account ${activation.accountLogin}`,
      accountLogin: activation.accountLogin,
      accountType: activation.accountType,
      currency: license.linkedAccount?.currency ?? 'USD',
      balance: balance.toFixed(2),
      equity: equity.toFixed(2),
      dailyRoiPct,
      dailyPnl: dailyPnl.toFixed(2),
      totalPnl: totalPnl.toFixed(2),
      openPositions: openCount || activation.openPositions,
      trades: closed.length,
      winRate: closed.length ? wins / closed.length : 0,
      lastTradeAt: lastTrade?.openTime.toISOString() ?? null,
      tradesToday,
      online,
      lastSeenAt: activation.lastSeenAt?.toISOString() ?? null,
      eaVersion: activation.eaVersion,
    };
  }

  /** The EA's current open positions for one licence (the live view). */
  async liveTrades(licenseId: string, actor: Actor) {
    const license = await this.activationForLicense(licenseId, actor);
    const activation = license.eaActivation;
    if (!activation) return { items: [], openPositions: 0, online: false, lastSeenAt: null };
    const items = await this.prisma.eaTrade.findMany({
      where: { activationId: activation.id, open: true },
      orderBy: { openTime: 'desc' },
    });
    const online = activation.lastSeenAt
      ? Date.now() - activation.lastSeenAt.getTime() < ONLINE_WINDOW_MS
      : false;
    return {
      items: items.map(serializeEaTrade),
      openPositions: items.length,
      online,
      lastSeenAt: activation.lastSeenAt?.toISOString() ?? null,
    };
  }

  async overview(actor: Actor) {
    const licenses = await this.prisma.botLicense.findMany({
      where: { userId: actor.sub, eaActivation: { isNot: null } },
      select: { id: true },
    });

    const performance = await Promise.all(
      licenses.map((l) => this.performance(l.id, actor).catch(() => null)),
    );
    const rows = performance.filter((p): p is NonNullable<typeof p> => p !== null);

    const linkedAccounts = await this.prisma.account.count({
      where: { ownerId: actor.sub, deletedAt: null },
    });

    const totalEquity = rows.reduce((a, r) => a + Number(r.equity), 0);
    const dailyPnl = rows.reduce((a, r) => a + Number(r.dailyPnl), 0);
    const openingEquity = totalEquity - dailyPnl;

    return {
      activeBots: rows.length,
      linkedAccounts,
      // Mixed-currency portfolios would need conversion; until we support
      // that, report the first account's currency and keep the sum simple.
      currency: rows[0]?.currency ?? 'USD',
      totalEquity: totalEquity.toFixed(2),
      dailyPnl: dailyPnl.toFixed(2),
      dailyRoiPct: openingEquity > 0 ? Number(((dailyPnl / openingEquity) * 100).toFixed(2)) : 0,
      performance: rows,
    };
  }

  /** Every trade the Expert Advisor has placed, newest first (EA telemetry). */
  async statement(licenseId: string, actor: Actor, limit = 100, offset = 0) {
    const license = await this.activationForLicense(licenseId, actor);
    const activation = license.eaActivation;
    if (!activation) return { items: [], total: 0 };

    const where = { activationId: activation.id };
    const [items, total] = await Promise.all([
      this.prisma.eaTrade.findMany({
        where,
        orderBy: { openTime: 'desc' },
        take: Math.min(limit, 500),
        skip: offset,
      }),
      this.prisma.eaTrade.count({ where }),
    ]);
    return { items: items.map(serializeEaTrade), total };
  }

  // -------------------------------------------------------------------------
  // Trading accounts
  // -------------------------------------------------------------------------
  listAccounts(actor: Actor) {
    return this.prisma.account.findMany({
      where: { ownerId: actor.sub, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: ACCOUNT_VIEW,
    });
  }

  /**
   * Binds a licence to a MetaTrader account and puts the Expert Advisor to
   * work on it.
   *
   * Three things have to happen together: provision the account, attach it to
   * the master that runs this product, and stamp the licence. If the attach
   * fails we soft-delete the account we just made, so a customer never ends up
   * with a connected account that no bot is trading.
   */
  async linkAccount(dto: LinkAccountDto, actor: Actor) {
    const code = normalizeLicenseCode(dto.licenseCode);
    if (!isValidLicenseCode(code)) {
      throw new BadRequestException('That licence code is not valid.');
    }

    const license = await this.prisma.botLicense.findUnique({ where: { code } });
    // Same message either way: a stranger must not be able to probe which
    // codes exist by comparing responses.
    if (!license || license.userId !== actor.sub) {
      throw new NotFoundException('That licence code is not on your account.');
    }
    if (license.linkedAccountId) {
      throw new ConflictException('That licence is already connected to a trading account.');
    }
    if (license.status !== LicenseStatus.UNASSIGNED) {
      throw new ConflictException(`That licence is ${license.status.toLowerCase()} and cannot be connected.`);
    }
    if (license.expiresAt && license.expiresAt < new Date()) {
      throw new ConflictException('That licence has expired.');
    }

    const master = await this.prisma.copierConfig.findFirst({
      where: { productSlug: license.productSlug, enabled: true },
    });
    if (!master) {
      // A configuration gap on our side, not the customer's fault.
      this.logger.error(`No enabled master configured for product "${license.productSlug}"`);
      throw new ConflictException(
        'That Expert Advisor is not accepting new accounts right now. Please contact support.',
      );
    }

    /*
     * The customer owns neither the master nor, yet, the receiver, so the
     * ownership filters inside CopiersService would reject them. We act on
     * their behalf with an elevated actor, but keep their own id so the audit
     * trail still names the person who pressed the button.
     */
    const elevated: Actor = { sub: actor.sub, email: actor.email, role: Role.SUPER_ADMIN };

    const account = await this.accounts.create(
      { label: dto.label, login: dto.login, password: dto.password, server: dto.server, platform: dto.platform },
      elevated,
      actor.sub,
    );

    try {
      const subscription = await this.copiers.addReceiver(
        master.id,
        { receiverAccountId: account.id, sizingMode: SizingMode.BALANCE_RATIO },
        elevated,
      );

      await this.prisma.botLicense.update({
        where: { id: license.id },
        data: {
          linkedAccountId: account.id,
          subscriptionId: subscription.id,
          status: LicenseStatus.ACTIVE,
          activatedAt: new Date(),
        },
      });

      await this.audit.log({
        userId: actor.sub,
        action: 'PORTAL_ACCOUNT_LINKED',
        entityType: 'BotLicense',
        entityId: license.id,
        meta: { accountId: account.id, productSlug: license.productSlug },
      });

      return this.prisma.account.findUniqueOrThrow({
        where: { id: account.id },
        select: ACCOUNT_VIEW,
      });
    } catch (err) {
      // Roll the account back so the customer can retry cleanly.
      await this.accounts.remove(account.id, elevated).catch((cleanupErr) => {
        this.logger.error(
          `Failed to roll back account ${account.id} after a failed link: ${String(cleanupErr)}`,
        );
      });
      throw err;
    }
  }

  /** Disconnects an account and frees its licence to be used again. */
  async unlinkAccount(id: string, actor: Actor): Promise<void> {
    const account = await this.prisma.account.findFirst({
      where: { id, ownerId: actor.sub, deletedAt: null },
      select: { id: true, license: { select: { id: true } } },
    });
    if (!account) throw new NotFoundException('Account not found');

    const elevated: Actor = { sub: actor.sub, email: actor.email, role: Role.SUPER_ADMIN };
    await this.accounts.remove(account.id, elevated);

    if (account.license) {
      await this.prisma.botLicense.update({
        where: { id: account.license.id },
        data: {
          linkedAccountId: null,
          subscriptionId: null,
          status: LicenseStatus.UNASSIGNED,
          activatedAt: null,
        },
      });
    }

    await this.audit.log({
      userId: actor.sub,
      action: 'PORTAL_ACCOUNT_UNLINKED',
      entityType: 'Account',
      entityId: id,
    });
  }

  // -------------------------------------------------------------------------
  // Brokers
  // -------------------------------------------------------------------------
  listBrokers() {
    return this.prisma.brokerOffer.findMany({
      where: { published: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        logo: true,
        blurb: true,
        signupUrl: true,
        highlights: true,
      },
    });
  }
}
