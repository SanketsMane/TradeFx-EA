import { cn } from '@/lib/utils';
import { tradeReplays } from '@/data/tradeReplays';
import Candles from './Candles';

const tiles = [
  { label: 'Balance', value: '5,000.00' },
  { label: 'Equity', value: '5,018.40' },
  { label: 'Open profit', value: '+18.40' },
];

const rows = [
  { label: 'Drawdown', value: '0.00% (stop at 25%)' },
  { label: 'Open positions', value: '1 buy, 0 sell' },
  { label: 'Trades today', value: '4' },
  { label: 'Lot size', value: 'Auto, 1% risk' },
  { label: 'Spread', value: '11 points' },
  { label: 'Trading', value: 'New trades allowed' },
  { label: 'Next news', value: 'US jobless claims in 2h 10m' },
];

/** The panel the Expert Advisor draws on the chart, rebuilt in HTML. */
export default function BotPanel({ className }: { className?: string }) {
  return (
    <div className={cn('bg-panel p-5 text-left', className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="display text-lg">TradeFx Investor</p>
          <p className="text-[0.8125rem] text-soft">XAUUSD, SMC, ICT and CRT</p>
        </div>
        <span className="inline-flex items-center gap-1.5 pt-1 text-[0.8125rem] font-medium text-good">
          <span className="h-1.5 w-1.5 rounded-full bg-good" />
          Running
        </span>
      </div>

      <dl className="mt-5 grid grid-cols-3 gap-3 border-y border-line py-4">
        {tiles.map((t) => (
          <div key={t.label}>
            <dt className="text-[0.8125rem] text-soft">{t.label}</dt>
            <dd className="mt-0.5 font-semibold tabular-nums">{t.value}</dd>
          </div>
        ))}
      </dl>

      <dl className="mt-4 space-y-2 text-[0.8125rem]">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-3">
            <dt className="text-soft">{r.label}</dt>
            <dd className="text-right font-medium tabular-nums">{r.value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-5 flex justify-between text-[0.8125rem]">
        <span className="font-medium">Strategies</span>
        <span className="text-soft">13 of 13 on</span>
      </p>
      <div aria-hidden="true" className="mt-2 grid grid-cols-7 gap-1">
        {Array.from({ length: 13 }, (_, i) => (
          <span key={i} className="grid h-7 place-content-center rounded bg-good/15 text-xs font-medium tabular-nums text-good">
            {i + 1}
          </span>
        ))}
      </div>

      <div aria-hidden="true" className="mt-5 grid grid-cols-3 gap-2 text-center text-[0.8125rem] font-medium">
        {['Pause', 'Close all', 'Reset stop'].map((b) => (
          <span key={b} className="rounded-lg bg-raise py-2">
            {b}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The panel in place, over a gold chart. */
export function BotOnChart() {
  const { candles } = tradeReplays.ict;
  const lo = Math.min(...candles.map((c) => c[2])) - 4;
  const hi = Math.max(...candles.map((c) => c[1])) + 4;
  return (
    <figure>
      <div className="relative overflow-hidden rounded-2xl border border-line bg-sunk lg:h-[37.5rem]">
        <div className="h-56 py-6 lg:absolute lg:inset-y-0 lg:left-[26.875rem] lg:right-0 lg:h-full lg:py-12">
          <Candles candles={candles} lo={lo} hi={hi} />
        </div>
        <BotPanel className="relative border-t border-line lg:absolute lg:left-6 lg:top-6 lg:w-[23.75rem] lg:rounded-xl lg:border lg:shadow-[0_8px_24px_rgba(0,0,0,0.08)]" />
      </div>
      <figcaption className="mt-4 text-sm text-faint">The panel with example figures</figcaption>
    </figure>
  );
}
