import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Bot, Wallet } from 'lucide-react';
import { PortalHeader, PreviewBanner } from '@/components/layout/PortalLayout';
import { Card, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/misc';
import {
  BREAKDOWN_COLORS,
  BreakdownCard,
  DonutCard,
  HeatmapCard,
  KpiStat,
  TrendChartCard,
  type HeatCell,
  type Segment,
  type TrendPoint,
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
const deltaPct = (now: number, prev: number): number | undefined =>
  prev === 0 ? undefined : ((now - prev) / Math.abs(prev)) * 100;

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
    const fmtShort = (n: number) => amount(n.toFixed(0), ccy);

    const series = [...dailySeries].sort((a, b) => (a.date < b.date ? -1 : 1));
    const map = new Map(series.map((x) => [x.date, x]));

    const today = new Date();
    const todayMid = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());

    // Window sum over [fromDaysAgo, toDaysAgo) counting back from today.
    const windowSum = (fromDaysAgo: number, toDaysAgo: number) => {
      const from = dayKey(todayMid - (fromDaysAgo - 1) * DAY);
      const to = dayKey(todayMid - toDaysAgo * DAY);
      return series.filter((x) => x.date >= from && x.date <= to).reduce((t, x) => t + num(x.pnl), 0);
    };
    const sumSince = (days: number) => windowSum(days, 0);

    // Cumulative P/L curve — the equity line for the hero chart.
    let run = 0;
    const cum: TrendPoint[] = series.map((x) => {
      run += num(x.pnl);
      return { date: x.date, value: run };
    });
    const cumSpark = cum.slice(-14).map((p) => p.value);
    const dailySpark = series.slice(-14).map((x) => num(x.pnl));

    // Last-30-days heatmap cells.
    const cells: HeatCell[] = [];
    for (let i = 29; i >= 0; i--) {
      const key = dayKey(todayMid - i * DAY);
      const rec = map.get(key);
      cells.push({ date: key, amount: num(rec?.pnl ?? '0'), count: rec?.trades ?? 0 });
    }

    const seg = (rows: { label: string; value: number }[]): Segment[] =>
      rows
        .filter((r) => r.value > 0)
        .sort((a, b) => b.value - a.value)
        .map((r, i) => ({ ...r, color: BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length] }));

    const bySymbolSeg = seg(bySymbol.map((r) => ({ label: r.symbol, value: Math.abs(num(r.pnl)) })));
    const byBotSeg = seg(byBot.map((r) => ({ label: r.productName, value: Math.abs(num(r.totalPnl)) })));

    const wins = Math.round(kpis.winRate * kpis.totalTrades);
    const losses = Math.max(0, kpis.totalTrades - wins);
    const outcomes: Segment[] = [
      { label: 'Winning trades', value: wins, color: 'rgb(21 146 79)' },
      { label: 'Losing trades', value: losses, color: 'rgb(203 68 68)' },
    ];

    const week = sumSince(7);
    const month = sumSince(30);

    return {
      ccy,
      fmt,
      fmtShort,
      summary: { today: num(kpis.dailyPnl), week, month, all: num(kpis.totalPnl) },
      weekDelta: deltaPct(week, windowSum(14, 7)),
      monthDelta: deltaPct(month, windowSum(60, 30)),
      winRate: kpis.winRate,
      totalTrades: kpis.totalTrades,
      cum,
      cumSpark,
      dailySpark,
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
        subtitle="Your live trading performance"
        actions={
          <Link
            to="/app/accounts"
            className="focus-ring inline-flex items-center gap-2 rounded-lg bg-action px-4 py-2 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
          >
            Connect an account <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      {/* KPI hero row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiStat
          label="Profit / loss today"
          value={view.fmt(view.summary.today)}
          deltaLabel="Today"
          spark={view.dailySpark}
        />
        <KpiStat
          label="This week"
          value={view.fmt(view.summary.week)}
          delta={view.weekDelta}
          deltaLabel="vs previous week"
          spark={view.dailySpark}
        />
        <KpiStat
          label="This month"
          value={view.fmt(view.summary.month)}
          delta={view.monthDelta}
          deltaLabel="vs previous month"
          spark={view.dailySpark}
        />
        <KpiStat
          label="All-time P / L"
          value={view.fmt(view.summary.all)}
          deltaLabel={`${pct(view.winRate)} win rate · ${view.totalTrades} trades`}
          spark={view.cumSpark}
          gold
        />
      </div>

      {/* Hero equity curve */}
      <div className="mt-5">
        <TrendChartCard
          title="Cumulative profit / loss"
          subtitle="Your running P/L across all connected accounts"
          data={view.cum}
          format={view.fmtShort}
          defaultRange="3M"
        />
      </div>

      {/* Breakdowns */}
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <DonutCard
          title="By symbol"
          subtitle="Profit / loss share by instrument"
          segments={view.bySymbolSeg}
          centerValue={view.bySymbolSeg.length}
          centerLabel="symbols"
        />
        <DonutCard
          title="By bot"
          subtitle="Profit / loss share by Expert Advisor"
          segments={view.byBotSeg}
          centerValue={view.byBotSeg.length}
          centerLabel="bots"
        />
        <BreakdownCard
          title="Trade outcomes"
          subtitle="Winning vs losing trades"
          segments={view.outcomes}
        />
      </div>

      {/* Heatmap */}
      <div className="mt-5">
        <HeatmapCard
          title="Activity"
          subtitle="Last 30 days — daily profit / loss"
          cells={view.cells}
          format={(n) => amount(n.toFixed(2), view.ccy)}
        />
      </div>

      {/* Per-bot statements */}
      <h2 className="mb-4 mt-10 text-base font-semibold text-fg">Your Expert Advisors</h2>

      {perf.length === 0 ? (
        <EmptyState
          icon={<Bot className="h-6 w-6" />}
          title="No Expert Advisor running yet"
          description="Once you have a licence code, connect a MetaTrader account and your bot starts trading."
          action={
            <Link
              to="/app/accounts"
              className="focus-ring inline-flex items-center gap-2 rounded-lg bg-action px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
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
                    <span className="grid h-8 w-8 shrink-0 place-content-center rounded-lg bg-action/12 text-action">
                      <Bot className="h-4 w-4" />
                    </span>
                    <h3 className="truncate font-semibold text-fg">{p.productName}</h3>
                    <span
                      className={cn(
                        'ml-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
                        p.online ? 'bg-good/10 text-good' : 'bg-faint/10 text-faint',
                      )}
                    >
                      <Activity className="h-3 w-3" /> {p.online ? 'Online' : 'Offline'}
                    </span>
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-soft">
                    <Wallet className="h-3.5 w-3.5" />
                    {p.accountLabel}
                  </p>
                </div>
                <span
                  className={cn(
                    'shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums',
                    p.dailyRoiPct >= 0 ? 'bg-good/10 text-good' : 'bg-bad/10 text-bad',
                  )}
                >
                  {roi(p.dailyRoiPct)} today
                </span>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line/70 pt-4 sm:grid-cols-4">
                {[
                  { label: 'Equity', value: amount(p.equity, p.currency) },
                  { label: 'P/L today', value: amount(p.dailyPnl, p.currency, { sign: true }), tone: pnlColor(p.dailyPnl) },
                  { label: 'Total P/L', value: amount(p.totalPnl, p.currency, { sign: true }), tone: pnlColor(p.totalPnl) },
                  { label: 'Win rate', value: pct(p.winRate) },
                ].map((st) => (
                  <div key={st.label}>
                    <dt className="text-xs text-soft">{st.label}</dt>
                    <dd className={cn('mt-0.5 text-sm font-semibold tabular-nums text-fg', st.tone)}>{st.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-4">
                <span className="text-xs text-soft">
                  {p.openPositions} open · {p.trades} trades
                </span>
                <Link
                  to={`/app/bots/${p.licenseId}`}
                  className="focus-ring inline-flex items-center gap-1 text-sm font-semibold text-action hover:opacity-80"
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
