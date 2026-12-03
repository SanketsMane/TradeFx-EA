import { useState } from 'react';
import { Link } from 'react-router-dom';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import { Band } from '@/components/investor/primitives';
import { useSeo } from '@/lib/useSeo';
import { breadcrumbSchema } from '@/lib/seo';
import { cn } from '@/lib/utils';
import {
  BACKTEST_DEPOSIT,
  BACKTEST_PERIOD,
  months,
  summary,
  years,
  type MonthRow,
  type Track,
} from '@/data/sanketsGoldBacktest';

const usd = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US')}`;
const usd2 = (n: number) =>
  `${n < 0 ? '-' : '+'}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const signPct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthName = (m: string) => `${MONTH_NAMES[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;

const TRACKS: { id: Track; label: string; note: string }[] = [
  { id: 'auto', label: 'Compounding 1%', note: 'Each trade risks 1% of the balance' },
  { id: 'fixed', label: 'Fixed 0.01 lot', note: 'Every trade is the same minimum lot' },
];

const trackNet = (m: MonthRow, t: Track) => (t === 'auto' ? m.autoNet : m.fixedNet);
const trackPct = (m: MonthRow, t: Track) => (t === 'auto' ? m.autoPct : m.fixedPct);

function StatTile({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className="rounded-2xl border border-line bg-panel p-5">
      <div className="text-sm text-soft">{label}</div>
      <div className={cn('figure mt-1 text-[1.625rem]', accent && 'text-action-text')}>{value}</div>
      {sub && <div className="mt-1 text-sm text-faint">{sub}</div>}
    </div>
  );
}

export default function BacktestPage() {
  const [track, setTrack] = useState<Track>('auto');
  const [hover, setHover] = useState<number | null>(null);

  useSeo({
    title: 'Backtest Results',
    path: '/backtest',
    description:
      'The full simulated backtest for the Sanket’s Gold Expert Advisor on XAUUSD — month by month and year by year, with drawdown and win rate. Simulated results, not a live account.',
    jsonLd: [
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Backtest results', path: '/backtest' },
      ]),
    ],
  });

  const s = summary[track];
  const active = hover === null ? null : months[hover];

  // Symmetric scale for the monthly % bars.
  const maxPct = Math.max(...months.map((m) => Math.abs(trackPct(m, track))));
  const scaleTop = Math.ceil(maxPct / 5) * 5;

  return (
    <div className="site min-h-screen">
      <SiteHeader />

      <section className="border-b border-line">
        <div className="wrap py-16 sm:py-24">
          <h1 className="max-w-3xl display text-[2.5rem] sm:text-[3.75rem]">
            Every month of the backtest, in the open
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-soft">
            This is the complete tester run for the Sanket&rsquo;s Gold Expert Advisor on gold
            (XAUUSD) — the good months and the losing ones, year by year. It is a simulated backtest,
            so read it as what the strategy did on historical prices, not a promise.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/performance" className="btn btn-brand">
              See it trade live
            </Link>
            <Link to="/quote" className="btn btn-line">
              Request a quotation
            </Link>
          </div>
        </div>
      </section>

      {/* Everything with a performance figure lives in this region. */}
      <div data-backtest="">
        <Band>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-fg">Simulated backtest</h2>
              <p className="mt-1 text-soft">
                {`XAUUSD · ${BACKTEST_PERIOD} · ${usd(BACKTEST_DEPOSIT)} start · all strategies on`}
              </p>
            </div>
            <div role="group" aria-label="Money management" className="flex rounded-xl bg-raise p-1">
              {TRACKS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={t.id === track}
                  onClick={() => {
                    setTrack(t.id);
                    setHover(null);
                  }}
                  className={cn(
                    'focus-ring min-h-10 rounded-lg px-4 text-sm font-medium transition-colors',
                    t.id === track ? 'bg-panel text-fg' : 'text-soft hover:text-fg',
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label="Final balance" value={usd(s.final)} sub={`from ${usd(BACKTEST_DEPOSIT)}`} accent />
            <StatTile label="Net result" value={usd2(s.net)} sub={TRACKS.find((t) => t.id === track)?.note} />
            <StatTile label="Largest drawdown" value={`${s.maxDrawdownPct.toFixed(1)}%`} sub="peak to trough" />
            <StatTile label="Winning trades" value={`${s.winRate.toFixed(0)}%`} sub="across the whole run" />
          </div>
        </Band>

        {/* Year by year */}
        <Band sunk>
          <h2 className="text-2xl font-bold text-fg">Year by year</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {years.map((y) => {
              const net = track === 'auto' ? y.autoNet : y.fixedNet;
              const pct = track === 'auto' ? y.autoPct : y.fixedPct;
              const mo = track === 'auto' ? y.autoMonths : y.fixedMonths;
              return (
                <div key={y.year} className="rounded-2xl border border-line bg-panel p-5">
                  <div className="text-sm font-semibold uppercase tracking-wider text-faint">{y.year}</div>
                  <div className={cn('figure mt-2 text-[1.5rem]', net >= 0 ? 'text-action-text' : 'text-price-down')}>
                    {signPct(pct)}
                  </div>
                  <div className="mt-1 text-sm text-soft">{usd2(net)}</div>
                  <div className="mt-3 text-xs text-faint">{`${mo} months up / down`}</div>
                </div>
              );
            })}
          </div>
        </Band>

        {/* Month by month bars */}
        <Band>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-bold text-fg">Month by month</h2>
            <p className="h-6 text-sm text-soft">
              {active
                ? `${monthName(active.m)}: ${usd2(trackNet(active, track))} · ${active.trades} trades · ${active.winPct}% won`
                : 'Hover a month for its result'}
            </p>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-panel p-5 sm:p-7">
            <div className="relative h-56" onMouseLeave={() => setHover(null)}>
              {/* zero line */}
              <div className="absolute inset-x-0 top-1/2 border-t border-faint" aria-hidden="true" />
              <div className="absolute inset-0 flex items-stretch gap-[2px]">
                {months.map((m, i) => {
                  const pct = trackPct(m, track);
                  const h = (Math.abs(pct) / scaleTop) * 50; // % of half-height
                  return (
                    <span
                      key={m.m}
                      onMouseEnter={() => setHover(i)}
                      className="group relative flex-1"
                    >
                      <span
                        className={cn(
                          'absolute left-1/2 w-[70%] max-w-4 -translate-x-1/2',
                          pct >= 0 ? 'bottom-1/2 rounded-t-[2px] bg-action' : 'top-1/2 rounded-b-[2px] bg-price-down',
                          hover !== null && hover !== i && 'opacity-40',
                        )}
                        style={{ height: `${h}%` }}
                      />
                    </span>
                  );
                })}
              </div>
            </div>
            <div className="mt-3 flex gap-[2px] text-[0.75rem] text-faint">
              {months.map((m) => (
                <span key={m.m} className="relative h-4 flex-1">
                  {m.m.endsWith('-01') && (
                    <span className="absolute left-0 whitespace-nowrap">{m.m.slice(0, 4)}</span>
                  )}
                </span>
              ))}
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
        </Band>

        {/* Full table */}
        <Band sunk>
          <h2 className="text-2xl font-bold text-fg">Every month as a table</h2>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-panel">
            <table className="w-full text-sm tabular-nums">
              <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-faint">
                <tr>
                  <th className="px-4 py-3 font-semibold">Month</th>
                  <th className="px-4 py-3 text-right font-semibold">Trades</th>
                  <th className="px-4 py-3 text-right font-semibold">Won</th>
                  <th className="px-4 py-3 text-right font-semibold">Result</th>
                  <th className="px-4 py-3 text-right font-semibold">Return</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {months.map((m) => {
                  const net = trackNet(m, track);
                  const pct = trackPct(m, track);
                  return (
                    <tr key={m.m} className="hover:bg-raise">
                      <td className="px-4 py-2.5 text-fg">{monthName(m.m)}</td>
                      <td className="px-4 py-2.5 text-right text-soft">{m.trades}</td>
                      <td className="px-4 py-2.5 text-right text-soft">{`${m.winPct}%`}</td>
                      <td className={cn('px-4 py-2.5 text-right font-medium', net >= 0 ? 'text-action-text' : 'text-price-down')}>
                        {usd2(net)}
                      </td>
                      <td className={cn('px-4 py-2.5 text-right', pct >= 0 ? 'text-action-text' : 'text-price-down')}>
                        {signPct(pct)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-faint">
            {`This is a simulated backtest, not a live account. MetaTrader 5 Strategy Tester, 1-minute OHLC modelling on Vantage XAUUSD prices with spread, commission and swap included, ${BACKTEST_PERIOD}, ${usd(BACKTEST_DEPOSIT)} starting balance. Some of the bot’s settings were developed on part of this history, so live results will differ and may be worse. Backtest results are not a guarantee of future performance; trade only with capital you can afford to lose.`}
          </p>
        </Band>
      </div>

      <SiteFooter />
    </div>
  );
}
