import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, Gauge, Headset, Info, ShieldCheck, Zap } from 'lucide-react';
import { PortalHeader } from '@/components/layout/PortalLayout';
import { Card } from '@/components/ui/misc';
import { VANTAGE_REFERRAL_CODE, VANTAGE_SIGNUP_URL } from '@/lib/contact';
import { usePageTitle } from '@/lib/usePageTitle';
import { cn } from '@/lib/utils';

const perks = [
  { icon: Gauge, title: 'Low spreads', body: 'Raw spreads from 0.0 pips on Gold — more of the edge stays yours.' },
  { icon: Zap, title: 'Fast execution', body: 'Deep liquidity and quick fills, which is exactly what our EAs need.' },
  { icon: Headset, title: 'Full support', body: 'Join through us and our team helps you set up and connect, end to end.' },
  { icon: ShieldCheck, title: 'Your money stays yours', body: 'The account is in your name. We only place trades — never hold or withdraw funds.' },
];

const steps = [
  'Open a live account with Vantage through the button below (use referral code z5yyLyq5).',
  'Fund it with whatever you intend to trade — the money stays in your name.',
  'Install your Expert Advisor, enter your licence code, and it starts trading on that account.',
];

export default function BrokerAccountPage() {
  usePageTitle('Recommended Broker');
  const [copied, setCopied] = useState(false);
  const [logoOk, setLogoOk] = useState(true);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(VANTAGE_REFERRAL_CODE);
      setCopied(true);
    } catch {
      /* clipboard blocked — the code is on screen anyway */
    }
  };

  return (
    <>
      <PortalHeader
        title="Recommended Broker"
        subtitle="Trade on the broker we trust — low spreads and full support when you join through us."
      />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* Hero: Vantage */}
        <Card className="overflow-hidden">
          <div className="border-b border-gray-100 bg-gradient-to-br from-brand-600 to-brand-700 p-6 text-white">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider">
                Recommended
              </span>
            </div>
            {logoOk ? (
              <img
                src="/brokers/vantage.svg"
                alt="Vantage"
                className="mt-3 h-9 w-auto"
                onError={() => setLogoOk(false)}
              />
            ) : (
              <h2 className="mt-3 text-2xl font-bold">Vantage</h2>
            )}
            <p className="mt-2 max-w-md text-sm leading-relaxed text-white/85">
              A globally regulated broker with tight Gold spreads and fast execution. Open through
              our link and you get our hands-on setup support.
            </p>
          </div>

          <div className="p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {perks.map((p) => (
                <div key={p.title} className="flex gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-content-center rounded-lg bg-brand-50 text-brand-700">
                    <p.icon className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-gray-900">{p.title}</h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-gray-600">{p.body}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Referral code */}
            <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
                Referral code
              </p>
              <div className="mt-2 flex items-center gap-3">
                <code className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 font-mono text-base font-semibold tracking-[0.2em] text-gray-900">
                  {VANTAGE_REFERRAL_CODE}
                </code>
                <button
                  type="button"
                  onClick={copyCode}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors',
                    copied
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50',
                  )}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                Enter this code during sign-up so your account is linked to us for support.
              </p>
            </div>

            <a
              href={VANTAGE_SIGNUP_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-700 sm:w-auto"
            >
              Open a live account with Vantage <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </Card>

        <aside className="space-y-5">
          <Card className="p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
              What happens next
            </h2>
            <ol className="mt-4 space-y-3">
              {steps.map((s, i) => (
                <li key={s} className="flex gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-content-center rounded-full bg-brand-600 text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <span className="text-sm leading-relaxed text-gray-700">{s}</span>
                </li>
              ))}
            </ol>
          </Card>

          <div className="flex gap-2.5 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" />
            <p className="text-xs leading-relaxed text-gray-600">
              This is an affiliate link. If you open an account through it, we may receive a
              commission from the broker at no extra cost to you. You’re free to use any MT5 broker —
              our Expert Advisors work the same either way.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
