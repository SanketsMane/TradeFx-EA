import { EaTrade, Prisma } from '@prisma/client';

/** The online window: an EA that checked in within 3 hours is "live". */
export const ONLINE_WINDOW_MS = 3 * 60 * 60 * 1000;

export function startOfTodayUtc(): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export function isOnline(lastSeenAt: Date | null | undefined): boolean {
  return lastSeenAt ? Date.now() - lastSeenAt.getTime() < ONLINE_WINDOW_MS : false;
}

/** Exact Decimal sum of a set of (nullable) profit figures. */
export function sumProfit(rows: { profit: Prisma.Decimal | null }[]): Prisma.Decimal {
  return rows.reduce((acc, r) => acc.plus(r.profit ?? 0), new Prisma.Decimal(0));
}

/**
 * Serialise an EaTrade for any client — decimals as strings, dates as ISO.
 * Carries NO account-identifying fields, so it is safe for the public showcase.
 */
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
