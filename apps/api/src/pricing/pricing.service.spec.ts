import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PricingService } from './pricing.service';

function makeRow(over: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'row-1',
    productSlug: 'investor',
    basePrice: new Prisma.Decimal('1600.00'),
    salePrice: null as Prisma.Decimal | null,
    extraAccountPrice: new Prisma.Decimal('800.00'),
    currency: 'USD',
    active: true,
    updatedById: null,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...over,
  };
}

function makeService(row: unknown = makeRow()) {
  const prisma = {
    productPrice: {
      findUnique: jest.fn().mockResolvedValue(row),
      upsert: jest.fn().mockImplementation(({ create, update }: any) =>
        Promise.resolve(makeRow({ ...(create ?? {}), ...(update ?? {}) })),
      ),
      createMany: jest.fn().mockResolvedValue({ count: 0 }),
      findMany: jest.fn().mockResolvedValue([makeRow()]),
    },
  };
  const audit = { log: jest.fn().mockResolvedValue(undefined) };
  const svc = new PricingService(prisma as never, audit as never);
  return { svc, prisma, audit };
}

describe('PricingService.quote', () => {
  it('prices 1 account at the base price', async () => {
    const { svc } = makeService();
    const q = await svc.quote('investor', 1);
    expect(q.total).toBe('1600.00');
    expect(q.extraAccounts).toBe(0);
    expect(q.lineItems).toHaveLength(1);
    expect(q.currency).toBe('USD');
  });

  it('adds 50% (800) per extra account: 2 -> 2400, 3 -> 3200', async () => {
    const { svc } = makeService();
    expect((await svc.quote('investor', 2)).total).toBe('2400.00');
    const three = await svc.quote('investor', 3);
    expect(three.total).toBe('3200.00');
    expect(three.extraAccounts).toBe(2);
    expect(three.lineItems).toHaveLength(2);
    expect(three.lineItems[1].quantity).toBe(2);
    expect(three.lineItems[1].amount).toBe('1600.00'); // 800 * 2
  });

  it('handles non-round prices with exact decimal math', async () => {
    const { svc } = makeService(
      makeRow({ basePrice: new Prisma.Decimal('1499.99'), extraAccountPrice: new Prisma.Decimal('749.95') }),
    );
    expect((await svc.quote('investor', 1)).total).toBe('1499.99');
    expect((await svc.quote('investor', 3)).total).toBe('2999.89'); // 1499.99 + 749.95*2
  });

  it('rejects < 1, non-integer, and > 50 accounts', async () => {
    const { svc } = makeService();
    await expect(svc.quote('investor', 0)).rejects.toBeInstanceOf(BadRequestException);
    await expect(svc.quote('investor', 1.5)).rejects.toBeInstanceOf(BadRequestException);
    await expect(svc.quote('investor', 51)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an unknown product slug', async () => {
    const { svc } = makeService();
    await expect(svc.quote('not-a-product', 1)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('refuses a product that is not active for online purchase', async () => {
    const { svc } = makeService(makeRow({ active: false }));
    await expect(svc.quote('investor', 1)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('applies a sale price automatically: total is the sale, subtotal the list', async () => {
    const { svc } = makeService(makeRow({ salePrice: new Prisma.Decimal('200.00') }));
    const q = await svc.quote('investor', 1);
    expect(q.total).toBe('200.00'); // charged
    expect(q.subtotal).toBe('1600.00'); // list/anchor (shown struck through)
    expect(q.unitBase).toBe('200.00');
    expect(q.lineItems[0].amount).toBe('200.00');
  });

  it('sale applies to the first account only; extras stay at list extra price', async () => {
    const { svc } = makeService(makeRow({ salePrice: new Prisma.Decimal('200.00') }));
    const q = await svc.quote('investor', 3); // 200 + 800*2
    expect(q.total).toBe('1800.00');
    expect(q.subtotal).toBe('3200.00'); // 1600 + 800*2 at list
  });

  it('ignores a sale price that is not below the base price', async () => {
    const { svc } = makeService(makeRow({ salePrice: new Prisma.Decimal('1600.00') }));
    const q = await svc.quote('investor', 1);
    expect(q.total).toBe('1600.00');
  });
});

describe('PricingService.set', () => {
  it('normalises amounts to 2dp and writes an audit record', async () => {
    const { svc, prisma, audit } = makeService(null);
    await svc.set('investor', { basePrice: '1600.5', extraAccountPrice: '800' }, 'admin-1');
    const call = (prisma.productPrice.upsert as jest.Mock).mock.calls[0][0];
    expect(call.create.basePrice.toFixed(2)).toBe('1600.50');
    expect(call.create.extraAccountPrice.toFixed(2)).toBe('800.00');
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'PRODUCT_PRICE_SET', entityType: 'ProductPrice' }),
    );
  });

  it('rejects an unknown product slug', async () => {
    const { svc } = makeService(null);
    await expect(
      svc.set('bogus', { basePrice: '10', extraAccountPrice: '5' }, 'admin-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('writes a sale price below the base price', async () => {
    const { svc, prisma } = makeService(null);
    await svc.set(
      'investor',
      { basePrice: '1600', extraAccountPrice: '800', salePrice: '200' },
      'admin-1',
    );
    const call = (prisma.productPrice.upsert as jest.Mock).mock.calls[0][0];
    expect(call.create.salePrice.toFixed(2)).toBe('200.00');
    expect(call.update.salePrice.toFixed(2)).toBe('200.00');
  });

  it('clears the sale price when given an empty string', async () => {
    const { svc, prisma } = makeService(null);
    await svc.set(
      'investor',
      { basePrice: '1600', extraAccountPrice: '800', salePrice: '' },
      'admin-1',
    );
    const call = (prisma.productPrice.upsert as jest.Mock).mock.calls[0][0];
    expect(call.update.salePrice).toBeNull();
  });

  it('leaves the sale price untouched when salePrice is omitted', async () => {
    const { svc, prisma } = makeService(null);
    await svc.set('investor', { basePrice: '1600', extraAccountPrice: '800' }, 'admin-1');
    const call = (prisma.productPrice.upsert as jest.Mock).mock.calls[0][0];
    expect('salePrice' in call.update).toBe(false);
  });

  it('rejects a sale price at or above the base price', async () => {
    const { svc } = makeService(null);
    await expect(
      svc.set(
        'investor',
        { basePrice: '1600', extraAccountPrice: '800', salePrice: '1600' },
        'admin-1',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
