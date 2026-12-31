import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CheckoutService } from './checkout.service';

const D = (v: string | number) => new Prisma.Decimal(v);

function make(opts: {
  base?: string;
  sale?: string;
  extra?: string;
  currency?: string;
  coupon?: { priceOverride: string; currency: string; code: string } | null;
}) {
  const pricing = {
    priceConfig: jest.fn().mockResolvedValue({
      base: D(opts.base ?? '1600'),
      sale: opts.sale ? D(opts.sale) : null,
      extra: D(opts.extra ?? '800'),
      currency: opts.currency ?? 'USD',
    }),
  };
  const coupons = {
    validate: jest.fn().mockImplementation(async () => {
      if (!opts.coupon) throw new BadRequestException('no coupon');
      return { ...opts.coupon, id: 'c1' };
    }),
  };
  const svc = new CheckoutService(
    {} as never, // prisma
    {} as never, // audit
    {} as never, // mail
    {} as never, // notifications
    pricing as never,
    coupons as never,
    {} as never, // oxapay
  );
  return svc;
}

describe('CheckoutService.quote (money math)', () => {
  it('prices one account with no coupon', async () => {
    const svc = make({});
    const q = await svc.quote({ productSlug: 'scalper', accounts: 1 });
    expect(q.subtotal).toBe('1600.00');
    expect(q.total).toBe('1600.00');
    expect(q.discount).toBe('0.00');
    expect(q.coupon).toBeNull();
  });

  it('adds the extra-account price for additional accounts', async () => {
    const svc = make({});
    const q = await svc.quote({ productSlug: 'scalper', accounts: 3 });
    // 1600 + 2 * 800
    expect(q.subtotal).toBe('3200.00');
    expect(q.total).toBe('3200.00');
  });

  it('applies a coupon to the base price only, keeping extra accounts at list price', async () => {
    const svc = make({ coupon: { priceOverride: '1500', currency: 'USD', code: 'SAVE100' } });
    const q = await svc.quote({ productSlug: 'scalper', accounts: 2, couponCode: 'SAVE100' });
    // base 1500 + 1*800 = 2300 ; list 1600 + 800 = 2400 ; discount 100
    expect(q.subtotal).toBe('2400.00');
    expect(q.total).toBe('2300.00');
    expect(q.discount).toBe('100.00');
    expect(q.coupon).toEqual({ code: 'SAVE100', applied: true });
  });

  it('charges an automatic sale price to everyone, discount vs list, no coupon', async () => {
    const svc = make({ sale: '200' });
    const q = await svc.quote({ productSlug: 'investor', accounts: 1 });
    expect(q.subtotal).toBe('1600.00'); // list
    expect(q.total).toBe('200.00'); // charged
    expect(q.discount).toBe('1400.00');
    expect(q.coupon).toBeNull();
  });

  it('sale discounts the first account only; extras stay at list extra price', async () => {
    const svc = make({ sale: '200' });
    const q = await svc.quote({ productSlug: 'investor', accounts: 2 }); // 200 + 800
    expect(q.subtotal).toBe('2400.00'); // 1600 + 800
    expect(q.total).toBe('1000.00');
    expect(q.discount).toBe('1400.00');
  });

  it('a coupon only applies if it beats the automatic sale price', async () => {
    // coupon 300 is above the 200 sale -> rejected (does not reduce further)
    const svc = make({ sale: '200', coupon: { priceOverride: '300', currency: 'USD', code: 'X' } });
    await expect(
      svc.quote({ productSlug: 'investor', accounts: 1, couponCode: 'X' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('a coupon below the sale price stacks and wins', async () => {
    const svc = make({ sale: '200', coupon: { priceOverride: '150', currency: 'USD', code: 'DEEP' } });
    const q = await svc.quote({ productSlug: 'investor', accounts: 1, couponCode: 'DEEP' });
    expect(q.total).toBe('150.00');
    expect(q.subtotal).toBe('1600.00');
    expect(q.discount).toBe('1450.00');
  });

  it('rejects a coupon whose currency differs from the product', async () => {
    const svc = make({ coupon: { priceOverride: '1500', currency: 'EUR', code: 'EURO' } });
    await expect(
      svc.quote({ productSlug: 'scalper', accounts: 1, couponCode: 'EURO' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a coupon that does not reduce the price', async () => {
    const svc = make({ coupon: { priceOverride: '1600', currency: 'USD', code: 'NOOP' } });
    await expect(
      svc.quote({ productSlug: 'scalper', accounts: 1, couponCode: 'NOOP' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('CheckoutService.addonQuote (additional accounts at 50% off)', () => {
  it('charges half the base price for one extra account', async () => {
    const svc = make({ base: '1600' });
    const q = await svc.addonQuote({ productSlug: 'scalper', accounts: 1 });
    expect(q.subtotal).toBe('1600.00'); // list price of one account
    expect(q.total).toBe('800.00'); // half off
    expect(q.discount).toBe('800.00');
    expect(q.coupon).toBeNull();
  });

  it('scales the half price across multiple extra accounts', async () => {
    const svc = make({ base: '1600' });
    const q = await svc.addonQuote({ productSlug: 'scalper', accounts: 2 });
    expect(q.subtotal).toBe('3200.00');
    expect(q.total).toBe('1600.00'); // 2 * 800
    expect(q.discount).toBe('1600.00');
  });

  it('rounds the half price once, to the cent', async () => {
    const svc = make({ base: '1595' }); // half = 797.50
    const q = await svc.addonQuote({ productSlug: 'scalper', accounts: 3 });
    expect(q.total).toBe('2392.50'); // 3 * 797.50
  });

  it('rejects an unknown product', async () => {
    const svc = make({});
    await expect(
      svc.addonQuote({ productSlug: 'not-a-product', accounts: 1 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
