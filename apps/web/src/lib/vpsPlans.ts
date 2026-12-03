/**
 * Forex VPS plan catalogue (display copy for the site + portal).
 *
 * Pricing here is for presentation only. The server re-derives every charge from
 * its own catalogue in apps/api/src/common/vps-plans.ts, which is the single
 * source of truth for money. Keep the two in sync when prices change.
 */

export type VpsBilling = 'monthly' | 'annual';
export type VpsPlanId = 'W1' | 'W2' | 'W3' | 'W4';

export interface VpsPlan {
  id: VpsPlanId;
  name: string;
  tag?: string;
  monthly: number;
  annual: number;
  /** Annual price expressed per month, for the "billed yearly" line. */
  monthlyEquiv: string;
  ram: string;
  cpu: string;
  ssd: string;
  bandwidth: string;
  port: string;
  featured?: boolean;
}

export const VPS_PLANS: VpsPlan[] = [
  { id: 'W1', name: 'Cloud W1', tag: 'Entry', monthly: 25, annual: 250, monthlyEquiv: '20.83', ram: '2 GB', cpu: '1 vCPU', ssd: '40 GB NVMe', bandwidth: '2 TB', port: '1 Gbps' },
  { id: 'W2', name: 'Cloud W2', monthly: 35, annual: 350, monthlyEquiv: '29.17', ram: '4 GB', cpu: '2 vCPU', ssd: '80 GB NVMe', bandwidth: '4 TB', port: '1 Gbps', featured: true },
  { id: 'W3', name: 'Cloud W3', tag: 'Advanced', monthly: 45, annual: 450, monthlyEquiv: '37.50', ram: '6 GB', cpu: '4 vCPU', ssd: '120 GB NVMe', bandwidth: '8 TB', port: '1 Gbps' },
  { id: 'W4', name: 'Cloud W4', monthly: 55, annual: 550, monthlyEquiv: '45.83', ram: '12 GB', cpu: '8 vCPU', ssd: '160 GB NVMe', bandwidth: '16 TB', port: '1 Gbps' },
];

/** How soon we commit to provisioning after payment confirms. */
export const VPS_SLA_MINUTES = 60;
