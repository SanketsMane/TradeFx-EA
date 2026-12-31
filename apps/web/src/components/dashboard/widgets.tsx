import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ shell */

/** The rounded panel every dashboard widget sits in. Token-based: adapts to dark. */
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
        'flex flex-col rounded-2xl border border-line/70 bg-panel p-5 shadow-card',
        className,
      )}
    >
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-fg">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-soft">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

/** Light "Filter" chip. Decorative unless given onClick. */
export function FilterButton({ onClick }: { onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-panel px-3 py-1.5 text-xs font-medium text-soft transition-colors hover:bg-raise hover:text-fg"
    >
      <SlidersHorizontal className="h-3.5 w-3.5" /> Filter
    </button>
  );
}

/** A compact segmented control (range pills, mode toggles). */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  className,
}: {
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn('inline-flex rounded-lg border border-line bg-sunk p-0.5 text-xs font-medium', className)}>
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(o)}
          className={cn(
            'focus-ring rounded-md px-2.5 py-1 uppercase tracking-wide transition-colors',
            value === o ? 'bg-panel text-fg shadow-tile' : 'text-soft hover:text-fg',
          )}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------- KPI stat */

function Sparkline({ data, up }: { data: number[]; up: boolean }) {
  const w = 76;
  const h = 26;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / span) * h}`)
    .join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible" aria-hidden="true">
      <polyline
        points={pts}
        fill="none"
        stroke={up ? 'rgb(var(--good))' : 'rgb(var(--bad))'}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * A hero KPI: quiet label, a big tabular figure, a signed delta chip and a
 * sparkline. Lifts on hover. `gold` renders the figure in the brand gold —
 * reserved for the one number that matters most (equity / total P/L).
 */
export function KpiStat({
  label,
  value,
  delta,
  deltaLabel,
  spark,
  gold,
  className,
}: {
  label: string;
  value: ReactNode;
  delta?: number;
  deltaLabel?: ReactNode;
  spark?: number[];
  gold?: boolean;
  className?: string;
}) {
  const up = (delta ?? 0) >= 0;
  return (
    <div
      className={cn(
        'group rounded-2xl border border-line/70 bg-panel p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-soft">{label}</span>
        {typeof delta === 'number' && Number.isFinite(delta) && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums',
              up ? 'bg-good/10 text-good' : 'bg-bad/10 text-bad',
            )}
          >
            {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {Math.abs(delta).toFixed(2)}%
          </span>
        )}
      </div>
      <div
        className={cn(
          'mt-2.5 text-[27px] font-semibold leading-none tracking-tight tabular-nums',
          gold ? 'text-price' : 'text-fg',
        )}
      >
        {value}
      </div>
      <div className="mt-3 flex items-end justify-between gap-2">
        <span className="text-xs text-faint">{deltaLabel}</span>
        {spark && spark.length > 1 && <Sparkline data={spark} up={up} />}
      </div>
    </div>
  );
}

/* --------------------------------------------------------- summary (rows) */

export interface SummaryItem {
  label: string;
  value: ReactNode;
  tone?: string;
  highlight?: boolean;
}

/** Stacked metric rows with separators. */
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
      <div className="divide-y divide-line/70 overflow-hidden rounded-xl bg-sunk/60">
        {items.map((it) => (
          <div key={it.label} className={cn('px-4 py-3.5', it.highlight && 'bg-action/10')}>
            <div className={cn('text-xl font-semibold tabular-nums text-fg', it.tone)}>{it.value}</div>
            <div className="mt-0.5 text-xs text-soft">{it.label}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* -------------------------------------------------- interactive trend chart */

export interface TrendPoint {
  date: string; // YYYY-MM-DD
  value: number;
}

export type TrendRange = '1W' | '1M' | '3M' | '6M' | 'YTD' | '1Y' | 'ALL';
const DEFAULT_RANGES: readonly TrendRange[] = ['1W', '1M', '3M', '6M', 'YTD', '1Y', 'ALL'];
const DAY_MS = 86_400_000;

function filterRange(data: TrendPoint[], range: TrendRange): TrendPoint[] {
  if (range === 'ALL' || data.length === 0) return data;
  const last = new Date(data[data.length - 1].date + 'T00:00:00Z').getTime();
  let cutMs: number;
  if (range === 'YTD') {
    const d = new Date(last);
    cutMs = Date.UTC(d.getUTCFullYear(), 0, 1);
  } else {
    const days = { '1W': 7, '1M': 30, '3M': 91, '6M': 182, '1Y': 365 }[range];
    cutMs = last - (days - 1) * DAY_MS;
  }
  const cut = new Date(cutMs).toISOString().slice(0, 10);
  return data.filter((p) => p.date >= cut);
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(640);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const cw = entries[0]?.contentRect.width;
      if (cw) setW(cw);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/**
 * The portal's centrepiece: an animated area/line chart with range pills, a
 * y-axis, and a live hover crosshair + tooltip. SVG at real pixel width (via a
 * ResizeObserver) so strokes stay crisp at any size — no chart library.
 */
export function TrendChartCard({
  title,
  subtitle,
  data,
  format = (n) => String(n),
  action,
  height = 260,
  defaultRange = '3M',
  ranges = DEFAULT_RANGES,
  className,
}: {
  title: string;
  subtitle?: string;
  data: TrendPoint[];
  format?: (n: number) => string;
  action?: ReactNode;
  height?: number;
  defaultRange?: TrendRange;
  ranges?: readonly TrendRange[];
  className?: string;
}) {
  const [range, setRange] = useState<TrendRange>(defaultRange);
  const [hover, setHover] = useState<number | null>(null);
  const [plotRef, width] = useWidth<HTMLDivElement>();

  const series = useMemo(() => filterRange(data, range), [data, range]);

  const geo = useMemo(() => {
    const n = series.length;
    const pad = 10; // vertical breathing room inside the plot, px
    const vals = series.map((p) => p.value);
    const rawMax = vals.length ? Math.max(...vals) : 1;
    const rawMin = vals.length ? Math.min(...vals) : 0;
    const spread = rawMax - rawMin || Math.abs(rawMax) || 1;
    const hi = rawMax + spread * 0.08;
    const lo = rawMin - spread * 0.08;
    const span = hi - lo || 1;
    const x = (i: number) => (n <= 1 ? width / 2 : (i / (n - 1)) * width);
    const y = (v: number) => pad + (1 - (v - lo) / span) * (height - pad * 2);
    const ticks = Array.from({ length: 5 }, (_, i) => hi - (span / 4) * i);
    const pts = series.map((p, i) => ({ x: x(i), y: y(p.value) }));
    const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const area = pts.length
      ? `${line} L${pts[pts.length - 1].x.toFixed(1)},${height} L${pts[0].x.toFixed(1)},${height} Z`
      : '';
    return { pts, line, area, ticks, y };
  }, [series, width, height]);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const n = series.length;
    if (n === 0) return;
    const rel = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHover(Math.round(rel * (n - 1)));
  };

  const hoverPt = hover != null ? geo.pts[hover] : null;
  const hoverRec = hover != null ? series[hover] : null;
  const hasData = series.some((p) => p.value !== 0) || series.length > 1;
  const gid = useMemo(() => `tfxg-${Math.random().toString(36).slice(2, 8)}`, []);

  return (
    <Panel
      title={title}
      subtitle={subtitle}
      action={action ?? <Segmented value={range} options={ranges} onChange={setRange} />}
      className={className}
    >
      <div className="flex gap-3">
        {/* Y axis */}
        <div
          className="flex w-14 shrink-0 flex-col justify-between py-[6px] text-right text-[10px] tabular-nums text-faint"
          style={{ height }}
        >
          {geo.ticks.map((t, i) => (
            <span key={i}>{format(t)}</span>
          ))}
        </div>
        {/* Plot */}
        <div
          ref={plotRef}
          className="relative flex-1"
          style={{ height }}
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
        >
          {/* gridlines */}
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between py-[6px]">
            {geo.ticks.map((_, i) => (
              <div key={i} className="border-t border-dashed border-line/70" />
            ))}
          </div>

          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className="absolute inset-0 overflow-visible"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgb(var(--price))" stopOpacity="0.22" />
                <stop offset="100%" stopColor="rgb(var(--price))" stopOpacity="0" />
              </linearGradient>
            </defs>
            {geo.area && <path d={geo.area} fill={`url(#${gid})`} className="tfx-rise" />}
            {geo.line && (
              <path
                key={range}
                d={geo.line}
                fill="none"
                stroke="rgb(var(--price))"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                pathLength={1}
                style={{ strokeDasharray: 1, animation: 'tfx-draw 0.7s ease-out forwards' }}
              />
            )}
            {hoverPt && (
              <>
                <line
                  x1={hoverPt.x}
                  y1={0}
                  x2={hoverPt.x}
                  y2={height}
                  stroke="rgb(var(--faint))"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                <circle cx={hoverPt.x} cy={hoverPt.y} r={4} fill="rgb(var(--price))" stroke="rgb(var(--panel))" strokeWidth={2} />
              </>
            )}
          </svg>

          {/* Tooltip */}
          {hoverPt && hoverRec && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-lg border border-line bg-panel px-2.5 py-1.5 text-xs shadow-card-hover"
              style={{ left: Math.max(60, Math.min(width - 60, hoverPt.x)), top: 4 }}
            >
              <div className="font-semibold tabular-nums text-fg">{format(hoverRec.value)}</div>
              <div className="mt-0.5 text-[10px] text-faint">{hoverRec.date}</div>
            </div>
          )}

          {!hasData && (
            <div className="absolute inset-0 grid place-content-center text-xs text-faint">
              No data in this period yet.
            </div>
          )}
        </div>
      </div>
      {/* X axis */}
      <div className="mt-2 flex gap-3">
        <div className="w-14 shrink-0" />
        <div className="flex flex-1 justify-between text-[10px] text-faint">
          {series.length > 0 && (
            <>
              <span>{series[0].date.slice(5)}</span>
              {series.length > 2 && <span>{series[Math.floor(series.length / 2)].date.slice(5)}</span>}
              <span>{series[series.length - 1].date.slice(5)}</span>
            </>
          )}
        </div>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------ bar chart */

