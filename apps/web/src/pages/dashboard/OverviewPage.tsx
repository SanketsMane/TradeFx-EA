import { useMemo } from 'react';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { ErrorState, LoadingBlock } from '@/components/ui/misc';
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
import { useAsync } from '@/hooks/useAsync';
import { adminOrdersApi, formatMoney, getUser, type AdminOrder } from '@/lib/api';

const DAY = 86_400_000;
const PAID = new Set(['PAID', 'FULFILLED']);

function startOfToday() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
}
function startOfWeek() {
  const n = new Date();
  const d = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  const dow = (d.getDay() + 6) % 7; // Monday = 0
  return d.getTime() - dow * DAY;
}
function startOfMonth() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), 1).getTime();
}
const orderTime = (o: AdminOrder) => new Date(o.paidAt ?? o.createdAt).getTime();
const localDay = (ms: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

export default function OverviewPage() {
  const { data, loading, error, reload } = useAsync(() => adminOrdersApi.list(), []);
  const orders = useMemo(() => data ?? [], [data]);

  const view = useMemo(() => {
    const paid = orders.filter((o) => PAID.has(o.status));

    // Primary currency = the one with the most paid orders (revenue totals must
    // not be summed across currencies).
    const ccyCounts = new Map<string, number>();
    for (const o of paid) ccyCounts.set(o.currency, (ccyCounts.get(o.currency) ?? 0) + 1);
    const currency = [...ccyCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'USD';
    const inCcy = paid.filter((o) => o.currency === currency);
    const money = (n: number) => formatMoney(n.toFixed(2), currency);

    const sumSince = (since: number) =>
      inCcy.reduce((t, o) => (orderTime(o) >= since ? t + Number(o.total) : t), 0);
    const summary = {
      today: sumSince(startOfToday()),
      week: sumSince(startOfWeek()),
      month: sumSince(startOfMonth()),
      all: inCcy.reduce((t, o) => t + Number(o.total), 0),
    };

    // Last 14 days revenue, bucketed by day.
    const today = localDay(Date.now());
    const bars: BarPoint[] = [];
    for (let i = 13; i >= 0; i--) {
      const day = today - i * DAY;
      const value = inCcy.reduce((t, o) => (localDay(orderTime(o)) === day ? t + Number(o.total) : t), 0);
      bars.push({
        label: new Date(day).toLocaleDateString(undefined, { day: '2-digit', month: 'short' }),
        value,
      });
    }

    // Last 30 days heatmap cells (amount + count).
    const start30 = today - 29 * DAY;
    const heat = new Map<string, { amount: number; count: number }>();
    for (let i = 0; i < 30; i++) {
      const d = new Date(start30 + i * DAY);
      heat.set(d.toISOString().slice(0, 10), { amount: 0, count: 0 });
    }
    for (const o of inCcy) {
      const key = new Date(localDay(orderTime(o))).toISOString().slice(0, 10);
      const rec = heat.get(key);
      if (rec) {
        rec.amount += Number(o.total);
        rec.count += 1;
      }
    }
    const cells: HeatCell[] = [...heat.entries()].map(([date, v]) => ({ date, ...v }));

    // Breakdown: revenue by product, by currency, orders by status.
    const byField = (rows: AdminOrder[], key: (o: AdminOrder) => string, val: (o: AdminOrder) => number) => {
      const m = new Map<string, number>();
      for (const o of rows) m.set(key(o), (m.get(key(o)) ?? 0) + val(o));
      return [...m.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([label, value], i) => ({ label, value, color: BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length] }) as Segment);
    };

    const byType = byField(inCcy, (o) => o.productName, (o) => Number(o.total));
    const byCurrency = byField(paid, (o) => o.currency, (o) => Number(o.total));
    const byStatus = byField(
      orders,
      (o) => o.status.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()),
      () => 1,
    );

    return { currency, money, summary, bars, cells, byType, byCurrency, byStatus };
  }, [orders]);

  if (loading) return <LoadingBlock label="Loading your dashboard…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const name = (getUser()?.email ?? '').split('@')[0];

  return (
    <>
      <PageHeader
        title={name ? `Welcome back, ${name}` : 'Welcome back'}
        subtitle="Your dashboard"
      />

      {/* Summary + revenue statistics */}
      <div className="grid gap-5 lg:grid-cols-3">
        <SummaryCard
          title="Summary"
          subtitle="Your revenue summary"
          action={<FilterButton />}
          items={[
            { label: 'Today revenue', value: view.money(view.summary.today) },
            { label: 'This week revenue', value: view.money(view.summary.week) },
            { label: 'This month revenue', value: view.money(view.summary.month) },
            { label: 'All time revenue', value: view.money(view.summary.all), highlight: true },
          ]}
        />
        <BarChartCard
          className="lg:col-span-2"
          title="Statistics"
          subtitle="Last 14 days revenue statistics"
          action={<FilterButton />}
          data={view.bars}
          format={(n) => view.money(n)}
        />
      </div>

      {/* Breakdowns */}
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <BreakdownCard
          title="Statistics"
          subtitle="Revenue by product"
          action={<FilterButton />}
          segments={view.byType}
        />
        <BreakdownCard
          title="Statistics"
          subtitle="Revenue by currency"
          action={<FilterButton />}
          segments={view.byCurrency}
        />
        <BreakdownCard
          title="Statistics"
          subtitle="Orders by status"
          action={<FilterButton />}
          segments={view.byStatus}
        />
      </div>

      {/* Heatmap */}
      <div className="mt-5">
        <HeatmapCard
          title="Statistics"
          subtitle="Last 30 days revenue heat map"
          cells={view.cells}
          format={(n) => view.money(n)}
        />
      </div>
    </>
  );
}
