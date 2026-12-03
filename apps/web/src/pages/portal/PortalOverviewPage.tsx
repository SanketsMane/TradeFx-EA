import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bot,
  Layers,
  TrendingDown,
  TrendingUp,
  Trophy,
  Wallet,
} from 'lucide-react';
import { PortalHeader, PreviewBanner } from '@/components/layout/PortalLayout';
import { Card, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/misc';
import { EquityCurve, PnlBars, type ChartPoint } from '@/components/ui/chart';
import { portalApi, type PortalDashboard } from '@/lib/api';
import { usePortalResource } from '@/lib/portalData';
import { demoDashboard, demoOverview } from '@/lib/demoPortalData';
import { amount, num, pct, pnlColor } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import { cn } from '@/lib/utils';

const roi = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(2)}%`;

/* ------------------------------------------------------------------ KPI tile */

function KpiTile({
  icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-500">{label}</span>
        <span className="grid h-8 w-8 place-content-center rounded-lg bg-gray-50 text-gray-400">
          {icon}
        </span>
      </div>
      <div className={cn('mt-3 text-2xl font-bold tracking-tight text-gray-900', tone)}>{value}</div>
      {sub && <div className="mt-1 text-xs text-gray-500">{sub}</div>}
    </Card>
  );
}

/* ------------------------------------------------------- P/L calendar heatmap */

function Heatmap({ series }: { series: PortalDashboard['dailySeries'] }) {
  const geo = useMemo(() => {
    if (series.length === 0) return null;
    const byDate = new Map(series.map((d) => [d.date, num(d.pnl)]));
    const maxAbs = Math.max(1, ...series.map((d) => Math.abs(num(d.pnl))));

    const first = new Date(series[0].date + 'T00:00:00Z');
    // Align the grid to the Monday on/before the first day.
    const start = new Date(first);
    const dow = (start.getUTCDay() + 6) % 7; // 0 = Monday
    start.setUTCDate(start.getUTCDate() - dow);

    const last = new Date(series[series.length - 1].date + 'T00:00:00Z');
    const cells: { date: string; pnl: number | null; col: number; row: number }[] = [];
    let cols = 0;
    for (let t = start.getTime(); t <= last.getTime(); t += 86_400_000) {
      const d = new Date(t);
      const key = d.toISOString().slice(0, 10);
      const diffDays = Math.round((t - start.getTime()) / 86_400_000);
      const col = Math.floor(diffDays / 7);
      const row = diffDays % 7;
      cols = Math.max(cols, col + 1);
      const pnl = byDate.has(key) ? byDate.get(key)! : null;
      cells.push({ date: key, pnl, col, row });
    }
    return { cells, cols, maxAbs };
  }, [series]);

  if (!geo) return null;
  const C = 13; // cell + gap
  const S = 11; // cell size

  const colorFor = (pnl: number | null) => {
    if (pnl == null) return '#f1f5f9'; // slate-100 — no trades
    if (pnl === 0) return '#e5e7eb';
    const a = Math.min(1, 0.22 + (Math.abs(pnl) / geo.maxAbs) * 0.78);
    return pnl > 0 ? `rgba(5,150,105,${a.toFixed(2)})` : `rgba(220,38,38,${a.toFixed(2)})`;
  };

  return (
    <div className="w-full overflow-x-auto">
      <svg width={geo.cols * C} height={7 * C} role="img" aria-label="Daily profit and loss">
        {geo.cells.map((c) => (
          <rect
            key={c.date}
            x={c.col * C}
            y={c.row * C}
            width={S}
            height={S}
            rx="2"
            fill={colorFor(c.pnl)}
          >
            <title>{`${c.date}: ${c.pnl == null ? 'no trades' : (c.pnl >= 0 ? '+' : '') + c.pnl.toFixed(2)}`}</title>
          </rect>
        ))}
      </svg>
    </div>
  );
}

/* -------------------------------------------------------- P/L by symbol bars */

function SymbolBars({ rows, currency }: { rows: PortalDashboard['bySymbol']; currency: string }) {
  if (rows.length === 0)
    return <p className="py-6 text-center text-sm text-gray-400">No closed trades yet.</p>;
  const maxAbs = Math.max(1, ...rows.map((r) => Math.abs(num(r.pnl))));
  return (
    <div className="space-y-2.5">
      {rows.map((r) => {
        const v = num(r.pnl);
        const up = v >= 0;
        return (
          <div key={r.symbol} className="flex items-center gap-3">
            <span className="w-16 shrink-0 font-mono text-xs text-gray-600">{r.symbol}</span>
            <div className="relative h-5 flex-1 rounded bg-gray-50">
              <div
                className={cn('absolute inset-y-0 rounded', up ? 'bg-emerald-500/80' : 'bg-red-500/80')}
                style={{ left: 0, width: `${(Math.abs(v) / maxAbs) * 100}%` }}
              />
            </div>
            <span className={cn('w-24 shrink-0 text-right text-xs font-semibold tabular-nums', pnlColor(v))}>
              {amount(r.pnl, currency, { sign: true })}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------- page */

export default function PortalOverviewPage() {
  usePageTitle('Dashboard');
  const dash = usePortalResource(() => portalApi.dashboard(), demoDashboard);
  const ov = usePortalResource(() => portalApi.overview(), demoOverview);

  const series = dash.data?.dailySeries ?? [];

  // Cumulative realised P/L curve over the window.
  const equityPoints: ChartPoint[] = useMemo(() => {
    let acc = 0;
    return series.map((d) => {
      acc += num(d.pnl);
      return { label: d.date.slice(5), value: Number(acc.toFixed(2)) };
    });
  }, [series]);

  // Monthly realised P/L bars.
  const monthPoints: ChartPoint[] = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of series) {
      const key = d.date.slice(0, 7);
      m.set(key, (m.get(key) ?? 0) + num(d.pnl));
    }
    return [...m.entries()].map(([key, v]) => {
      const dt = new Date(key + '-01T00:00:00Z');
      return {
        label: dt.toLocaleDateString(undefined, { month: 'short' }),
        value: Number(v.toFixed(2)),
      };
    });
  }, [series]);

  if (dash.loading || ov.loading) return <LoadingBlock label="Loading your dashboard…" />;
  if (dash.error) return <ErrorState message={dash.error} onRetry={dash.reload} />;
  if (!dash.data) return null;

  const { kpis, dailySeries, bySymbol, windowDays } = dash.data;
  const preview = dash.preview || ov.preview;
  const perf = ov.data?.performance ?? [];
  const dailyUp = num(kpis.dailyPnl) >= 0;

  return (
    <>
      {preview && <PreviewBanner />}
      <PortalHeader
        title="Dashboard"
        subtitle="Your live trading performance across every connected Expert Advisor."
        actions={
          <Link
            to="/app/accounts"
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
          >
            Connect an account <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      {/* Headline KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile
          icon={<Wallet className="h-4 w-4" />}
          label="Total equity"
          value={amount(kpis.totalEquity, kpis.currency)}
          sub={`Balance ${amount(kpis.totalBalance, kpis.currency)}`}
        />
        <KpiTile
          icon={<TrendingUp className="h-4 w-4" />}
          label="Total profit / loss"
          value={amount(kpis.totalPnl, kpis.currency, { sign: true })}
          tone={pnlColor(kpis.totalPnl)}
          sub={`${kpis.totalTrades.toLocaleString()} closed trades`}
        />
        <KpiTile
          icon={dailyUp ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
          label="Profit / loss today"
          value={amount(kpis.dailyPnl, kpis.currency, { sign: true })}
          tone={pnlColor(kpis.dailyPnl)}
          sub={
            <span className={kpis.dailyRoiPct >= 0 ? 'text-emerald-600' : 'text-red-600'}>
              {roi(kpis.dailyRoiPct)} on opening equity
            </span>
          }
        />
        <KpiTile
          icon={<Trophy className="h-4 w-4" />}
          label="Win rate"
          value={pct(kpis.winRate)}
          sub={`${kpis.activeBots} active bot${kpis.activeBots === 1 ? '' : 's'} · ${kpis.openPositions} open`}
        />
      </div>

      {/* Equity curve + monthly bars */}
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Cumulative profit / loss</h2>
              <p className="text-xs text-gray-500">Realised, last {windowDays} days</p>
            </div>
            <span className={cn('text-sm font-bold tabular-nums', pnlColor(kpis.totalPnl))}>
              {equityPoints.length ? amount(String(equityPoints[equityPoints.length - 1].value), kpis.currency, { sign: true }) : '—'}
            </span>
          </div>
          {equityPoints.length ? (
            <EquityCurve points={equityPoints} height={240} />
          ) : (
            <p className="py-10 text-center text-sm text-gray-400">No closed trades in this period yet.</p>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="mb-1 text-sm font-semibold text-gray-900">Monthly profit / loss</h2>
          <p className="mb-3 text-xs text-gray-500">Realised per calendar month</p>
          {monthPoints.length ? (
            <>
              <PnlBars points={monthPoints} height={190} />
              <div className="mt-1 flex justify-between px-1 text-[11px] text-gray-400">
                {monthPoints.map((p, i) => (
                  <span key={i}>{p.label}</span>
                ))}
              </div>
            </>
          ) : (
            <p className="py-10 text-center text-sm text-gray-400">No data yet.</p>
          )}
        </Card>
      </div>

      {/* Heatmap + by symbol */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-900">Daily activity</h2>
            <span className="flex items-center gap-2 text-[11px] text-gray-400">
              Loss
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: 'rgba(220,38,38,0.8)' }} />
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-100" />
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: 'rgba(5,150,105,0.8)' }} />
              Profit
            </span>
          </div>
          <Heatmap series={dailySeries} />
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900">
            <Layers className="h-4 w-4 text-gray-400" /> Profit / loss by symbol
          </h2>
          <SymbolBars rows={bySymbol} currency={kpis.currency} />
        </Card>
      </div>

      {/* Per-bot statements */}
      <h2 className="mb-4 mt-10 text-lg font-bold text-gray-900">Your Expert Advisors</h2>

      {perf.length === 0 ? (
        <EmptyState
          icon={<Bot className="h-6 w-6" />}
          title="No Expert Advisor running yet"
          description="Once you have a licence code, connect a MetaTrader account and your bot starts trading."
          action={
            <Link
              to="/app/accounts"
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Connect an account
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {perf.map((p) => (
            <Card key={p.licenseId} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 shrink-0 place-content-center rounded-lg bg-brand-50 text-brand-700">
                      <Bot className="h-4 w-4" />
                    </span>
                    <h3 className="truncate font-semibold text-gray-900">{p.productName}</h3>
                    <span
                      className={cn(
                        'ml-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
                        p.online ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500',
                      )}
                    >
                      <Activity className="h-3 w-3" /> {p.online ? 'Online' : 'Offline'}
                    </span>
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-500">
                    <Wallet className="h-3.5 w-3.5" />
                    {p.accountLabel}
                  </p>
                </div>
                <span
                  className={cn(
                    'shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold',
                    p.dailyRoiPct >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700',
                  )}
                >
                  {roi(p.dailyRoiPct)} today
                </span>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-gray-100 pt-4 sm:grid-cols-4">
                {[
                  { label: 'Equity', value: amount(p.equity, p.currency) },
                  { label: 'P/L today', value: amount(p.dailyPnl, p.currency, { sign: true }), tone: pnlColor(p.dailyPnl) },
                  { label: 'Total P/L', value: amount(p.totalPnl, p.currency, { sign: true }), tone: pnlColor(p.totalPnl) },
                  { label: 'Win rate', value: pct(p.winRate) },
                ].map((s) => (
                  <div key={s.label}>
                    <dt className="text-xs text-gray-500">{s.label}</dt>
                    <dd className={cn('mt-0.5 text-sm font-semibold text-gray-900', s.tone)}>{s.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
                <span className="text-xs text-gray-500">
                  {p.openPositions} open · {p.trades} trades
                </span>
                <Link
                  to={`/app/bots/${p.licenseId}`}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
                >
                  Trade statement <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
