import { useMemo, useState, type ReactNode } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ shell */

/** The white rounded panel every dashboard widget sits in (reference style). */
export function Panel({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-card',
        className,
      )}
    >
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-gray-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

/** Light "Filter" chip, matching the reference. Decorative unless given onClick. */
export function FilterButton({ onClick }: { onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-500 transition-colors hover:bg-gray-50"
    >
      <SlidersHorizontal className="h-3.5 w-3.5" /> Filter
    </button>
  );
}

/* --------------------------------------------------------------- summary */

export interface SummaryItem {
  label: string;
  value: ReactNode;
  tone?: string;
  highlight?: boolean;
}

/** Stacked metric rows with separators — the reference "Summary" card. */
export function SummaryCard({
  title,
  subtitle,
  items,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  items: SummaryItem[];
  action?: ReactNode;
  className?: string;
}) {
  return (
    <Panel title={title} subtitle={subtitle} action={action} className={className}>
      <div className="divide-y divide-gray-100 overflow-hidden rounded-xl bg-gray-50/60">
        {items.map((it) => (
          <div
            key={it.label}
            className={cn('px-4 py-3.5', it.highlight && 'bg-dash-50')}
          >
            <div className={cn('text-xl font-semibold tabular-nums text-gray-900', it.tone)}>
              {it.value}
            </div>
            <div className="mt-0.5 text-xs text-gray-500">{it.label}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------ bar chart */

export interface BarPoint {
  label: string;
  value: number;
}

/** "Nice" axis ceiling so gridline labels are round numbers. */
function niceMax(v: number): number {
  if (v <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

/**
 * Vertical bar chart with dotted gridlines, a left value axis and a date axis —
 * the reference "Statistics" chart. CSS/flex based, so it stays responsive and
 * the bars keep even widths at any container size.
 */
export function BarChartCard({
  title,
  subtitle,
  data,
  format = (n) => String(n),
  action,
  height = 240,
  signed = false,
  className,
}: {
  title: string;
  subtitle?: string;
  data: BarPoint[];
  format?: (n: number) => string;
  action?: ReactNode;
  height?: number;
  /** Allow negative values with a zero baseline (green up / red down). */
  signed?: boolean;
  className?: string;
}) {
  const { min, max, ticks } = useMemo(() => {
    const vals = data.map((d) => d.value);
    const hiRaw = Math.max(0, ...vals);
    const loRaw = signed ? Math.min(0, ...vals) : 0;
    const hi = niceMax(hiRaw);
    const lo = signed ? -niceMax(Math.abs(loRaw)) : 0;
    const n = 4;
    const t = Array.from({ length: n + 1 }, (_, i) => hi - ((hi - lo) / n) * i);
    return { min: lo, max: hi, ticks: t };
  }, [data, signed]);

  const domain = max - min || 1;
  const zeroBottom = ((0 - min) / domain) * 100; // % of plot height
  const hasData = data.some((d) => d.value !== 0);

  return (
    <Panel title={title} subtitle={subtitle} action={action} className={className}>
      <div className="flex gap-3" style={{ height }}>
        {/* Y axis */}
        <div className="flex w-14 shrink-0 flex-col justify-between text-right text-[10px] tabular-nums text-gray-400">
          {ticks.map((t, i) => (
            <span key={i}>{format(t)}</span>
          ))}
        </div>
        {/* Plot */}
        <div className="relative flex-1">
          {/* gridlines */}
          <div className="absolute inset-0 flex flex-col justify-between">
            {ticks.map((_, i) => (
              <div key={i} className="border-t border-dashed border-gray-100" />
            ))}
          </div>
          {/* bars */}
          <div className="absolute inset-0 flex justify-between gap-[3px]">
            {data.map((d, i) => {
              const barPct = (Math.abs(d.value) / domain) * 100;
              const up = d.value >= 0;
              const color = signed ? (up ? 'bg-good' : 'bg-bad') : 'bg-dash-700';
              return (
                <div key={i} className="relative flex-1">
                  <div
                    className={cn('absolute left-0 right-0 transition-[height]', color, up ? 'rounded-t-[3px]' : 'rounded-b-[3px]')}
                    style={{
                      height: `${barPct}%`,
                      bottom: up ? `${zeroBottom}%` : `${zeroBottom - barPct}%`,
                      minHeight: d.value !== 0 ? 2 : 0,
                    }}
                    title={`${d.label}: ${format(d.value)}`}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {/* X axis */}
      <div className="mt-2 flex gap-3">
        <div className="w-14 shrink-0" />
        <div className="flex flex-1 justify-between gap-[3px] text-[10px] text-gray-400">
          {data.map((d, i) => (
            <span key={i} className="flex-1 text-center">
              {data.length > 16 && i % 2 === 1 ? '' : d.label}
            </span>
          ))}
        </div>
      </div>
      {!hasData && (
        <p className="mt-3 text-center text-xs text-gray-400">No data in this period yet.</p>
      )}
    </Panel>
  );
}

/* -------------------------------------------------------------- breakdown */

export interface Segment {
  label: string;
  value: number;
  color: string;
}

/** Categorical palette for breakdown cards — blue-led, then distinct hues. */
export const BREAKDOWN_COLORS = [
  '#2938C9',
  '#3478F6',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
  '#64748b',
];

/** Horizontal stacked percentage bar + legend — the reference "Revenue by …". */
export function BreakdownCard({
  title,
  subtitle,
  segments,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  segments: Segment[];
  action?: ReactNode;
  className?: string;
}) {
  const total = segments.reduce((t, s) => t + Math.max(0, s.value), 0);
  const pct = (v: number) => (total > 0 ? (Math.max(0, v) / total) * 100 : 0);

  return (
    <Panel title={title} subtitle={subtitle} action={action} className={className}>
      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-gray-100">
        {total > 0 &&
          segments
            .filter((s) => s.value > 0)
            .map((s) => (
              <div
                key={s.label}
                style={{ width: `${pct(s.value)}%`, backgroundColor: s.color }}
                title={`${s.label}: ${pct(s.value).toFixed(0)}%`}
              />
            ))}
      </div>
      <div className="mt-5 space-y-2.5">
        {segments.map((s) => (
          <div key={s.label} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-gray-600">
              <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
            <span className="tabular-nums font-medium text-gray-500">{pct(s.value).toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* ---------------------------------------------------------------- heatmap */

export interface HeatCell {
  date: string;
  amount: number;
  count: number;
}

/** Calendar heatmap (weekday rows × week columns) with an Amount/Count toggle —
 *  the reference "Heat Map" card, adapted to daily data. */
export function HeatmapCard({
  title,
  subtitle,
  cells,
  format = (n) => String(n),
  className,
}: {
  title: string;
  subtitle?: string;
  cells: HeatCell[];
  format?: (n: number) => string;
  className?: string;
}) {
  const [mode, setMode] = useState<'amount' | 'count'>('amount');

  const geo = useMemo(() => {
    if (cells.length === 0) return null;
    const byDate = new Map(cells.map((c) => [c.date, c]));
    const first = new Date(cells[0].date + 'T00:00:00Z');
    const start = new Date(first);
    const dow = (start.getUTCDay() + 6) % 7; // 0 = Monday
    start.setUTCDate(start.getUTCDate() - dow);
    const last = new Date(cells[cells.length - 1].date + 'T00:00:00Z');
    const grid: { date: string; value: number; has: boolean; col: number; row: number }[] = [];
    let cols = 0;
    let maxAbs = 1;
    for (let t = start.getTime(); t <= last.getTime(); t += 86_400_000) {
      const key = new Date(t).toISOString().slice(0, 10);
      const diff = Math.round((t - start.getTime()) / 86_400_000);
      const col = Math.floor(diff / 7);
      const row = diff % 7;
      cols = Math.max(cols, col + 1);
      const rec = byDate.get(key);
      const value = rec ? (mode === 'amount' ? rec.amount : rec.count) : 0;
      maxAbs = Math.max(maxAbs, Math.abs(value));
      grid.push({ date: key, value, has: !!rec, col, row });
    }
    return { grid, cols, maxAbs };
  }, [cells, mode]);

  const color = (value: number, has: boolean, maxAbs: number) => {
    if (!has || value === 0) return '#eef1f5';
    const a = 0.25 + (Math.abs(value) / maxAbs) * 0.75;
    // Blue for positive / activity, muted red for negative amounts.
    return value < 0 ? `rgba(220,38,38,${a.toFixed(2)})` : `rgba(41,56,201,${a.toFixed(2)})`;
  };

  const ROWS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <Panel
      title={title}
      subtitle={subtitle}
      action={
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-xs font-medium">
            {(['amount', 'count'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={cn(
                  'rounded-md px-2.5 py-1 capitalize transition-colors',
                  mode === m ? 'bg-white text-gray-900 shadow-tile' : 'text-gray-500',
                )}
              >
                {m}
              </button>
            ))}
          </div>
          <FilterButton />
        </div>
      }
      className={className}
    >
      {!geo ? (
        <p className="py-8 text-center text-xs text-gray-400">No data in the last 30 days yet.</p>
      ) : (
        <div className="flex gap-2 overflow-x-auto">
          <div className="flex shrink-0 flex-col justify-between py-[1px] text-[10px] text-gray-400">
            {ROWS.map((r) => (
              <span key={r} className="leading-[14px]">
                {r}
              </span>
            ))}
          </div>
          <div
            className="grid flex-1 gap-1"
            style={{ gridTemplateColumns: `repeat(${geo.cols}, minmax(0, 1fr))`, gridTemplateRows: 'repeat(7, 14px)', gridAutoFlow: 'column' }}
          >
            {geo.grid.map((c) => (
              <div
                key={c.date}
                className="rounded-[3px]"
                style={{ backgroundColor: color(c.value, c.has, geo.maxAbs), gridRow: c.row + 1, gridColumn: c.col + 1 }}
                title={`${c.date}: ${c.has ? format(c.value) : 'no data'}`}
              />
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}
