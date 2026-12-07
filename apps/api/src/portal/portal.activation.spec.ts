import { BadRequestException, ConflictException } from '@nestjs/common';
import { PortalService } from './portal.service';

const actor = { sub: 'user-1', email: 'c@x.com', role: 'CUSTOMER' } as never;

/**
 * Builds a PortalService whose prisma mock runs the interactive $transaction
 * callback against a small in-memory tx double, so we exercise the real
 * activateAccount control flow (dupe check → pick licence → bind, or the
 * capacity error when nothing is free).
 */
function serviceWith(tx: {
  existingActivation?: { id: string } | null;
  availableLicence?: { id: string; code: string; expiresAt: Date | null } | null;
  ownedCount?: number;
}) {
  const txDouble = {
    eaActivation: {
      findFirst: jest.fn().mockResolvedValue(tx.existingActivation ?? null),
      create: jest.fn().mockResolvedValue({ id: 'act-new' }),
    },
    botLicense: {
      findFirst: jest.fn().mockResolvedValue(tx.availableLicence ?? null),
      count: jest.fn().mockResolvedValue(tx.ownedCount ?? 0),
      update: jest.fn().mockResolvedValue({}),
    },
  };
  const prisma = {
    $transaction: jest.fn().mockImplementation((fn: (t: unknown) => unknown) => fn(txDouble)),
  };
  const audit = { log: jest.fn().mockResolvedValue(undefined) };
  const notifications = { createForUsers: jest.fn().mockResolvedValue(undefined) };
  const svc = new PortalService(
    prisma as never,
    audit as never,
    {} as never, // accounts
    {} as never, // copiers
    {} as never, // config
    notifications as never,
    { hasAccepted: jest.fn().mockResolvedValue(true) } as never, // agreements
  );
  return { svc, txDouble };
}

const dto = { productSlug: 'investor', accountLogin: '37196386', accountType: 'REAL' as const };

describe('PortalService.activateAccount', () => {
  it('binds an available licence to the account', async () => {
    const { svc, txDouble } = serviceWith({
      availableLicence: { id: 'lic-1', code: 'ABC123DEF', expiresAt: null },
    });
    const res = await svc.activateAccount(dto, actor);
    expect(res.accountLogin).toBe('37196386');
    expect(res.productSlug).toBe('investor');
    expect(txDouble.eaActivation.create).toHaveBeenCalledTimes(1);
    // Licence is promoted to ACTIVE.
    expect(txDouble.botLicense.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'lic-1' } }),
    );
  });

  it('throws a capacity error (NO_LICENCE_AVAILABLE) when all licences are used', async () => {
    const { svc } = serviceWith({ availableLicence: null, ownedCount: 1 });
    await expect(svc.activateAccount(dto, actor)).rejects.toMatchObject({
      response: expect.objectContaining({ code: 'NO_LICENCE_AVAILABLE', productSlug: 'investor' }),
    });
  });

  it('throws PRODUCT_NOT_OWNED when the customer owns no licence for the product', async () => {
    const { svc } = serviceWith({ availableLicence: null, ownedCount: 0 });
    await expect(svc.activateAccount(dto, actor)).rejects.toMatchObject({
      response: expect.objectContaining({ code: 'PRODUCT_NOT_OWNED' }),
    });
  });

  it('rejects activating the same account twice for one product', async () => {
    const { svc } = serviceWith({ existingActivation: { id: 'act-old' } });
    await expect(svc.activateAccount(dto, actor)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects an unknown product before touching the database', async () => {
    const { svc } = serviceWith({});
    await expect(
      svc.activateAccount({ ...dto, productSlug: 'nope' }, actor),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
