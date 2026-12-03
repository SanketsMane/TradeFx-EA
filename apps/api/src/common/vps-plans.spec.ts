import {
  VPS_PLANS,
  isBillingCycle,
  isVpsPlan,
  vpsPrice,
  vpsProductName,
  vpsProductSlug,
} from './vps-plans';

describe('vps-plans catalogue', () => {
  it('prices each plan from the catalogue', () => {
    expect(vpsPrice('W1', 'monthly')).toBe(25);
    expect(vpsPrice('W1', 'annual')).toBe(250);
    expect(vpsPrice('W4', 'monthly')).toBe(55);
    expect(vpsPrice('W4', 'annual')).toBe(550);
  });

  it('gives two months free on annual (annual = 10 × monthly)', () => {
    for (const code of Object.keys(VPS_PLANS) as (keyof typeof VPS_PLANS)[]) {
      expect(VPS_PLANS[code].annual).toBe(VPS_PLANS[code].monthly * 10);
    }
  });

  it('derives the order slug and name', () => {
    expect(vpsProductSlug('W2')).toBe('vps-w2');
    expect(vpsProductName('W2', 'annual')).toBe('Cloud W2 · Annual');
    expect(vpsProductName('W3', 'monthly')).toBe('Cloud W3 · Monthly');
  });

  it('validates plan + cycle inputs', () => {
    expect(isVpsPlan('W1')).toBe(true);
    expect(isVpsPlan('W9')).toBe(false);
    expect(isBillingCycle('annual')).toBe(true);
    expect(isBillingCycle('weekly')).toBe(false);
  });
});
