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
  EaAccountType,
  LicenseStatus,
  Platform,
  Prisma,
  Role,
  SizingMode,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { isOnline, serializeEaTrade, startOfTodayUtc, sumProfit } from '../common/ea-metrics';
import { AccountsService } from '../accounts/accounts.service';
import { CopiersService } from '../copiers/copiers.service';
import { AgreementsService } from '../agreements/agreements.service';
import { Actor } from '../common/scope';
import { ProductSlug, isProductSlug, productName } from '../common/catalog';
import { RELEASES, presetLabel } from '../common/releases';
import { isValidLicenseCode, normalizeLicenseCode } from '../common/license-code';
import { LinkAccountDto } from './dto/link-account.dto';
import { ActivateEaDto } from './dto/activate-ea.dto';

export interface LicenseFileMeta {
  key: string;
  filename: string;
  label: string;
  kind: 'ea' | 'preset' | 'guide';
  bytes: number;
  /** True for the preset flagged as the recommended starter. */
  recommended?: boolean;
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
    private readonly notifications: NotificationsService,
    private readonly agreements: AgreementsService,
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
    if (rel.guideFile) {
      const guidePath = join(base, rel.dir, rel.guideFile);
      if (existsSync(guidePath)) {
        files.push({
          key: 'guide',
          filename: rel.guideFile,
          label: 'Member Guide (PDF)',
          kind: 'guide',
          bytes: statSync(guidePath).size,
        });
      }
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
          recommended: name === rel.recommendedPreset,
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
    // Every download is gated behind the signed User Agreement & Risk Disclosure.
    if (!(await this.agreements.hasAccepted(actor.sub))) {
      throw new ForbiddenException('Please accept the User Agreement before downloading.');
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
    } else if (rel.guideFile && safe === rel.guideFile) {
      absPath = join(base, rel.dir, rel.guideFile);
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
  // Expert Advisor activation (self-installed model)
  //
  // The real activation path for all current products: one licence = one
  // account. The customer enters an account NUMBER + demo/real + product; we
  // bind one of their available licences to it. No password, no broker server
  // (the EA reports the server itself on its first verify).
  // -------------------------------------------------------------------------

  /** How much a customer saves on each additional account/licence. */
  static readonly ADDON_DISCOUNT_PCT = 50;

  /**
   * Activation overview for the portal page: per-product licence capacity
   * (owned / used / available) and the list of already-activated accounts.
   */
  async activationOverview(actor: Actor) {
    const licences = await this.prisma.botLicense.findMany({
      where: { userId: actor.sub },
      orderBy: { issuedAt: 'asc' },
      select: {
        id: true,
        productSlug: true,
        productName: true,
        status: true,
        activatedAt: true,
        expiresAt: true,
        eaActivation: { select: EA_ACTIVATION_VIEW },
      },
    });

    // Per-product capacity. A licence counts as "available" when it is not
    // revoked/expired and has no EA activation bound to it yet.
    const byProduct = new Map<
      string,
      { slug: string; name: string; owned: number; used: number; available: number }
    >();
    const accounts: Array<Record<string, unknown>> = [];
    const now = Date.now();

    for (const lic of licences) {
      const p = byProduct.get(lic.productSlug) ?? {
        slug: lic.productSlug,
        name: lic.productName,
        owned: 0,
        used: 0,
        available: 0,
      };
      p.owned += 1;

      const expired =
        lic.status === LicenseStatus.EXPIRED ||
        lic.status === LicenseStatus.REVOKED ||
        (lic.expiresAt != null && lic.expiresAt.getTime() < now);

      if (lic.eaActivation) {
        p.used += 1;
        const trialDaysLeft =
          lic.expiresAt != null
            ? Math.max(0, Math.ceil((lic.expiresAt.getTime() - now) / 86_400_000))
            : null;
        accounts.push({
          activationId: lic.eaActivation.id,
          licenseId: lic.id,
          productSlug: lic.productSlug,
          productName: lic.productName,
          accountLogin: lic.eaActivation.accountLogin,
          accountType: lic.eaActivation.accountType,
          server: lic.eaActivation.server,
          platform: lic.eaActivation.platform,
          status: lic.eaActivation.status,
          eaVersion: lic.eaActivation.eaVersion,
          online: isOnline(lic.eaActivation.lastSeenAt),
          lastSeenAt: lic.eaActivation.lastSeenAt,
          activatedAt: lic.activatedAt,
          expiresAt: lic.expiresAt,
          isTrial: lic.expiresAt != null,
          trialDaysLeft,
        });
      } else if (!expired) {
        p.available += 1;
      }

      byProduct.set(lic.productSlug, p);
    }

    return {
      products: [...byProduct.values()].sort((a, b) => a.name.localeCompare(b.name)),
      accounts: accounts.sort(
        (a, b) =>
          new Date((b.activatedAt as Date) ?? 0).getTime() -
          new Date((a.activatedAt as Date) ?? 0).getTime(),
      ),
      addonDiscountPct: PortalService.ADDON_DISCOUNT_PCT,
    };
  }

  /**
   * Activate (bind) one available licence of a product to a trading account.
   *
   * Capacity is enforced by the one licence ↔ one account model: when the
   * customer has no free licence left for the product we throw a typed 409 that
   * the UI turns into the "buy another account at 50% off" prompt. The whole
   * pick-and-bind runs in a single transaction and the unique licenseId on
   * EaActivation makes a concurrent double-submit safe.
   */
  async activateAccount(dto: ActivateEaDto, actor: Actor) {
    if (!isProductSlug(dto.productSlug)) {
      throw new BadRequestException('Unknown product.');
    }
    const slug = dto.productSlug;
    const login = dto.accountLogin.trim();
    const accountType = dto.accountType as EaAccountType;
    const name = productName(slug);

    const result = await this.prisma.$transaction(async (tx) => {
      // One account number can be activated once per product.
      const dupe = await tx.eaActivation.findFirst({
        where: { accountLogin: login, license: { userId: actor.sub, productSlug: slug } },
        select: { id: true },
      });
      if (dupe) {
        throw new ConflictException(`Account ${login} is already activated for ${name}.`);
      }

      // Pick the oldest available (unassigned, unbound, unexpired) licence.
      const licence = await tx.botLicense.findFirst({
        where: {
          userId: actor.sub,
          productSlug: slug,
          status: LicenseStatus.UNASSIGNED,
          eaActivation: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        orderBy: { issuedAt: 'asc' },
        select: { id: true, code: true, expiresAt: true },
      });

      if (!licence) {
        const owned = await tx.botLicense.count({
          where: { userId: actor.sub, productSlug: slug },
        });
        throw new ConflictException({
          code: owned > 0 ? 'NO_LICENCE_AVAILABLE' : 'PRODUCT_NOT_OWNED',
          message:
            owned > 0
              ? `You've activated all your ${name} licences. Buy another account at ${PortalService.ADDON_DISCOUNT_PCT}% off to activate this one.`
              : `You don't own a ${name} licence yet. Buy one from the Store to activate an account.`,
          productSlug: slug,
          productName: name,
          owned,
        });
      }

      const activation = await tx.eaActivation.create({
        data: {
          licenseId: licence.id,
          accountLogin: login,
          accountType,
          server: null, // the EA fills this on its first verify
          platform: Platform.MT5,
          source: 'PORTAL',
        },
        select: EA_ACTIVATION_VIEW,
      });
      await tx.botLicense.update({
        where: { id: licence.id },
        data: { status: LicenseStatus.ACTIVE, activatedAt: new Date() },
      });
      return { activation, licenseId: licence.id };
    });

    await this.audit.log({
      userId: actor.sub,
      action: 'PORTAL_EA_ACTIVATED',
      entityType: 'BotLicense',
      entityId: result.licenseId,
      meta: { productSlug: slug, accountLogin: login, accountType },
    });
    await this.notifications.createForUsers([actor.sub], {
      type: 'INFO',
      title: 'Account activated',
      body: `${name} is activated on account ${login} (${accountType.toLowerCase()}). Attach the EA in MetaTrader to start trading.`,
      meta: { kind: 'ea_activated', licenseId: result.licenseId },
    });

    return {
      activationId: result.activation.id,
      licenseId: result.licenseId,
      productSlug: slug,
      productName: name,
      accountLogin: login,
      accountType,
    };
  }

  /**
   * Remove an activated account: unbinds the EA installation, deletes its
   * recorded trades (cascade) and frees the licence so it can activate a
   * different account.
   */
  async removeActivation(activationId: string, actor: Actor): Promise<void> {
    const act = await this.prisma.eaActivation.findFirst({
      where: { id: activationId, license: { userId: actor.sub } },
      select: { id: true, accountLogin: true, license: { select: { id: true, productSlug: true } } },
    });
    if (!act) throw new NotFoundException('Activation not found');

    await this.prisma.$transaction([
      // Trades cascade-delete with the activation (EaTrade onDelete: Cascade).
      this.prisma.eaActivation.delete({ where: { id: act.id } }),
      this.prisma.botLicense.update({
        where: { id: act.license.id },
        data: { status: LicenseStatus.UNASSIGNED, activatedAt: null },
      }),
    ]);

    await this.audit.log({
      userId: actor.sub,
      action: 'PORTAL_EA_ACTIVATION_REMOVED',
      entityType: 'BotLicense',
      entityId: act.license.id,
      meta: { productSlug: act.license.productSlug, accountLogin: act.accountLogin },
    });
  }

  // -------------------------------------------------------------------------
  // Invoices — the customer's own, for viewing / printing to PDF
  // -------------------------------------------------------------------------

  /** List the customer's invoices (one per fulfilled order), newest first. */
  async listInvoices(actor: Actor) {
    const rows = await this.prisma.invoice.findMany({
      where: { userId: actor.sub },
      orderBy: { issuedAt: 'desc' },
      select: {
        id: true,
        number: true,
        amount: true,
        currency: true,
        issuedAt: true,
        order: { select: { reference: true, productName: true, accounts: true, status: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      number: r.number,
      amount: new Prisma.Decimal(r.amount).toFixed(2),
      currency: r.currency,
      issuedAt: r.issuedAt.toISOString(),
      reference: r.order?.reference ?? null,
      productName: r.order?.productName ?? null,
      accounts: r.order?.accounts ?? null,
      status: r.order?.status ?? null,
    }));
  }

  /** Full invoice for the printable view, scoped to the owner. */
  async getInvoice(id: string, actor: Actor) {
    const inv = await this.prisma.invoice.findFirst({
      where: { id, userId: actor.sub },
      select: {
        id: true,
        number: true,
        amount: true,
        currency: true,
        issuedAt: true,
        order: {
          select: {
            reference: true,
            productSlug: true,
            productName: true,
            accounts: true,
            subtotal: true,
            discount: true,
            total: true,
            couponCode: true,
            status: true,
            paidAt: true,
            createdAt: true,
            user: { select: { email: true, fullName: true } },
          },
        },
      },
    });
    if (!inv || !inv.order) throw new NotFoundException('Invoice not found');

    const o = inv.order;
    const d2 = (v: Prisma.Decimal) => new Prisma.Decimal(v).toFixed(2);
    const extra = Math.max(0, o.accounts - 1);
    // Reconstruct line items from the stored order totals (the quote's breakdown
    // is not persisted; this mirrors it from subtotal/accounts).
    const perAccount = new Prisma.Decimal(o.subtotal).div(o.accounts);
    const items = [
      {
        label: `${o.productName} — licence${o.accounts > 1 ? ' (first account)' : ''}`,
        quantity: 1,
        unitAmount: d2(perAccount),
        amount: d2(perAccount),
      },
    ];
    if (extra > 0) {
      items.push({
        label: 'Additional trading account licence',
        quantity: extra,
        unitAmount: d2(perAccount),
        amount: d2(perAccount.times(extra)),
      });
    }

    return {
      id: inv.id,
      number: inv.number,
      issuedAt: inv.issuedAt.toISOString(),
      currency: inv.currency,
      status: o.status,
      buyer: { email: o.user?.email ?? null, name: o.user?.fullName ?? null },
      order: {
        reference: o.reference,
        productName: o.productName,
        accounts: o.accounts,
        subtotal: d2(o.subtotal),
        discount: d2(o.discount),
        total: d2(o.total),
        couponCode: o.couponCode,
        paidAt: o.paidAt ? o.paidAt.toISOString() : null,
        createdAt: o.createdAt.toISOString(),
      },
      items,
    };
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
