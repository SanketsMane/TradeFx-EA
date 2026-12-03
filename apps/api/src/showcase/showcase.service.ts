import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { isOnline, serializeEaTrade, startOfTodayUtc, sumProfit } from '../common/ea-metrics';

/**
 * The public performance showcase.
 *
 * Exactly one EA installation is flagged `showcase = true` by an admin; this
 * service exposes that installation's live positions, realised P/L and trade
 * history to EVERYONE (signed in or not) as the "house account" proof of
 * performance. It is deliberately read-only and anonymised: no account login,
 * broker, server, customer id or any owner-identifying field ever leaves here.
 * `serializeEaTrade` carries only trade mechanics (symbol, side, lots, price,
 * profit, time), so it is safe for an unauthenticated client.
 */
@Injectable()
export class ShowcaseService {
  constructor(private readonly prisma: PrismaService) {}

  /** The single activation flagged as the public showcase, or null. */
  private async showcaseActivation() {
    return this.prisma.eaActivation.findFirst({
      where: { showcase: true },
      include: {
        license: {
          select: {
            productSlug: true,
            productName: true,
            linkedAccount: { select: { currency: true } },
          },
        },
      },
    });
  }

  /** Headline stats + live open positions for the showcase account. */
  async summary() {
    const activation = await this.showcaseActivation();
    if (!activation) return { available: false as const };

    const [closed, open] = await Promise.all([
      this.prisma.eaTrade.findMany({
        where: { activationId: activation.id, open: false, closeTime: { not: null } },
        orderBy: { closeTime: 'desc' },
      }),
      this.prisma.eaTrade.findMany({
        where: { activationId: activation.id, open: true },
        orderBy: { openTime: 'desc' },
      }),
    ]);

    const midnight = startOfTodayUtc();
    const todayClosed = closed.filter((t) => t.closeTime && t.closeTime >= midnight);
    const totalPnl = sumProfit(closed);
    const dailyPnl = sumProfit(todayClosed);
    const wins = closed.filter((t) => t.profit != null && new Prisma.Decimal(t.profit).gt(0)).length;

    const currency = activation.license.linkedAccount?.currency ?? 'USD';

    return {
      available: true as const,
      productSlug: activation.license.productSlug,
      productName: activation.license.productName,
      accountType: activation.accountType,
      eaVersion: activation.eaVersion,
      currency,
      since: activation.firstSeenAt.toISOString(),
      online: isOnline(activation.lastSeenAt),
      lastSeenAt: activation.lastSeenAt?.toISOString() ?? null,
      balance: activation.balance != null ? new Prisma.Decimal(activation.balance).toFixed(2) : null,
      equity: activation.equity != null ? new Prisma.Decimal(activation.equity).toFixed(2) : null,
      totalPnl: totalPnl.toFixed(2),
      dailyPnl: dailyPnl.toFixed(2),
      winRate: closed.length ? wins / closed.length : 0,
      closedTrades: closed.length,
      openPositions: open.length,
      openTrades: open.map(serializeEaTrade),
    };
  }

  /** Paged closed-trade history for the showcase account. */
  async statement(limit = 100, offset = 0) {
    const activation = await this.showcaseActivation();
    if (!activation) return { items: [], total: 0 };

    const where: Prisma.EaTradeWhereInput = {
      activationId: activation.id,
      open: false,
      closeTime: { not: null },
    };
    const [items, total] = await Promise.all([
      this.prisma.eaTrade.findMany({
        where,
        orderBy: { closeTime: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.eaTrade.count({ where }),
    ]);
    return { items: items.map(serializeEaTrade), total };
  }
}
