import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Clock, Cpu, Gauge, HardDrive, MemoryStick, Network, Server, Zap } from 'lucide-react';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import { Band } from '@/components/investor/primitives';
import { useSeo } from '@/lib/useSeo';
import { breadcrumbSchema } from '@/lib/seo';
import { VPS_PLANS, VPS_SLA_MINUTES, type VpsBilling, type VpsPlan } from '@/lib/vpsPlans';
import { cn } from '@/lib/utils';

const usd = (n: number) => `$${n.toLocaleString('en-US')}`;

// Buying lives behind the sign-in. Linking straight to the protected portal
// route keeps the markup identical for every visitor (clean hydration); the
// route guard sends anyone not signed in to the login page.
const BUY_HREF = '/app/vps';

const TRUST = [
  { icon: Zap, title: 'Next to the broker', body: 'Hosted beside the major MT4/MT5 servers, so your orders fire with near-zero latency — no slippage from a slow home connection.' },
  { icon: Clock, title: 'Runs 24/5', body: 'Your Expert Advisor keeps trading even when your PC is off, asleep or offline. The server never sleeps.' },
  { icon: Gauge, title: 'Always on', body: 'Enterprise-grade hardware with redundant power and network, monitored around the clock to stay up.' },
];

const specRows = (p: VpsPlan) => [
  { icon: MemoryStick, label: `${p.ram} RAM` },
  { icon: Cpu, label: p.cpu },
  { icon: HardDrive, label: p.ssd },
  { icon: Network, label: `${p.bandwidth} bandwidth` },
  { icon: Server, label: `${p.port} port` },
];

function PlanCard({ p, billing }: { p: VpsPlan; billing: VpsBilling }) {
  const price = billing === 'annual' ? p.annual : p.monthly;

  return (
    <div
      className={cn(
        'relative flex flex-col rounded-2xl border bg-panel p-6',
        p.featured ? 'border-action shadow-lg' : 'border-line',
      )}
    >
      {p.featured && (
        <span className="absolute -top-3 left-6 rounded-full bg-action px-3 py-1 text-xs font-semibold text-white">
          Most popular
        </span>
      )}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-fg">{p.name}</h3>
        {p.tag && <span className="text-xs font-semibold uppercase tracking-wider text-faint">{p.tag}</span>}
      </div>

      <div className="mt-4 flex items-end gap-1">
        <span className="figure text-[2.25rem] leading-none text-fg">{usd(price)}</span>
        <span className="mb-1 text-sm text-soft">{billing === 'annual' ? '/year' : '/month'}</span>
      </div>
      <div className="mt-1 h-5 text-sm text-faint">
        {billing === 'annual' ? `Just $${p.monthlyEquiv}/mo, billed yearly` : 'Billed monthly'}
      </div>

      <ul className="mt-5 space-y-2.5">
        {specRows(p).map((s) => (
          <li key={s.label} className="flex items-center gap-2.5 text-sm text-soft">
            <s.icon className="h-4 w-4 shrink-0 text-faint" />
            {s.label}
          </li>
        ))}
      </ul>

      <Link
        to={BUY_HREF}
        className={cn('btn mt-6 w-full', p.featured ? 'btn-brand' : 'btn-line')}
      >
        {`Get ${p.name}`}
      </Link>
    </div>
  );
}

