import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Bot, Wallet } from 'lucide-react';
import { PortalHeader, PreviewBanner } from '@/components/layout/PortalLayout';
import { Card, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/misc';
import {
  BarChartCard,
  BreakdownCard,
  BREAKDOWN_COLORS,
  FilterButton,
  HeatmapCard,
  SummaryCard,
  type BarPoint,
  type HeatCell,
  type Segment,
} from '@/components/dashboard/widgets';
import { portalApi } from '@/lib/api';
import { usePortalResource } from '@/lib/portalData';
import { demoDashboard, demoOverview } from '@/lib/demoPortalData';
import { amount, num, pct, pnlColor } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import { cn } from '@/lib/utils';

const DAY = 86_400_000;
const roi = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(2)}%`;
const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export default function PortalOverviewPage() {
  usePageTitle('Dashboard');
  const dash = usePortalResource(() => portalApi.dashboard(), demoDashboard);
  const ov = usePortalResource(() => portalApi.overview(), demoOverview);

  const d = dash.data;

  const view = useMemo(() => {
    if (!d) return null;
    const { kpis, dailySeries, bySymbol, byBot } = d;
    const ccy = kpis.currency;
    const fmt = (n: number) => amount(n.toFixed(2), ccy, { sign: true });

    const sumSince = (days: number) => {
      const cut = dayKey(Date.now() - (days - 1) * DAY);
      return dailySeries.filter((x) => x.date >= cut).reduce((t, x) => t + num(x.pnl), 0);
    };

    // Last 14 days P/L bars (signed).
    const map = new Map(dailySeries.map((x) => [x.date, x]));
    const today = new Date();
    const todayMid = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
    const bars: BarPoint[] = [];
    for (let i = 13; i >= 0; i--) {
      const key = dayKey(todayMid - i * DAY);
      bars.push({
        label: key.slice(5),
        value: num(map.get(key)?.pnl ?? '0'),
      });
    }

    // Last 30 days heatmap cells.
    const cells: HeatCell[] = [];
    for (let i = 29; i >= 0; i--) {
      const key = dayKey(todayMid - i * DAY);
      const rec = map.get(key);
      cells.push({ date: key, amount: num(rec?.pnl ?? '0'), count: rec?.trades ?? 0 });
    }

    const seg = (
      rows: { label: string; value: number }[],
    ): Segment[] =>
      rows
        .filter((r) => r.value > 0)
        .sort((a, b) => b.value - a.value)
        .map((r, i) => ({ ...r, color: BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length] }));

    const bySymbolSeg = seg(bySymbol.map((r) => ({ label: r.symbol, value: Math.abs(num(r.pnl)) })));
    const byBotSeg = seg(byBot.map((r) => ({ label: r.productName, value: Math.abs(num(r.totalPnl)) })));

    const wins = Math.round(kpis.winRate * kpis.totalTrades);
    const losses = Math.max(0, kpis.totalTrades - wins);
    const outcomes: Segment[] = [
      { label: 'Winning trades', value: wins, color: '#15733e' },
      { label: 'Losing trades', value: losses, color: '#be2626' },
    ];

    return {
      ccy,
      fmt,
      summary: {
        today: num(kpis.dailyPnl),
        week: sumSince(7),
        month: sumSince(30),
        all: num(kpis.totalPnl),
      },
      bars,
      cells,
      bySymbolSeg,
      byBotSeg,
      outcomes,
    };
  }, [d]);

  if (dash.loading || ov.loading) return <LoadingBlock label="Loading your dashboard…" />;
  if (dash.error) return <ErrorState message={dash.error} onRetry={dash.reload} />;
  if (!d || !view) return null;

  const preview = dash.preview || ov.preview;
  const perf = ov.data?.performance ?? [];

  return (
    <>
      {preview && <PreviewBanner />}
      <PortalHeader
        title="Welcome back"
        subtitle="Your dashboard"
        actions={
          <Link
            to="/app/accounts"
            className="inline-flex items-center gap-2 rounded-lg bg-dash-700 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-dash-700/20 transition-colors hover:bg-dash-800"
          >
            Connect an account <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      {/* Summary + P/L statistics */}
      <div className="grid gap-5 lg:grid-cols-3">
        <SummaryCard
          title="Summary"
          subtitle="Your performance summary"
          action={<FilterButton />}
          items={[
            { label: 'Profit / loss today', value: view.fmt(view.summary.today), tone: pnlColor(view.summary.today) },
            { label: 'This week', value: view.fmt(view.summary.week), tone: pnlColor(view.summary.week) },
            { label: 'This month', value: view.fmt(view.summary.month), tone: pnlColor(view.summary.month) },
            { label: 'All time', value: view.fmt(view.summary.all), tone: pnlColor(view.summary.all), highlight: true },
          ]}
        />
        <BarChartCard
          className="lg:col-span-2"
          title="Statistics"
          subtitle={`Last 14 days profit / loss`}
          action={<FilterButton />}
          data={view.bars}
          format={(n) => amount(n.toFixed(2), view.ccy)}
          signed
        />
      </div>

      {/* Breakdowns */}
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <BreakdownCard
          title="Statistics"
          subtitle="Profit / loss by symbol"
          action={<FilterButton />}
          segments={view.bySymbolSeg}
        />
        <BreakdownCard
          title="Statistics"
          subtitle="Profit / loss by bot"
          action={<FilterButton />}
          segments={view.byBotSeg}
        />
        <BreakdownCard
          title="Statistics"
          subtitle="Trade outcomes"
          action={<FilterButton />}
          segments={view.outcomes}
        />
      </div>

      {/* Heatmap */}
      <div className="mt-5">
        <HeatmapCard
          title="Statistics"
          subtitle="Last 30 days activity heat map"
          cells={view.cells}
          format={(n) => amount(n.toFixed(2), view.ccy)}
        />
      </div>

      {/* Per-bot statements */}
      <h2 className="mb-4 mt-10 text-base font-semibold text-gray-900">Your Expert Advisors</h2>

      {perf.length === 0 ? (
        <EmptyState
          icon={<Bot className="h-6 w-6" />}
          title="No Expert Advisor running yet"
          description="Once you have a licence code, connect a MetaTrader account and your bot starts trading."
          action={
            <Link
              to="/app/accounts"
              className="inline-flex items-center gap-2 rounded-lg bg-dash-700 px-4 py-2 text-sm font-semibold text-white hover:bg-dash-800"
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
                    <span className="grid h-8 w-8 shrink-0 place-content-center rounded-lg bg-dash-50 text-dash-700">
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
                ].map((st) => (
                  <div key={st.label}>
                    <dt className="text-xs text-gray-500">{st.label}</dt>
                    <dd className={cn('mt-0.5 text-sm font-semibold text-gray-900', st.tone)}>{st.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
                <span className="text-xs text-gray-500">
                  {p.openPositions} open · {p.trades} trades
                </span>
                <Link
                  to={`/app/bots/${p.licenseId}`}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-dash-700 hover:text-dash-800"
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
