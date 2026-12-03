import { useEffect, useState } from 'react';
import { Cpu, RefreshCw, Radio } from 'lucide-react';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { Badge, Card, EmptyState, ErrorState, LoadingBlock, StatCard } from '@/components/ui/misc';
import { useAsync } from '@/hooks/useAsync';
import { useToast } from '@/components/ui/toast';
import { money, num, pnlColor } from '@/lib/format';
import { eaApi, type EaActivation, type EaTrade } from '@/lib/api';

const REFRESH_MS = 10_000;

function ago(ts: string | null): string {
  if (!ts) return 'never';
  const s = Math.max(0, Math.round((Date.now() - new Date(ts).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}

function dt(ts: string | null): string {
  return ts ? new Date(ts).toLocaleString() : '—';
}

export default function EaMonitorPage() {
  const { data: rows, loading, error, reload } = useAsync(() => eaApi.activations(), []);
  const [selected, setSelected] = useState<EaActivation | null>(null);
  const [showcasePending, setShowcasePending] = useState<string | null>(null);
  const toast = useToast();

  // Live refresh of the activations list.
  useEffect(() => {
    const t = setInterval(reload, REFRESH_MS);
    return () => clearInterval(t);
  }, [reload]);

  async function toggleShowcase(r: EaActivation) {
    setShowcasePending(r.id);
    try {
      await eaApi.setShowcase(r.id, !r.showcase);
      toast(
        r.showcase ? 'Removed from public showcase' : 'Set as the public showcase',
        'success',
      );
      await reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not update showcase', 'error');
    } finally {
      setShowcasePending(null);
    }
  }

  const list = rows ?? [];
  const online = list.filter((r) => r.online).length;
  const openPos = list.reduce((a, r) => a + r.openPositions, 0);
  const trades = list.reduce((a, r) => a + r.tradeCount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="EA Monitor"
        subtitle="Live view of every Sanket's Gold EA checked in against its licence."
        actions={
          <button
            onClick={reload}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Licensed EAs" value={String(list.length)} />
        <StatCard label="Online now" value={`${online} / ${list.length}`} />
        <StatCard label="Open positions" value={String(openPos)} />
        <StatCard label="Trades recorded" value={String(trades)} />
      </div>

      {loading && !rows ? (
        <LoadingBlock label="Loading EAs…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState icon={<Cpu className="h-6 w-6" />} title="No EAs yet" description="Running EAs appear here once they verify their licence." />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3 text-right">Equity</th>
                <th className="px-4 py-3 text-right">Open</th>
                <th className="px-4 py-3 text-right">Trades</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last seen</th>
                <th className="px-4 py-3">Showcase</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => setSelected(r)}
                  className={`cursor-pointer border-b border-gray-50 hover:bg-gray-50 ${selected?.id === r.id ? 'bg-amber-50' : ''}`}
                >
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{r.account}</div>
                    <div className="text-xs text-gray-500">
                      <Badge tone={r.accountType === 'REAL' ? 'red' : 'gray'}>{r.accountType}</Badge> {r.broker ?? r.server}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-gray-900">{r.customer?.fullName ?? '—'}</div>
                    <div className="text-xs text-gray-500">{r.customer?.email ?? ''}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{r.product}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.balance ? money(r.balance) : '—'}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.equity ? money(r.equity) : '—'}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.openPositions}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.tradeCount}</td>
                  <td className="px-4 py-3">
                    {r.status === 'BLOCKED' ? (
                      <Badge tone="red">Blocked</Badge>
                    ) : r.online ? (
                      <Badge tone="green">Online</Badge>
                    ) : (
                      <Badge tone="gray">Offline</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{ago(r.lastSeenAt)}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        void toggleShowcase(r);
                      }}
                      disabled={showcasePending === r.id}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50 ${
                        r.showcase
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                      }`}
                      title={
                        r.showcase
                          ? 'This account is shown publicly. Click to stop showing it.'
                          : 'Show this account publicly as the live performance showcase.'
                      }
                    >
                      <Radio className="h-3.5 w-3.5" />
                      {r.showcase ? 'Public' : 'Set public'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {selected && <TradesPanel activation={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function TradesPanel({ activation, onClose }: { activation: EaActivation; onClose: () => void }) {
  const { data: trades, loading, error, reload } = useAsync(() => eaApi.trades(activation.id), [activation.id]);
  useEffect(() => {
    const t = setInterval(reload, REFRESH_MS);
    return () => clearInterval(t);
  }, [reload]);

  const list: EaTrade[] = trades ?? [];

  return (
    <Card className="overflow-x-auto">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="font-medium text-gray-900">
          Trades — account {activation.account}{' '}
          <span className="text-sm font-normal text-gray-500">({activation.product})</span>
        </div>
        <button onClick={onClose} className="text-sm text-gray-500 hover:text-gray-800">
          Close
        </button>
      </div>
      {loading && !trades ? (
        <LoadingBlock label="Loading trades…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState title="No trades yet" description="This EA has not reported any trades." />
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500">
              <th className="px-4 py-2">Opened</th>
              <th className="px-4 py-2">Strat</th>
              <th className="px-4 py-2">Symbol</th>
              <th className="px-4 py-2">Side</th>
              <th className="px-4 py-2 text-right">Lots</th>
              <th className="px-4 py-2 text-right">Open</th>
              <th className="px-4 py-2 text-right">Close</th>
              <th className="px-4 py-2 text-right">P/L</th>
              <th className="px-4 py-2">State</th>
            </tr>
          </thead>
          <tbody>
            {list.map((t) => (
              <tr key={t.id} className="border-b border-gray-50">
                <td className="px-4 py-2 text-gray-600">{dt(t.openTime)}</td>
                <td className="px-4 py-2">{t.strategy ? `S${t.strategy}` : '—'}</td>
                <td className="px-4 py-2 text-gray-900">{t.symbol}</td>
                <td className="px-4 py-2">
                  <Badge tone={t.side === 'BUY' ? 'green' : 'red'}>{t.side}</Badge>
                </td>
                <td className="px-4 py-2 text-right tabular-nums">{num(t.lots).toFixed(2)}</td>
                <td className="px-4 py-2 text-right tabular-nums">{num(t.openPrice).toFixed(2)}</td>
                <td className="px-4 py-2 text-right tabular-nums">{t.closePrice ? num(t.closePrice).toFixed(2) : '—'}</td>
                <td className={`px-4 py-2 text-right tabular-nums ${pnlColor(t.profit)}`}>
                  {t.profit != null ? money(t.profit, { sign: true }) : '—'}
                </td>
                <td className="px-4 py-2">
                  {t.open ? <Badge tone="amber">Open</Badge> : <Badge tone="gray">{t.reason ?? 'Closed'}</Badge>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
