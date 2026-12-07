import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PortalService, serializeEaTrade } from './portal.service';

const D = (v: string | number) => new Prisma.Decimal(v);
const actor = { sub: 'user-1', role: 'CUSTOMER' } as never;

function serviceWith(opts: {
  activation: Record<string, unknown> | null;
  closed: { profit: Prisma.Decimal | null }[];
  todayClosed: { profit: Prisma.Decimal | null }[];
  openCount: number;
  todayCount: number;
}) {
  const prisma = {
    botLicense: {
      findFirst: jest.fn().mockResolvedValue(
        opts.activation
          ? {
              id: 'L1',
              productName: 'TradeFx Investor',
              eaActivation: opts.activation,
              linkedAccount: null,
            }
          : { id: 'L1', productName: 'TradeFx Investor', eaActivation: null, linkedAccount: null },
      ),
    },
    eaTrade: {
      findMany: jest.fn().mockImplementation(({ where }: any) =>
        Promise.resolve(where.closeTime ? opts.todayClosed : opts.closed),
      ),
      count: jest
        .fn()
        .mockImplementation(({ where }: any) =>
          Promise.resolve(where.open === true ? opts.openCount : opts.todayCount),
        ),
      findFirst: jest.fn().mockResolvedValue({ openTime: new Date('2026-12-03T10:00:00Z') }),
    },
  };
  const svc = new PortalService(
    prisma as never,
    {} as never, // audit
    {} as never, // accounts
    {} as never, // copiers
    {} as never, // config
    {} as never, // notifications
    {} as never, // agreements
  );
  return { svc, prisma };
}

describe('PortalService.performance (EA telemetry)', () => {
  it('aggregates realised P/L, win rate and open positions exactly', async () => {
    const { svc } = serviceWith({
      activation: {
        id: 'A1',
        equity: D('1230.00'),
        balance: D('1200.00'),
        openPositions: 2,
        lastSeenAt: new Date(),
        accountLogin: '555123',
        accountType: 'REAL',
        eaVersion: '1.11',
      },
      closed: [{ profit: D('50.00') }, { profit: D('-20.00') }, { profit: D('30.00') }],
      todayClosed: [{ profit: D('30.00') }],
      openCount: 2,
      todayCount: 1,
    });

    const perf = await svc.performance('L1', actor);
    expect(perf.totalPnl).toBe('60.00'); // 50 - 20 + 30
    expect(perf.dailyPnl).toBe('30.00');
    expect(perf.trades).toBe(3);
    expect(perf.winRate).toBeCloseTo(2 / 3, 5);
    expect(perf.openPositions).toBe(2);
    expect(perf.equity).toBe('1230.00');
    expect(perf.online).toBe(true);
    // daily ROI = 30 / (1230 - 30) * 100 = 2.50
    expect(perf.dailyRoiPct).toBeCloseTo(2.5, 2);
  });

  it('throws when the EA has never connected', async () => {
    const { svc } = serviceWith({
      activation: null,
      closed: [],
      todayClosed: [],
      openCount: 0,
      todayCount: 0,
    });
    await expect(svc.performance('L1', actor)).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('serializeEaTrade', () => {
  it('emits decimals as strings and dates as ISO', () => {
    const row = serializeEaTrade({
      id: 't1',
      activationId: 'A1',
      ticket: '9001',
      strategy: 'S13',
      symbol: 'XAUUSD',
      side: 'BUY',
      lots: D('0.10'),
      openPrice: D('2650.50'),
      openTime: new Date('2026-12-03T09:00:00Z'),
      sl: D('2640.00'),
      tp: null,
      closePrice: D('2660.00'),
      closeTime: new Date('2026-12-03T11:00:00Z'),
      profit: D('95.00'),
      reason: 'TP',
      open: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    expect(row.lots).toBe('0.1');
    expect(row.profit).toBe('95');
    expect(row.openTime).toBe('2026-12-03T09:00:00.000Z');
    expect(row.tp).toBeNull();
    expect(row.open).toBe(false);
  });
});
