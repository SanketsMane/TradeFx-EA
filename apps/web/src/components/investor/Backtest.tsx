import { useState, type ReactNode } from 'react';
import {
  BACKTEST_DEPOSIT,
  backtestEquity,
  backtestMonths,
  backtestTotal,
  backtestYears,
} from '@/data/investorBacktest';
import { cn } from '@/lib/utils';
import CountUp from '@/components/motion/CountUp';

/*
 * The only place on the site allowed to print trading results. `data-backtest`
 * marks the region: scripts/prerender.mjs skips its performance-claim check
 * inside it, and fails the build if the region does not call itself a backtest.
 */

const usd = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US')}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthName = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;

type Range = 'all' | keyof typeof backtestYears;
const RANGES: { id: Range; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: '2024', label: '2024' },
  { id: '2025', label: '2025' },
  { id: '2026', label: '2026' },
];

/** Round gridlines around a range of balances. */
function scale(values: number[]) {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const step = [200, 250, 500, 1000, 2000].find((s) => (hi - lo) / s <= 4.5) ?? 2500;
  const from = Math.floor(lo / step) * step;
  const to = Math.ceil(hi / step) * step;
  return { from, to, ticks: Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step) };
}

/** Balance above, month by month below, on one shared time axis. */
export default function Backtest() {
  const [range, setRange] = useState<Range>('all');
  const [hover, setHover] = useState<number | null>(null);

  const all = range === 'all';
  const stats = all ? backtestTotal : backtestYears[range];
  const months = all ? backtestMonths : backtestMonths.filter((m) => m.m.startsWith(range));
  const n = months.length;

  // Balance points, starting from the balance the period opened with.
  const first = backtestEquity.findIndex(([d]) => d >= months[0].m);
  const opening = first > 0 ? backtestEquity[first - 1][1] : BACKTEST_DEPOSIT;
  const points = backtestEquity
    .filter(([d]) => d >= months[0].m && d.slice(0, 7) <= months[n - 1].m)
    .map(([d, v]) => {
      const i = months.findIndex((m) => m.m === d.slice(0, 7));
      return { x: ((i + Number(d.slice(8)) / 31) / n) * 100, v };
    });
  const curve = [{ x: 0, v: opening }, ...points];
  const axis = scale(curve.map((p) => p.v));
  const y = (v: number) => ((axis.to - v) / (axis.to - axis.from)) * 100;
  const line = curve.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${y(p.v).toFixed(2)}`).join('');

  const top = 1000;
  const bottom = -600;
  const bar = (v: number) => ((top - v) / (top - bottom)) * 100;
  const active = hover === null ? null : months[hover];

  const figures: { k: string; node: ReactNode }[] = [
    { k: 'Net result', node: usd(stats.net) },
    { k: 'Winning trades', node: <CountUp value={stats.winRate} decimals={1} suffix="%" /> },
    { k: 'Profit factor', node: <CountUp value={stats.profitFactor} decimals={2} /> },
    { k: 'Largest drawdown', node: <CountUp value={stats.maxDrawdownPct} decimals={1} suffix="%" /> },
    { k: 'Losing months', node: `${months.filter((m) => m.net < 0).length} of ${n}` },
    { k: 'Trades', node: <CountUp value={stats.trades} /> },
  ];

  return (
    <figure data-backtest="">
      <div className="overflow-hidden rounded-2xl border border-line bg-panel">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:px-8 sm:pt-7">
          <div>
            <h3 className="text-lg font-semibold">TradeFx Investor backtest</h3>
            <p className="text-sm text-soft">Simulated on XAUUSD, $5,000 start, fixed 0.01 lot</p>
          </div>
          <div role="group" aria-label="Period" className="flex rounded-xl bg-raise p-1">
            {RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={r.id === range}
                onClick={() => {
                  setRange(r.id);
                  setHover(null);
                }}
                className={cn(
                  'focus-ring min-h-10 rounded-lg px-4 text-sm font-medium transition-colors',
                  r.id === range ? 'bg-panel text-fg' : 'text-soft hover:text-fg',
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 px-5 pb-6 pt-2 sm:grid-cols-3 sm:px-8 lg:grid-cols-6">
          {figures.map(({ k, node }, i) => (
            <div key={k}>
              <dt className="text-sm text-soft">{k}</dt>
              <dd className={cn('figure mt-1 text-[1.625rem]', i === 0 && 'text-action-text')}>{node}</dd>
            </div>
          ))}
        </dl>

        <div className="border-t border-line p-5 sm:px-8 sm:py-7">
          <p className="h-6 text-sm text-soft">
            {active
              ? `${monthName(active.m)}: ${usd(active.net)} from ${active.trades} trades`
              : 'Account balance, and the result of each month below it'}
          </p>
          <div className="mt-4 flex gap-3">
            <div className="w-14 shrink-0 text-right text-[0.8125rem] tabular-nums text-faint">
              <div className="relative h-60 sm:h-80">
                {axis.ticks.map((v) => (
                  <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(v)}%` }}>
                    {usd(v)}
                  </span>
                ))}
              </div>
              <div className="relative mt-8 h-32">
                {[500, 0, -500].map((v) => (
                  <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: `${bar(v)}%` }}>
                    {usd(v)}
                  </span>
                ))}
              </div>
            </div>

            <div className="relative min-w-0 flex-1" onMouseLeave={() => setHover(null)}>
              <div className="relative h-60 sm:h-80">
                {axis.ticks.map((v) => (
                  <span key={v} aria-hidden="true" className="absolute inset-x-0 border-t border-line" style={{ top: `${y(v)}%` }} />
                ))}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label={`Simulated balance from ${usd(opening)} to ${usd(curve[curve.length - 1].v)}, with several losing stretches.`}
                  className="absolute inset-0 h-full w-full overflow-visible"
                >
                  <path d={`${line}L${curve[curve.length - 1].x} 100L0 100Z`} className="fill-action/10" />
                  <path
                    d={line}
                    fill="none"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    className="stroke-action-text"
                  />
                </svg>
              </div>

              <div className="relative mt-8 h-32">
                {[500, 0, -500].map((v) => (
                  <span
                    key={v}
                    aria-hidden="true"
                    className={cn('absolute inset-x-0 border-t', v === 0 ? 'border-faint' : 'border-line')}
                    style={{ top: `${bar(v)}%` }}
                  />
                ))}
                <div className="absolute inset-0 flex">
                  {months.map((m, i) => (
                    <span key={m.m} className="relative flex-1">
                      <span
                        className={cn(
                          'absolute left-1/2 w-[calc(100%-2px)] max-w-8 -translate-x-1/2',
                          m.net >= 0 ? 'rounded-t-[3px] bg-action' : 'rounded-b-[3px] bg-price-down',
                          hover !== null && hover !== i && 'opacity-40',
                        )}
                        style={{ top: `${bar(Math.max(0, m.net))}%`, height: `${(Math.abs(m.net) / (top - bottom)) * 100}%` }}
                      />
                    </span>
                  ))}
                </div>
              </div>

              {/* One hover column per month, across both charts. */}
              <div aria-hidden="true" className="absolute inset-0 flex">
                {months.map((m, i) => (
                  <span
                    key={m.m}
                    onMouseEnter={() => setHover(i)}
                    className={cn('flex-1', hover === i && 'bg-fg/5')}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="ml-[4.25rem] mt-3 flex text-[0.8125rem] text-faint">
            {months.map((m, i) => {
              const show = all ? m.m.endsWith('-01') : i % 3 === 0;
              return (
                <span key={m.m} className="relative h-5 flex-1">
                  {show && <span className="absolute left-0 whitespace-nowrap">{all ? m.m.slice(0, 4) : monthName(m.m).slice(0, 3)}</span>}
                </span>
              );
            })}
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[0.8125rem] text-soft">
            {[
              ['bg-action', 'Month in profit'],
              ['bg-price-down', 'Month at a loss'],
            ].map(([c, t]) => (
              <li key={t} className="flex items-center gap-2">
                <span className={cn('h-2.5 w-2.5 rounded-sm', c)} />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>

        <details className="border-t border-line px-5 sm:px-8">
          <summary className="focus-ring flex min-h-14 cursor-pointer items-center rounded text-sm font-medium">
            Every month as a table
          </summary>
          <table className="mb-6 w-full max-w-md text-sm tabular-nums">
            <thead>
              <tr className="text-left text-soft">
                <th className="py-2 font-medium">Month</th>
                <th className="py-2 text-right font-medium">Trades</th>
                <th className="py-2 text-right font-medium">Net result</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.m} className="border-t border-line">
                  <td className="py-2">{monthName(m.m)}</td>
                  <td className="py-2 text-right">{m.trades}</td>
                  <td className="py-2 text-right">{usd(m.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>
      <figcaption className="mt-5 max-w-3xl text-sm leading-relaxed text-faint">
        This is a simulated backtest, not a live account. MetaTrader 5 Strategy Tester, every tick
        based on real ticks, Vantage XAUUSD prices, spread, commission and swap included. 2 January
        2024 to 30 November 2026. The bot’s settings were developed on part of this history, so live
        results will differ and may be worse.
      </figcaption>
    </figure>
  );
}
