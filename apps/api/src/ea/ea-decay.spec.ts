import { NotificationType, Prisma } from '@prisma/client';
import { EaDecayService } from './ea-decay.service';

const D = (n: number) => new Prisma.Decimal(n);

function makeActivation(over: Partial<any> = {}) {
  return {
    id: 'act-1',
    accountLogin: '12345',
    license: { productName: 'Sanket Gold', user: { id: 'user-1', email: 'c@example.com' } },
    ...over,
  };
}

function build(configOver: Record<string, string> = {}) {
  const prisma = {
    eaActivation: { findMany: jest.fn().mockResolvedValue([]) },
    eaTrade: { findMany: jest.fn().mockResolvedValue([]) },
    notification: { findFirst: jest.fn().mockResolvedValue(null) },
  };
  const mail = { sendStrategyDecay: jest.fn().mockResolvedValue({}) };
  const notifications = { createForUsers: jest.fn().mockResolvedValue(undefined) };
  const config = { get: jest.fn((k: string) => configOver[k]) };
  const svc = new EaDecayService(
    prisma as never,
    mail as never,
    notifications as never,
    config as never,
  );
  return { svc, prisma, mail, notifications };
}

describe('EaDecayService.sweep', () => {
  const NOW = new Date('2026-12-09T00:00:00Z');

  it('alerts the owner when a strategy loses past the threshold over enough trades', async () => {
    const { svc, prisma, mail, notifications } = build();
    prisma.eaActivation.findMany.mockResolvedValue([makeActivation()]);
    // S9: 5 losing trades netting -70; well past the default -50 threshold.
    prisma.eaTrade.findMany.mockResolvedValue([
      { strategy: 'S9', profit: D(-20) },
      { strategy: 'S9', profit: D(-15) },
      { strategy: 'S9', profit: D(-10) },
      { strategy: 'S9', profit: D(-15) },
      { strategy: 'S9', profit: D(-10) },
    ]);

    const r = await svc.sweep(NOW);

    expect(r).toEqual({ scanned: 1, alerted: 1 });
    expect(mail.sendStrategyDecay).toHaveBeenCalledWith('c@example.com', {
      productName: 'Sanket Gold',
      accountLogin: '12345',
      strategy: 'S9',
      windowDays: 7,
      tradeCount: 5,
      netProfit: '-70.00',
    });
    expect(notifications.createForUsers).toHaveBeenCalledWith(
      ['user-1'],
      expect.objectContaining({
        type: NotificationType.STRATEGY_DECAY,
        meta: expect.objectContaining({ activationId: 'act-1', strategy: 'S9', netProfit: '-70.00' }),
      }),
    );
  });

  it('does not alert a losing strategy with too few trades', async () => {
    const { svc, prisma, mail } = build();
    prisma.eaActivation.findMany.mockResolvedValue([makeActivation()]);
    prisma.eaTrade.findMany.mockResolvedValue([
      { strategy: 'S9', profit: D(-60) },
      { strategy: 'S9', profit: D(-40) },
    ]); // only 2 trades, below default min of 5

    const r = await svc.sweep(NOW);

    expect(r.alerted).toBe(0);
    expect(mail.sendStrategyDecay).not.toHaveBeenCalled();
  });

  it('does not alert a strategy that is net positive or only mildly negative', async () => {
    const { svc, prisma, mail } = build();
    prisma.eaActivation.findMany.mockResolvedValue([makeActivation()]);
    prisma.eaTrade.findMany.mockResolvedValue([
      { strategy: 'S13', profit: D(10) },
      { strategy: 'S13', profit: D(-5) },
      { strategy: 'S13', profit: D(-8) },
      { strategy: 'S13', profit: D(3) },
      { strategy: 'S13', profit: D(-10) },
    ]); // net -10, within the -50 threshold

    const r = await svc.sweep(NOW);

    expect(r.alerted).toBe(0);
    expect(mail.sendStrategyDecay).not.toHaveBeenCalled();
  });

  it('suppresses a repeat alert for the same activation+strategy within the cooldown', async () => {
    const { svc, prisma, mail } = build();
    prisma.eaActivation.findMany.mockResolvedValue([makeActivation()]);
    prisma.eaTrade.findMany.mockResolvedValue([
      { strategy: 'S9', profit: D(-20) },
      { strategy: 'S9', profit: D(-20) },
      { strategy: 'S9', profit: D(-20) },
      { strategy: 'S9', profit: D(-20) },
      { strategy: 'S9', profit: D(-20) },
    ]);
    prisma.notification.findFirst.mockResolvedValue({ id: 'n1', meta: { strategy: 'S9' } });

    const r = await svc.sweep(NOW);

    expect(r.alerted).toBe(0);
    expect(mail.sendStrategyDecay).not.toHaveBeenCalled();
  });

  it('still alerts when a recent decay notification was for a DIFFERENT strategy', async () => {
    const { svc, prisma, mail } = build();
    prisma.eaActivation.findMany.mockResolvedValue([makeActivation()]);
    prisma.eaTrade.findMany.mockResolvedValue([
      { strategy: 'S9', profit: D(-20) },
      { strategy: 'S9', profit: D(-20) },
      { strategy: 'S9', profit: D(-20) },
      { strategy: 'S9', profit: D(-20) },
      { strategy: 'S9', profit: D(-20) },
    ]);
    // A cooldown hit exists, but it was about S13 — S9 is still eligible.
    prisma.notification.findFirst.mockResolvedValue({ id: 'n1', meta: { strategy: 'S13' } });

    const r = await svc.sweep(NOW);

    expect(r.alerted).toBe(1);
    expect(mail.sendStrategyDecay).toHaveBeenCalled();
  });

  it('only counts closed trades in the window, grouped by strategy', async () => {
    const { svc, prisma } = build();
    prisma.eaActivation.findMany.mockResolvedValue([makeActivation()]);
    prisma.eaTrade.findMany.mockResolvedValue([]);

    await svc.sweep(NOW);

    const where = prisma.eaTrade.findMany.mock.calls[0][0].where;
    expect(where.activationId).toBe('act-1');
    expect(where.open).toBe(false);
    expect(where.strategy).toEqual({ not: null });
    // 7-day window before NOW.
    expect(where.closeTime).toEqual({ gte: new Date('2026-12-02T00:00:00Z') });
  });

  it('honours configured threshold and min-trades overrides', async () => {
    const { svc, prisma, mail } = build({
      EA_DECAY_LOSS_THRESHOLD: '100',
      EA_DECAY_MIN_TRADES: '3',
    });
    prisma.eaActivation.findMany.mockResolvedValue([makeActivation()]);
    prisma.eaTrade.findMany.mockResolvedValue([
      { strategy: 'S9', profit: D(-30) },
      { strategy: 'S9', profit: D(-30) },
      { strategy: 'S9', profit: D(-30) },
    ]); // net -90, 3 trades: past min(3) but within -100 threshold

    const r = await svc.sweep(NOW);

    expect(r.alerted).toBe(0);
    expect(mail.sendStrategyDecay).not.toHaveBeenCalled();
  });
});