export default function ForexVpsMarketingPage() {
  const [billing, setBilling] = useState<VpsBilling>('annual');

  useSeo({
    title: 'Forex VPS for MT4 and MT5',
    path: '/forex-vps',
    description:
      'Low-latency Forex VPS hosting for MetaTrader 4 and MT5 Expert Advisors. Run your EA 24/5 next to the broker. NVMe plans from $25/month, pay in crypto, set up within an hour.',
    jsonLd: [
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Forex VPS', path: '/forex-vps' },
      ]),
    ],
  });

  return (
    <div className="site min-h-screen">
      <SiteHeader />

      <section className="border-b border-line">
        <div className="wrap py-16 sm:py-24">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-xs font-semibold text-soft">
            <Server className="h-3.5 w-3.5" /> Trading VPS
          </div>
          <h1 className="mt-5 max-w-3xl display text-[2.5rem] sm:text-[3.75rem]">
            A server that keeps your EA trading, day and night
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-soft">
            {`Your Expert Advisor only works while it’s running. A Forex VPS sits next to the broker and runs it 24/5 — so a closed laptop, a dropped Wi-Fi connection or a power cut never costs you a trade. Pay in crypto; we provision it within ${VPS_SLA_MINUTES} minutes.`}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#plans" className="btn btn-brand">
              See the plans
            </a>
            <Link to="/contact" className="btn btn-line">
              Talk to us first
            </Link>
          </div>
        </div>
      </section>

      {/* Why a VPS */}
      <Band>
        <div className="grid gap-5 sm:grid-cols-3">
          {TRUST.map((t) => (
            <div key={t.title} className="rounded-2xl border border-line bg-panel p-6">
              <span className="grid h-11 w-11 place-content-center rounded-xl bg-action/10 text-action-text">
                <t.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-bold text-fg">{t.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-soft">{t.body}</p>
            </div>
          ))}
        </div>
      </Band>

      {/* Plans */}
      <Band id="plans" sunk>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-fg sm:text-3xl">Pick a plan</h2>
            <p className="mt-1 text-soft">All plans run Windows, take MT4 and MT5, and set up within the hour.</p>
          </div>
          <div role="group" aria-label="Billing cycle" className="flex rounded-xl bg-raise p-1">
            {(['annual', 'monthly'] as VpsBilling[]).map((b) => (
              <button
                key={b}
                type="button"
                aria-pressed={b === billing}
                onClick={() => setBilling(b)}
                className={cn(
                  'focus-ring min-h-10 rounded-lg px-4 text-sm font-medium transition-colors',
                  b === billing ? 'bg-panel text-fg' : 'text-soft hover:text-fg',
                )}
              >
                {b === 'annual' ? 'Yearly · save ~17%' : 'Monthly'}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VPS_PLANS.map((p) => (
            <PlanCard key={p.id} p={p} billing={billing} />
          ))}
        </div>

        <p className="mt-6 text-sm text-faint">
          {`Prices in USD, payable in USDT or any major coin via Oxapay. After payment confirms we send your server’s address and login within ${VPS_SLA_MINUTES} minutes.`}
        </p>
      </Band>

      {/* How it works */}
      <Band>
        <h2 className="text-2xl font-bold text-fg sm:text-3xl">How it works</h2>
        <ol className="mt-6 grid gap-5 sm:grid-cols-3">
          {[
            ['Pick a plan and pay', 'Choose the size that fits your EA and pay in crypto. You get an invoice straight away.'],
            ['We set it up', `Within ${VPS_SLA_MINUTES} minutes we provision the server and send you the address, username and password.`],
            ['Log in and run your EA', 'Connect with Remote Desktop, open MetaTrader, attach your Expert Advisor, and leave it running.'],
          ].map(([title, body], i) => (
            <li key={title} className="rounded-2xl border border-line bg-panel p-6">
              <span className="figure text-sm text-action-text">{`Step ${i + 1}`}</span>
              <h3 className="mt-2 text-base font-bold text-fg">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-soft">{body}</p>
            </li>
          ))}
        </ol>
      </Band>

      {/* CTA */}
      <Band sunk>
        <div className="rounded-3xl border border-line bg-panel p-8 text-center sm:p-12">
          <h2 className="display text-[1.75rem] sm:text-[2.25rem]">Ready to run your EA 24/5?</h2>
          <p className="mx-auto mt-3 max-w-xl text-soft">
            Get a trading VPS today and never miss a trade to a sleeping computer again.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to={BUY_HREF} className="btn btn-brand">
              <Check className="mr-1.5 h-4 w-4" /> Get started
            </Link>
            <Link to="/services/trading-vps" className="btn btn-line">
              Read the details
            </Link>
          </div>
        </div>
      </Band>

      <SiteFooter />
    </div>
  );
}
