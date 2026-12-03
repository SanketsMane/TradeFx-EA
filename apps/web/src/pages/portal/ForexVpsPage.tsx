import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  Eye,
  EyeOff,
  Gauge,
  HardDrive,
  Loader2,
  MemoryStick,
  Network,
  Server,
  ShoppingCart,
  Zap,
} from 'lucide-react';
import { PortalHeader } from '@/components/layout/PortalLayout';
import { Card } from '@/components/ui/misc';
import { useToast } from '@/components/ui/toast';
import { useAsync } from '@/hooks/useAsync';
import { checkoutApi, vpsApi, type VpsSubscription } from '@/lib/api';
import { usePageTitle } from '@/lib/usePageTitle';
import { cn } from '@/lib/utils';

type Billing = 'monthly' | 'annual';
type PlanId = 'W1' | 'W2' | 'W3' | 'W4';

interface Plan {
  id: PlanId;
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

function countdown(toIso: string): { text: string; done: boolean } {
  const ms = new Date(toIso).getTime() - Date.now();
  if (ms <= 0) return { text: 'any moment now', done: true };
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return { text: `${m}m ${String(s).padStart(2, '0')}s`, done: false };
}

function CopyRow({ label, value, secret }: { label: string; value: string; secret?: boolean }) {
  const toast = useToast();
  const [show, setShow] = useState(!secret);
  return (
    <div className="flex items-center justify-between gap-3 border-b border-gray-50 py-2 last:border-0">
      <span className="text-sm text-gray-500">{label}</span>
      <div className="flex items-center gap-2">
        <span className="font-mono text-sm text-gray-900">{show ? value : '••••••••'}</span>
        {secret && (
          <button
            onClick={() => setShow((v) => !v)}
            className="text-gray-400 hover:text-gray-600"
            aria-label={show ? 'Hide' : 'Show'}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
        <button
          onClick={() => {
            void navigator.clipboard?.writeText(value);
            toast(`${label} copied`, 'success');
          }}
          className="text-gray-400 hover:text-gray-600"
          aria-label={`Copy ${label}`}
        >
          <Copy className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function VpsCard({ v }: { v: VpsSubscription }) {
  const [, setTick] = useState(0);
  const pending = v.status === 'PENDING_SETUP';
  // Tick every second so the countdown stays live.
  useEffect(() => {
    if (!pending) return;
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [pending]);

  if (pending) {
    const cd = countdown(v.dueBy);
    return (
      <Card className="p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold text-gray-900">{v.planName}</h3>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
            <Loader2 className="h-3 w-3 animate-spin" /> Activation in process
          </span>
        </div>
        <p className="mt-3 text-sm text-gray-600">
          Payment received. Our team is setting up your VPS and will deliver the login within 1 hour —
          here and by email.
        </p>
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-3">
          <Clock className="h-5 w-5 text-amber-600" />
          <div>
            <div className="text-xs font-medium text-amber-700">Estimated ready in</div>
            <div className="font-mono text-lg font-bold tabular-nums text-amber-900">{cd.text}</div>
          </div>
        </div>
      </Card>
    );
  }

  if (v.status === 'ACTIVE') {
    return (
      <Card className="p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold text-gray-900">{v.planName}</h3>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Active
          </span>
        </div>
        <p className="mt-2 text-xs text-gray-500">
          Connect with Remote Desktop (RDP) using the details below.
        </p>
        <div className="mt-3 rounded-xl border border-gray-100 px-4">
          {v.host && <CopyRow label="Host / IP" value={v.host} />}
          {v.port != null && <CopyRow label="Port" value={String(v.port)} />}
          {v.username && <CopyRow label="Username" value={v.username} />}
          {v.password && <CopyRow label="Password" value={v.password} secret />}
        </div>
        {v.notes && <p className="mt-3 text-sm text-gray-600">{v.notes}</p>}
        {v.expiresAt && (
          <p className="mt-3 text-xs text-gray-400">
            Renews / expires {new Date(v.expiresAt).toLocaleDateString()}
          </p>
        )}
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold text-gray-900">{v.planName}</h3>
        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-gray-600">
          {v.status.toLowerCase().replace('_', ' ')}
        </span>
      </div>
      <p className="mt-2 text-sm text-gray-500">
        This VPS is {v.status.toLowerCase()}. Contact support if you need it restored.
      </p>
    </Card>
  );
}

export default function ForexVpsPage() {
  usePageTitle('Forex VPS');
  const toast = useToast();
  const [billing, setBilling] = useState<Billing>('annual');
  const [buying, setBuying] = useState<PlanId | null>(null);

  const mine = useAsync(() => vpsApi.list(), []);
  const subs = mine.data ?? [];

  // Poll while any VPS is still being provisioned.
  const hasPending = subs.some((v) => v.status === 'PENDING_SETUP');
  const reloadMine = mine.reload;
  useEffect(() => {
    if (!hasPending) return;
    const t = setInterval(() => reloadMine(), 15000);
    return () => clearInterval(t);
  }, [hasPending, reloadMine]);

  const order = async (p: Plan) => {
    setBuying(p.id);
    try {
      const o = await checkoutApi.createVps({
        plan: p.id,
        cycle: billing,
        idempotencyKey: `vps-${p.id}-${billing}-${Date.now()}`,
      });
      if (o.paymentUrl) {
        window.open(o.paymentUrl, '_blank', 'noopener');
        toast('Payment opened in a new tab. Your VPS appears above once it confirms.', 'info');
        reloadMine();
      } else {
        toast('Could not open the payment page. Please try again.', 'error');
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not start checkout.', 'error');
    } finally {
      setBuying(null);
    }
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
        subtitle="Run your Expert Advisor 24/7 on a low-latency server built for trading. Pay in crypto; we set it up within an hour."
      />

      {/* My VPS */}
      {subs.length > 0 && (
        <div className="mb-8">
          <h2 className="mb-3 text-sm font-semibold text-gray-700">Your VPS</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {subs.map((v) => (
              <VpsCard key={v.id} v={v} />
            ))}
          </div>
        </div>
      )}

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
              disabled={buying !== null}
              className={cn(
                'mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60',
                p.featured
                  ? 'bg-brand-600 text-white hover:bg-brand-700'
                  : 'border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100',
              )}
            >
              {buying === p.id ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Starting checkout…
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4" /> Get {p.name}
                </>
              )}
            </button>
          </div>
        ))}
      </div>

      <p className="mt-4 text-center text-xs text-gray-400">
        Prices in USD and exclude applicable taxes. Pay in USDT or any supported coin via Oxapay — your
        VPS login is delivered within 1 hour, here and by email.
      </p>
    </>
  );
}
