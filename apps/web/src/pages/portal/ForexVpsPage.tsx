import { useState } from 'react';
import { Check, Clock, Cpu, Gauge, HardDrive, MemoryStick, Network, Send, Server, Zap } from 'lucide-react';
import { PortalHeader } from '@/components/layout/PortalLayout';
import { getUser } from '@/lib/api';
import { SUPPORT_EMAIL, TELEGRAM_URL } from '@/lib/contact';
import { usePageTitle } from '@/lib/usePageTitle';
import { cn } from '@/lib/utils';

type Billing = 'monthly' | 'annual';

interface Plan {
  id: string;
  name: string;
  tag?: string;
  monthly: number;
  annual: number;
  monthlyEquiv: string;
  ram: string;
  cpu: string;
  ssd: string;
  bandwidth: string;
  port: string;
  featured?: boolean;
}

const PLANS: Plan[] = [
  { id: 'W1', name: 'Cloud W1', tag: 'Entry', monthly: 25, annual: 250, monthlyEquiv: '20.83', ram: '2 GB', cpu: '1 vCPU', ssd: '40 GB NVMe', bandwidth: '2 TB', port: '1 Gbps' },
  { id: 'W2', name: 'Cloud W2', monthly: 35, annual: 350, monthlyEquiv: '29.17', ram: '4 GB', cpu: '2 vCPU', ssd: '80 GB NVMe', bandwidth: '4 TB', port: '1 Gbps', featured: true },
  { id: 'W3', name: 'Cloud W3', tag: 'Advanced', monthly: 45, annual: 450, monthlyEquiv: '37.50', ram: '6 GB', cpu: '4 vCPU', ssd: '120 GB NVMe', bandwidth: '8 TB', port: '1 Gbps' },
  { id: 'W4', name: 'Cloud W4', monthly: 55, annual: 550, monthlyEquiv: '45.83', ram: '12 GB', cpu: '8 vCPU', ssd: '160 GB NVMe', bandwidth: '16 TB', port: '1 Gbps' },
];

const TRUST = [
  { icon: Zap, title: 'Instant execution', body: 'Sits next to the broker, so orders fire with near-zero latency.' },
  { icon: Gauge, title: 'Low latency', body: 'Fast, stable routing to MT4/MT5 servers — no home-internet lag.' },
  { icon: Clock, title: '99.99% uptime', body: 'Your EA runs 24/5 even when your PC is off or offline.' },
];

export default function ForexVpsPage() {
  usePageTitle('Forex VPS');
  const user = getUser();
  const [billing, setBilling] = useState<Billing>('annual');

  const order = (p: Plan) => {
    const cycleLabel = billing === 'annual' ? 'Annual (2 months free)' : 'Monthly';
    const price = billing === 'annual' ? `$${p.annual}/year` : `$${p.monthly}/month`;
    const subject = `Forex VPS order — ${p.name} (${billing === 'annual' ? 'Annual' : 'Monthly'})`;
    const body = [
      "I'd like to order a Forex VPS:",
      '',
      `Plan: ${p.name}`,
      `Billing: ${cycleLabel}`,
      `Price: ${price}`,
      `Specs: ${p.ram} RAM · ${p.cpu} · ${p.ssd} · ${p.bandwidth} bandwidth · ${p.port}`,
      '',
      `Account: ${user?.email ?? ''}`,
    ].join('\n');
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const specs = (p: Plan) => [
    { icon: MemoryStick, label: `${p.ram} RAM` },
    { icon: Cpu, label: p.cpu },
    { icon: HardDrive, label: p.ssd },
    { icon: Network, label: `${p.bandwidth} bandwidth` },
    { icon: Server, label: `${p.port} port` },
  ];

  return (
    <>
      <PortalHeader
        title="Forex VPS"
        subtitle="Run your Expert Advisor 24/7 on a low-latency server built for trading."
        actions={
          <a
            href={TELEGRAM_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
          >
            <Send className="h-4 w-4" /> Ask about VPS
          </a>
        }
      />

      {/* Trust strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        {TRUST.map((t) => (
          <div key={t.title} className="flex items-start gap-3 rounded-2xl border border-gray-200 bg-white p-4">
            <span className="grid h-10 w-10 shrink-0 place-content-center rounded-xl bg-brand-50 text-brand-700">
              <t.icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-gray-900">{t.title}</h3>
              <p className="mt-0.5 text-xs leading-relaxed text-gray-600">{t.body}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Billing toggle */}
      <div className="mt-8 flex items-center justify-center">
        <div className="inline-flex items-center rounded-full border border-gray-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setBilling('monthly')}
            className={cn(
              'rounded-full px-4 py-1.5 text-sm font-semibold transition-colors',
              billing === 'monthly' ? 'bg-brand-600 text-white' : 'text-gray-600 hover:text-gray-900',
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBilling('annual')}
            className={cn(
              'flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors',
              billing === 'annual' ? 'bg-brand-600 text-white' : 'text-gray-600 hover:text-gray-900',
            )}
          >
            Annual
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[11px] font-bold',
                billing === 'annual' ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700',
              )}
            >
              2 months free
            </span>
          </button>
        </div>
      </div>

      {/* Plans */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((p) => (
          <div
            key={p.id}
            className={cn(
              'relative flex flex-col rounded-2xl border bg-white p-5 transition-shadow hover:shadow-sm',
              p.featured ? 'border-brand-300 ring-1 ring-brand-200' : 'border-gray-200',
            )}
          >
            {p.featured && (
              <span className="absolute -top-2.5 left-5 rounded-full bg-brand-600 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                Popular
              </span>
            )}
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">{p.name}</h3>
              {p.tag && (
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-500">
                  {p.tag}
                </span>
              )}
            </div>

            <div className="mt-4">
              {billing === 'annual' ? (
                <>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold tracking-tight text-gray-900">${p.annual}</span>
                    <span className="text-sm font-medium text-gray-400">/yr</span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    ≈ ${p.monthlyEquiv}/mo · <span className="font-semibold text-emerald-600">2 months free</span>
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold tracking-tight text-gray-900">${p.monthly}</span>
                    <span className="text-sm font-medium text-gray-400">/mo</span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">or ${p.annual}/yr with 2 months free</p>
                </>
              )}
            </div>

            <ul className="mt-4 flex-1 space-y-2 border-t border-gray-100 pt-4">
              {specs(p).map((s) => (
                <li key={s.label} className="flex items-center gap-2 text-sm text-gray-700">
                  <s.icon className="h-4 w-4 shrink-0 text-brand-600" />
                  {s.label}
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => order(p)}
              className={cn(
                'mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors',
                p.featured
                  ? 'bg-brand-600 text-white hover:bg-brand-700'
                  : 'border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100',
              )}
            >
              <Check className="h-4 w-4" /> Get {p.name}
            </button>
          </div>
        ))}
      </div>

      <p className="mt-4 text-center text-xs text-gray-400">
        Prices in USD and exclude applicable taxes. Choosing a plan sends your order to our team,
        who set up your VPS and share the login — usually the same day.
      </p>
    </>
  );
}