export interface BarPoint {
  label: string;
  value: number;
}

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

/** Vertical bar chart with a zero baseline (green up / red down when signed). */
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
  const zeroBottom = ((0 - min) / domain) * 100;
  const hasData = data.some((d) => d.value !== 0);

  return (
    <Panel title={title} subtitle={subtitle} action={action} className={className}>
      <div className="flex gap-3" style={{ height }}>
        <div className="flex w-14 shrink-0 flex-col justify-between text-right text-[10px] tabular-nums text-faint">
          {ticks.map((t, i) => (
            <span key={i}>{format(t)}</span>
          ))}
        </div>
        <div className="relative flex-1">
          <div className="absolute inset-0 flex flex-col justify-between">
            {ticks.map((_, i) => (
              <div key={i} className="border-t border-dashed border-line/70" />
            ))}
          </div>
          <div className="absolute inset-0 flex justify-between gap-[3px]">
            {data.map((d, i) => {
              const barPct = (Math.abs(d.value) / domain) * 100;
              const up = d.value >= 0;
              const color = signed ? (up ? 'bg-good' : 'bg-bad') : 'bg-action';
              return (
                <div key={i} className="group relative flex-1">
                  <div
                    className={cn(
                      'absolute left-0 right-0 transition-[height,opacity] group-hover:opacity-80',
                      color,
                      up ? 'rounded-t-[3px]' : 'rounded-b-[3px]',
                    )}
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
      <div className="mt-2 flex gap-3">
        <div className="w-14 shrink-0" />
        <div className="flex flex-1 justify-between gap-[3px] text-[10px] text-faint">
          {data.map((d, i) => (
            <span key={i} className="flex-1 text-center">
              {data.length > 16 && i % 2 === 1 ? '' : d.label}
            </span>
          ))}
        </div>
      </div>
      {!hasData && <p className="mt-3 text-center text-xs text-faint">No data in this period yet.</p>}
    </Panel>
  );
}

/* -------------------------------------------------------------- breakdown */

export interface Segment {
  label: string;
  value: number;
  color: string;
}

/** Categorical palette — gold/orange-led brand hues, then distinct others. */
export const BREAKDOWN_COLORS = [
  '#C8972B', // gold
  '#E35728', // brand orange
  '#2F8F83', // teal
  '#5B6CF0', // indigo
  '#15924F', // green
  '#C0558B', // magenta
  '#64748B', // slate
];

/** Horizontal stacked percentage bar + legend. */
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
      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-raise">
        {total > 0 &&
          segments
            .filter((s) => s.value > 0)
            .map((s) => (
              <div
                key={s.label}
                className="transition-[width] duration-500"
                style={{ width: `${pct(s.value)}%`, backgroundColor: s.color }}
                title={`${s.label}: ${pct(s.value).toFixed(0)}%`}
              />
            ))}
      </div>
      <div className="mt-5 space-y-2.5">
        {segments.map((s) => (
          <div key={s.label} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-soft">
              <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
            <span className="font-medium tabular-nums text-faint">{pct(s.value).toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/** Donut chart + legend. A center label shows the headline. */
export function DonutCard({
  title,
  subtitle,
  segments,
  centerLabel,
  centerValue,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  segments: Segment[];
  centerLabel?: string;
  centerValue?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const total = segments.reduce((t, s) => t + Math.max(0, s.value), 0);
  const r = 54;
  const C = 2 * Math.PI * r;
  let acc = 0;

  return (
    <Panel title={title} subtitle={subtitle} action={action} className={className}>
      <div className="flex items-center gap-5">
        <div className="relative shrink-0">
          <svg width={136} height={136} viewBox="0 0 136 136" className="-rotate-90">
            <circle cx="68" cy="68" r={r} fill="none" stroke="rgb(var(--raise))" strokeWidth="14" />
            {total > 0 &&
              segments
                .filter((s) => s.value > 0)
                .map((s) => {
                  const len = (Math.max(0, s.value) / total) * C;
                  const el = (
                    <circle
                      key={s.label}
                      cx="68"
                      cy="68"
                      r={r}
                      fill="none"
                      stroke={s.color}
                      strokeWidth="14"
                      strokeDasharray={`${len} ${C - len}`}
                      strokeDashoffset={-acc}
                    />
                  );
                  acc += len;
                  return el;
                })}
          </svg>
          {(centerValue || centerLabel) && (
            <div className="absolute inset-0 grid place-content-center text-center">
              <div className="text-base font-semibold tabular-nums text-fg">{centerValue}</div>
              {centerLabel && <div className="text-[10px] text-faint">{centerLabel}</div>}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2.5">
          {segments.length === 0 && <p className="text-xs text-faint">No data yet.</p>}
          {segments.map((s) => (
            <div key={s.label} className="flex items-center justify-between gap-2 text-sm">
              <span className="flex min-w-0 items-center gap-2 text-soft">
                <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: s.color }} />
                <span className="truncate">{s.label}</span>
              </span>
              <span className="font-medium tabular-nums text-faint">
                {total > 0 ? ((Math.max(0, s.value) / total) * 100).toFixed(0) : 0}%
              </span>
            </div>
          ))}
        </div>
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

/** Calendar heatmap (weekday rows × week columns) with an Amount/Count toggle. */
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
    const dow = (start.getUTCDay() + 6) % 7;
    start.setUTCDate(start.getUTCDate() - dow);
    const last = new Date(cells[cells.length - 1].date + 'T00:00:00Z');
    const grid: { date: string; value: number; has: boolean; col: number; row: number }[] = [];
    let cols = 0;
    let maxAbs = 1;
    for (let t = start.getTime(); t <= last.getTime(); t += DAY_MS) {
      const key = new Date(t).toISOString().slice(0, 10);
      const diff = Math.round((t - start.getTime()) / DAY_MS);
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
    if (!has || value === 0) return 'rgb(var(--raise))';
    const a = 0.25 + (Math.abs(value) / maxAbs) * 0.75;
    // Orange for positive / activity, red for negative amounts.
    return value < 0 ? `rgb(var(--bad) / ${a.toFixed(2)})` : `rgb(var(--action) / ${a.toFixed(2)})`;
  };

  const ROWS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <Panel
      title={title}
      subtitle={subtitle}
      action={<Segmented value={mode} options={['amount', 'count'] as const} onChange={setMode} />}
      className={className}
    >
      {!geo ? (
        <p className="py-8 text-center text-xs text-faint">No data in the last 30 days yet.</p>
      ) : (
        <div className="flex gap-2 overflow-x-auto">
          <div className="flex shrink-0 flex-col justify-between py-[1px] text-[10px] text-faint">
            {ROWS.map((r) => (
              <span key={r} className="leading-[14px]">
                {r}
              </span>
            ))}
          </div>
          <div
            className="grid flex-1 gap-1"
            style={{
              gridTemplateColumns: `repeat(${geo.cols}, minmax(0, 1fr))`,
              gridTemplateRows: 'repeat(7, 14px)',
              gridAutoFlow: 'column',
            }}
          >
            {geo.grid.map((c) => (
              <div
                key={c.date}
                className="rounded-[3px] transition-transform hover:scale-110"
                style={{
                  backgroundColor: color(c.value, c.has, geo.maxAbs),
                  gridRow: c.row + 1,
                  gridColumn: c.col + 1,
                }}
                title={`${c.date}: ${c.has ? format(c.value) : 'no data'}`}
              />
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}
