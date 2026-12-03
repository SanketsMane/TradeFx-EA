import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Rocket, Wallet } from 'lucide-react';
import { PortalHeader, PreviewBanner } from '@/components/layout/PortalLayout';
import { Card, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/misc';
import ActivateEaDialog from '@/components/portal/ActivateEaDialog';
import { portalApi, type EaLicense } from '@/lib/api';
import { usePortalResource } from '@/lib/portalData';
import { demoLicenses } from '@/lib/demoPortalData';
import { money } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import { cn } from '@/lib/utils';

const ONLINE_WINDOW_MS = 3 * 60 * 60 * 1000;
const isOnline = (iso: string | null) =>
  Boolean(iso && Date.now() - new Date(iso).getTime() < ONLINE_WINDOW_MS);

function sinceLabel(iso: string | null): string {
  if (!iso) return 'never';
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  return `${Math.round(hrs / 24)} d ago`;
}

export default function TradingAccountsPage() {
  usePageTitle('Trading Accounts');
  const [activate, setActivate] = useState<EaLicense | null>(null);
  const licenses = usePortalResource(() => portalApi.licenses(), demoLicenses);

  const all = licenses.data ?? [];
  const running = all.filter((l) => l.eaActivation);
  const pending = all.filter((l) => !l.eaActivation && l.status === 'UNASSIGNED');

  return (
    <>
      {licenses.preview && <PreviewBanner />}
      <PortalHeader
        title="Trading Accounts"
        subtitle="The MetaTrader accounts your Expert Advisors are running on, reported by each EA."
        actions={
          <Link
            to="/app/bots"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
          >
            <Rocket className="h-4 w-4" /> Activate an EA
          </Link>
        }
      />

      {licenses.loading ? (
        <LoadingBlock label="Loading your accounts…" />
      ) : licenses.error ? (
        <ErrorState message={licenses.error} onRetry={licenses.reload} />
      ) : running.length === 0 && pending.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-6 w-6" />}
          title="No account running yet"
          description="Install an Expert Advisor you own on your own MetaTrader terminal and enter its licence code. The account it runs on shows up here automatically — you never hand over a password."
          action={
            <Link
              to="/app/bots"
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              <Rocket className="h-4 w-4" /> Activate an Expert Advisor
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {running.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {running.map((lic) => {
                const a = lic.eaActivation!;
                const online = isOnline(a.lastSeenAt);
                return (
                  <Card key={lic.id} className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="truncate font-semibold text-gray-900">
                          Account {a.accountLogin}
                        </h2>
                        <p className="mt-1 text-xs text-gray-500">
                          {a.platform} · <span className="capitalize">{a.accountType.toLowerCase()}</span>
                          {a.broker ? ` · ${a.broker}` : ''}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold',
                          online ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600',
                        )}
                      >
                        <span className={cn('h-2 w-2 rounded-full', online ? 'bg-emerald-500' : 'bg-gray-400')} />
                        {online ? 'Online' : sinceLabel(a.lastSeenAt)}
                      </span>
                    </div>

                    <dl className="mt-4 space-y-2 border-t border-gray-100 pt-4 text-sm">
                      <div className="flex justify-between gap-3">
                        <dt className="text-gray-500">Expert Advisor</dt>
                        <dd className="truncate font-medium text-gray-900">{lic.productName}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-gray-500">Server</dt>
                        <dd className="truncate font-medium text-gray-900">{a.server}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-gray-500">Balance</dt>
                        <dd className="font-medium text-gray-900">{a.balance ? money(a.balance) : '—'}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-gray-500">Equity</dt>
                        <dd className="font-medium text-gray-900">{a.equity ? money(a.equity) : '—'}</dd>
                      </div>
                    </dl>

                    <Link
                      to={`/app/bots/${lic.id}`}
                      className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
                    >
                      View trade statement <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Card>
                );
              })}
            </div>
          )}

          {pending.length > 0 && (
            <div>
              <h2 className="mb-3 text-sm font-semibold text-gray-700">Waiting to be activated</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {pending.map((lic) => (
                  <Card key={lic.id} className="flex items-center justify-between gap-3 p-5">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-gray-900">{lic.productName}</h3>
                      <p className="mt-1 text-xs text-amber-700">Not activated yet</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActivate(lic)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
                    >
                      <Rocket className="h-4 w-4" /> Activate
                    </button>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-content-center rounded-xl bg-brand-50 text-brand-700">
            <Building2 className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-semibold text-gray-900">Do not have a broker account yet?</h2>
            <p className="mt-1 max-w-lg text-sm text-gray-600">
              Open one through our partner — we can help you get set up and make sure the Expert
              Advisor runs cleanly on it.
            </p>
          </div>
        </div>
        <Link
          to="/app/broker"
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
        >
          Open a broker account
        </Link>
      </div>

      <ActivateEaDialog
        open={activate !== null}
        onClose={() => setActivate(null)}
        license={activate}
        onConnected={licenses.reload}
      />
    </>
  );
}
