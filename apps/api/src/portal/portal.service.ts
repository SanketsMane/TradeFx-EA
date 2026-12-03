import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import {
  LicenseStatus,
  Prisma,
  Role,
  SizingMode,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { isOnline, serializeEaTrade, startOfTodayUtc, sumProfit } from '../common/ea-metrics';
import { AccountsService } from '../accounts/accounts.service';
import { CopiersService } from '../copiers/copiers.service';
import { Actor } from '../common/scope';
import { ProductSlug } from '../common/catalog';
import { RELEASES, presetLabel } from '../common/releases';
import { isValidLicenseCode, normalizeLicenseCode } from '../common/license-code';
import { LinkAccountDto } from './dto/link-account.dto';

export interface LicenseFileMeta {
  key: string;
  filename: string;
  label: string;
  kind: 'ea' | 'preset';
  bytes: number;
}

/**
 * What the EA itself reports about the account it runs on. For self-installed
 * Expert Advisors this — not a copier `Account` — is the source of truth: the
 * customer never types their login or password, the EA reads them from the
 * terminal and binds on first `POST /ea/verify`.
 */
const EA_ACTIVATION_VIEW = {
  id: true,
  accountLogin: true,
  accountType: true,
  broker: true,
  server: true,
  platform: true,
  status: true,
  eaVersion: true,
  balance: true,
  equity: true,
  openPositions: true,
  lastSeenAt: true,
  firstSeenAt: true,
} satisfies Prisma.EaActivationSelect;

const LICENSE_VIEW = {
  id: true,
  code: true,
  productSlug: true,
  productName: true,
  status: true,
  issuedAt: true,
  activatedAt: true,
  expiresAt: true,
  // Legacy copier binding — null for self-installed EAs (all current products).
  linkedAccount: {
    select: { id: true, label: true, login: true, platform: true },
  },
  // How the EA actually activates and what it is running on now.
  eaActivation: { select: EA_ACTIVATION_VIEW },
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

// Re-exported from the shared EA-metrics util so existing importers (tests) keep working.
export { serializeEaTrade };

@Injectable()
export class PortalService {
  private readonly logger = new Logger(PortalService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly accounts: AccountsService,
    private readonly copiers: CopiersService,
    private readonly config: ConfigService,
  ) {}

  // -------------------------------------------------------------------------
  // Downloads — the EA binary + preset files, gated to the licence owner
  // -------------------------------------------------------------------------

  /** Absolute base directory holding release files, or '' when not configured. */
  private releasesDir(): string {
    return this.config.get<string>('RELEASES_DIR', '') || '';
  }

  /** The customer's own licence, scoped to the caller. */
  private async ownedLicense(id: string, actor: Actor) {
    const license = await this.prisma.botLicense.findFirst({
      where: { id, userId: actor.sub },
      select: { id: true, productSlug: true, status: true },
    });
    if (!license) throw new NotFoundException('Licence not found');
    return license;
  }

  /** List the files downloadable for a licence (EA + presets). */
  async licenseFiles(
    id: string,
    actor: Actor,
  ): Promise<{ version: string | null; files: LicenseFileMeta[] }> {
    const license = await this.ownedLicense(id, actor);
    const rel = RELEASES[license.productSlug as ProductSlug];
    if (!rel) return { version: null, files: [] };

    const base = this.releasesDir();
    if (!base) return { version: rel.version, files: [] };

    const files: LicenseFileMeta[] = [];
    const eaPath = join(base, rel.dir, rel.eaFile);
    if (existsSync(eaPath)) {
      files.push({
        key: 'ea',
        filename: rel.eaFile,
        label: 'Expert Advisor (MT5)',
        kind: 'ea',
        bytes: statSync(eaPath).size,
      });
    }
    const presetsPath = join(base, rel.dir, rel.presetsSubdir);
    if (existsSync(presetsPath)) {
      for (const name of readdirSync(presetsPath)
        .filter((f) => f.toLowerCase().endsWith('.set'))
        .sort()) {
        files.push({
          key: `preset:${name}`,
          filename: name,
          label: presetLabel(name),
          kind: 'preset',
          bytes: statSync(join(presetsPath, name)).size,
        });
      }
    }
    return { version: rel.version, files };
  }

  /**
   * Resolve one downloadable file for a licence to an absolute path, with the
   * owner + status checks and strict filename validation (no path traversal:
   * the requested name is reduced to its basename and must match the EA file or
   * an existing `.set` in the presets folder).
   */
  async licenseFilePath(
    id: string,
    requested: string,
    actor: Actor,
  ): Promise<{ absPath: string; filename: string; size: number }> {
    const license = await this.ownedLicense(id, actor);
    if (license.status === LicenseStatus.REVOKED) {
      throw new ForbiddenException('That licence has been revoked.');
    }
    const rel = RELEASES[license.productSlug as ProductSlug];
    if (!rel) throw new NotFoundException('No downloads are available for this product yet.');

    const safe = basename(requested);
    if (safe !== requested || safe.includes('/') || safe.includes('\\')) {
      throw new BadRequestException('Invalid file name.');
    }
    const base = this.releasesDir();
    if (!base) throw new NotFoundException('Downloads are not available right now.');

    let absPath: string | null = null;
    if (safe === rel.eaFile) {
      absPath = join(base, rel.dir, rel.eaFile);
    } else if (safe.toLowerCase().endsWith('.set')) {
      absPath = join(base, rel.dir, rel.presetsSubdir, safe);
    }
    if (!absPath || !existsSync(absPath)) throw new NotFoundException('File not found.');

    return { absPath, filename: safe, size: statSync(absPath).size };
  }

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

    const midnight = startOfTodayUtc();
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

    const online = isOnline(activation.lastSeenAt);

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
    const online = isOnline(activation.lastSeenAt);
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

  /**
   * Read-only analytics for the customer KPI dashboard. Aggregates the user's
   * own EA telemetry only (scoped by ownership through the licence). All money
   * is summed with Prisma.Decimal and emitted as 2-dp strings — never floats.
   */
  async dashboard(actor: Actor) {
    const WINDOW_DAYS = 180;
    const TOP_SYMBOLS = 8;

    // Live per-bot state + aggregate KPIs come from the same source as the
    // overview, so the two screens never disagree.
    const overview = await this.overview(actor);
    const rows = overview.performance;

    const sumDec = (xs: string[]) =>
      xs.reduce((a, x) => a.plus(new Prisma.Decimal(x)), new Prisma.Decimal(0));
    const totalEquity = sumDec(rows.map((r) => r.equity));
    const totalBalance = sumDec(rows.map((r) => r.balance));
    const totalPnl = sumDec(rows.map((r) => r.totalPnl));
    const dailyPnl = sumDec(rows.map((r) => r.dailyPnl));
    const openPositions = rows.reduce((a, r) => a + r.openPositions, 0);
    const totalTrades = rows.reduce((a, r) => a + r.trades, 0);
    // Weighted by closed-trade count → equals (total wins / total closed).
    const weightedWins = rows.reduce((a, r) => a + r.winRate * r.trades, 0);
    const winRate = totalTrades > 0 ? weightedWins / totalTrades : 0;
    const openingEquity = totalEquity.minus(dailyPnl);
    const dailyRoiPct = openingEquity.gt(0)
      ? dailyPnl.div(openingEquity).times(100).toDecimalPlaces(2).toNumber()
      : 0;

    // The time-series + symbol breakdown need the raw closed trades. Resolve
    // the user's activation ids once, then one scoped query over the window.
    const acts = await this.prisma.botLicense.findMany({
      where: { userId: actor.sub, eaActivation: { isNot: null } },
      select: { eaActivation: { select: { id: true } } },
    });
    const activationIds = acts
      .map((a) => a.eaActivation?.id)
      .filter((id): id is string => Boolean(id));

    const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000);
    const closed =
      activationIds.length === 0
        ? []
        : await this.prisma.eaTrade.findMany({
            where: {
              activationId: { in: activationIds },
              open: false,
              closeTime: { gte: since },
              profit: { not: null },
            },
            select: { profit: true, closeTime: true, symbol: true },
          });

    // Daily realised P/L (UTC day buckets), ascending.
    const byDay = new Map<string, { pnl: Prisma.Decimal; trades: number }>();
    const bySym = new Map<string, { pnl: Prisma.Decimal; trades: number; wins: number }>();
    for (const t of closed) {
      if (!t.closeTime || t.profit == null) continue;
      const p = new Prisma.Decimal(t.profit);
      const day = t.closeTime.toISOString().slice(0, 10);
      const d = byDay.get(day) ?? { pnl: new Prisma.Decimal(0), trades: 0 };
      d.pnl = d.pnl.plus(p);
      d.trades += 1;
      byDay.set(day, d);

      const s = bySym.get(t.symbol) ?? { pnl: new Prisma.Decimal(0), trades: 0, wins: 0 };
      s.pnl = s.pnl.plus(p);
      s.trades += 1;
      if (p.gt(0)) s.wins += 1;
      bySym.set(t.symbol, s);
    }

    const dailySeries = [...byDay.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => ({ date, pnl: v.pnl.toFixed(2), trades: v.trades }));

    const symbolsAll = [...bySym.entries()]
      .map(([symbol, v]) => ({
        symbol,
        pnl: v.pnl,
        trades: v.trades,
        winRate: v.trades ? v.wins / v.trades : 0,
      }))
      .sort((a, b) => b.pnl.abs().comparedTo(a.pnl.abs()));
    const topSymbols = symbolsAll.slice(0, TOP_SYMBOLS);
    const rest = symbolsAll.slice(TOP_SYMBOLS);
    const bySymbol = topSymbols.map((s) => ({
      symbol: s.symbol,
      pnl: s.pnl.toFixed(2),
      trades: s.trades,
      winRate: s.winRate,
    }));
    if (rest.length > 0) {
      const restPnl = rest.reduce((a, r) => a.plus(r.pnl), new Prisma.Decimal(0));
      const restTrades = rest.reduce((a, r) => a + r.trades, 0);
      bySymbol.push({ symbol: 'Other', pnl: restPnl.toFixed(2), trades: restTrades, winRate: 0 });
    }

    const byBot = rows.map((r) => ({
      licenseId: r.licenseId,
      productName: r.productName,
      currency: r.currency,
      equity: r.equity,
      totalPnl: r.totalPnl,
      dailyPnl: r.dailyPnl,
      trades: r.trades,
      winRate: r.winRate,
      online: r.online,
    }));

    return {
      kpis: {
        activeBots: overview.activeBots,
        linkedAccounts: overview.linkedAccounts,
        currency: overview.currency,
        totalEquity: totalEquity.toFixed(2),
        totalBalance: totalBalance.toFixed(2),
        totalPnl: totalPnl.toFixed(2),
        dailyPnl: dailyPnl.toFixed(2),
        dailyRoiPct,
        openPositions,
        totalTrades,
        winRate,
      },
      windowDays: WINDOW_DAYS,
      dailySeries,
      bySymbol,
      byBot,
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
