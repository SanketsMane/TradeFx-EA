import { NotificationType } from '@prisma/client';
import { EaLivenessService } from './ea-liveness.service';

function makeActivation(over: Partial<any> = {}) {
  return {
    id: 'act-1',
    accountLogin: '12345',
    lastSeenAt: new Date('2026-01-01T00:00:00Z'),
    license: { productName: 'TradeFx Scalper', user: { id: 'user-1', email: 'c@example.com' } },
    ...over,
  };
}

function build() {
  const prisma = {
    eaActivation: {
      findMany: jest.fn(),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const mail = { sendEaOffline: jest.fn().mockResolvedValue({}), sendEaRecovered: jest.fn().mockResolvedValue({}) };
  const notifications = { createForUsers: jest.fn().mockResolvedValue(undefined) };
  const config = { get: jest.fn().mockReturnValue(undefined) }; // all defaults
  const svc = new EaLivenessService(
    prisma as never,
    mail as never,
    notifications as never,
    config as never,
  );
  return { svc, prisma, mail, notifications };
}

describe('EaLivenessService.sweep', () => {
  const NOW = new Date('2026-01-01T06:00:00Z'); // 6h after the fixture lastSeenAt

  it('alerts a newly-offline EA and claims it so it is not re-alerted', async () => {
    const { svc, prisma, mail, notifications } = build();
    prisma.eaActivation.findMany
      .mockResolvedValueOnce([makeActivation()]) // offline query
      .mockResolvedValueOnce([]); // recovered query

    const r = await svc.sweep(NOW);

    expect(r).toEqual({ offline: 1, recovered: 0 });
    // Claimed via conditional update (only while offlineAlertAt is still null).
    expect(prisma.eaActivation.updateMany).toHaveBeenCalledWith({
      where: { id: 'act-1', offlineAlertAt: null },
      data: { offlineAlertAt: NOW },
    });
    expect(mail.sendEaOffline).toHaveBeenCalledWith('c@example.com', {
      productName: 'TradeFx Scalper',
      accountLogin: '12345',
      minutes: 360,
    });
    expect(notifications.createForUsers).toHaveBeenCalledWith(
      ['user-1'],
      expect.objectContaining({ type: NotificationType.ACCOUNT_OFFLINE }),
    );
  });

  it('does not alert when the claim is lost to a concurrent sweep', async () => {
    const { svc, prisma, mail } = build();
    prisma.eaActivation.updateMany.mockResolvedValue({ count: 0 }); // someone else claimed it
    prisma.eaActivation.findMany.mockResolvedValueOnce([makeActivation()]).mockResolvedValueOnce([]);

    const r = await svc.sweep(NOW);

    expect(r.offline).toBe(0);
    expect(mail.sendEaOffline).not.toHaveBeenCalled();
  });

  it('clears the flag and notifies when an EA recovers', async () => {
    const { svc, prisma, mail, notifications } = build();
    prisma.eaActivation.findMany
      .mockResolvedValueOnce([]) // offline query
      .mockResolvedValueOnce([makeActivation({ lastSeenAt: NOW, offlineAlertAt: new Date('2026-01-01T03:00:00Z') })]);

    const r = await svc.sweep(NOW);

    expect(r).toEqual({ offline: 0, recovered: 1 });
    expect(prisma.eaActivation.updateMany).toHaveBeenCalledWith({
      where: { id: 'act-1', offlineAlertAt: { not: null } },
      data: { offlineAlertAt: null },
    });
    expect(mail.sendEaRecovered).toHaveBeenCalledWith('c@example.com', {
      productName: 'TradeFx Scalper',
      accountLogin: '12345',
    });
    expect(notifications.createForUsers).toHaveBeenCalledWith(
      ['user-1'],
      expect.objectContaining({ type: NotificationType.ACCOUNT_ONLINE }),
    );
  });

  it('queries offline EAs with the correct cutoff (default 180m) and skips never-seen ones', async () => {
    const { svc, prisma } = build();
    prisma.eaActivation.findMany.mockResolvedValue([]);

    await svc.sweep(NOW);

    const offlineWhere = prisma.eaActivation.findMany.mock.calls[0][0].where;
    expect(offlineWhere.status).toBe('ACTIVE');
    expect(offlineWhere.offlineAlertAt).toBeNull();
    // 180 minutes before NOW. A null lastSeenAt never satisfies `lt`, so never-seen activations are excluded.
    expect(offlineWhere.lastSeenAt).toEqual({ lt: new Date('2026-01-01T03:00:00Z') });
  });
});
