/**
 * Forex VPS plan catalogue — the SERVER-SIDE source of truth for pricing.
 *
 * The web app renders its own plan cards, but every charge is computed here from
 * {plan, cycle}; a client-sent price is never trusted. Annual = 10× monthly
 * (two months free). Prices are whole USD; money is handled as exact decimals at
 * the checkout boundary.
 */
export type VpsPlanCode = 'W1' | 'W2' | 'W3' | 'W4';
export type BillingCycle = 'monthly' | 'annual';

export interface VpsPlanDef {
  plan: VpsPlanCode;
  name: string;
  monthly: number;
  annual: number;
  ram: string;
  cpu: string;
  ssd: string;
  bandwidth: string;
  port: string;
}

export const VPS_PLANS: Record<VpsPlanCode, VpsPlanDef> = {
  W1: { plan: 'W1', name: 'Cloud W1', monthly: 25, annual: 250, ram: '2 GB', cpu: '1 vCPU', ssd: '40 GB NVMe', bandwidth: '2 TB', port: '1 Gbps' },
  W2: { plan: 'W2', name: 'Cloud W2', monthly: 35, annual: 350, ram: '4 GB', cpu: '2 vCPU', ssd: '80 GB NVMe', bandwidth: '4 TB', port: '1 Gbps' },
  W3: { plan: 'W3', name: 'Cloud W3', monthly: 45, annual: 450, ram: '6 GB', cpu: '4 vCPU', ssd: '120 GB NVMe', bandwidth: '8 TB', port: '1 Gbps' },
  W4: { plan: 'W4', name: 'Cloud W4', monthly: 55, annual: 550, ram: '12 GB', cpu: '8 vCPU', ssd: '160 GB NVMe', bandwidth: '16 TB', port: '1 Gbps' },
};

export const VPS_CURRENCY = 'USD';

/** The SLA within which an admin delivers credentials after payment. */
export const VPS_SLA_MINUTES = 60;

export function isVpsPlan(v: string): v is VpsPlanCode {
  return v in VPS_PLANS;
}

export function isBillingCycle(v: string): v is BillingCycle {
  return v === 'monthly' || v === 'annual';
}

/** Price in whole USD for a plan + cycle. */
export function vpsPrice(plan: VpsPlanCode, cycle: BillingCycle): number {
  const def = VPS_PLANS[plan];
  return cycle === 'annual' ? def.annual : def.monthly;
}

/** The order product slug for a VPS plan, e.g. "vps-w1". */
export function vpsProductSlug(plan: VpsPlanCode): string {
  return `vps-${plan.toLowerCase()}`;
}

/** Human product name, e.g. "Cloud W1 · Annual". */
export function vpsProductName(plan: VpsPlanCode, cycle: BillingCycle): string {
  return `${VPS_PLANS[plan].name} · ${cycle === 'annual' ? 'Annual' : 'Monthly'}`;
}
