import { Prisma } from '@prisma/client';
import { ShowcaseService } from './showcase.service';

const D = (v: string | number) => new Prisma.Decimal(v);

function serviceWith(opts: {
  activation: Record<string, unknown> | null;
  closed: { profit: Prisma.Decimal | null; closeTime: Date | null }[];
  open: Record<string, unknown>[];
}) {
  const midnight = new Date();
  midnight.setUTCHours(0, 0, 0, 0);
  const prisma = {
    eaActivation: {
      findFirst: jest.fn().mockResolvedValue(opts.activation),
    },
    eaTrade: {
      findMany: jest.fn().mockImplementation(({ where }: any) => {
        if (where.open === true) return Promise.resolve(opts.open);
        // closed history query
        if (where.closeTime && where.take !== undefined) return Promise.resolve(opts.closed);
        return Promise.resolve(opts.closed);
      }),
      count: jest.fn().mockResolvedValue(opts.closed.length),
    },
  };
  return new ShowcaseService(prisma as never);
}

describe('ShowcaseService.summary', () => {
  it('reports no showcase when none is flagged', async () => {
    const svc = serviceWith({ activation: null, closed: [], open: [] });
    await expect(svc.summary()).resolves.toEqual({ available: false });
  });

  it('aggregates P/L, win rate and open positions exactly, with money as 2dp strings', async () => {
    const svc = serviceWith({
      activation: {
        id: 'A1',
        accountType: 'REAL',
        eaVersion: '1.11',
        firstSeenAt: new Date('2026-01-01T00:00:00Z'),
        lastSeenAt: new Date(),
        balance: D('10000.00'),
        equity: D('10120.50'),
        license: { productSlug: 'investor', productName: 'TradeFx Investor', linkedAccount: { currency: 'USD' } },
      },
      closed: [
        { profit: D('120.50'), closeTime: new Date() },
        { profit: D('-40.25'), closeTime: new Date() },
        { profit: D('60.00'), closeTime: new Date('2020-01-01T00:00:00Z') },
      ],
      open: [{ id: 't-open', ticket: '1', symbol: 'XAUUSD', side: 'BUY', lots: D('0.1'), openPrice: D('2650'), openTime: new Date(), sl: null, tp: null, closePrice: null, closeTime: null, profit: D('5'), reason: null, open: true }],
    });

    const res = (await svc.summary()) as Extract<Awaited<ReturnType<ShowcaseService['summary']>>, { available: true }>;
    expect(res.available).toBe(true);
    expect(res.totalPnl).toBe('140.25'); // 120.50 - 40.25 + 60.00
    expect(res.dailyPnl).toBe('80.25'); // only the two closed today: 120.50 - 40.25
    expect(res.closedTrades).toBe(3);
    expect(res.winRate).toBeCloseTo(2 / 3, 5);
    expect(res.openPositions).toBe(1);
    expect(res.equity).toBe('10120.50');
    expect(res.balance).toBe('10000.00');
    expect(res.productName).toBe('TradeFx Investor');
    // Live trades must not leak any account-identifying field.
    expect(res.openTrades[0]).not.toHaveProperty('activationId');
  });
});
