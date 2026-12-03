import { useState, type CSSProperties } from 'react';
import { RotateCcw } from 'lucide-react';
import { tradeReplays } from '@/data/tradeReplays';
import { cn } from '@/lib/utils';
import Candles from './Candles';

type Method = keyof typeof tradeReplays;

const METHODS: {
  id: Method;
  label: string;
  name: string;
  body: string;
  when: string;
  steps: { at: number; price: number; text: string }[];
}[] = [
  {
    id: 'smc',
    label: 'SMC',
    name: 'Smart Money Concepts',
    body: 'Price breaks an important level, then comes back to it before carrying on. The bot skips the break and trades the return, where the stop can sit close by.',
    when: 'Sell, 28 September 2026',
    steps: [
      { at: 19, price: 4194.22, text: 'Price leaves a low behind' },
      { at: 26, price: 4191.47, text: 'It closes below that low, so sellers are in control' },
      { at: 30, price: 4197.39, text: 'Price comes back to the break and the bot sells at 4,197.39' },
      { at: 52, price: 4180.93, text: 'The bot takes profit at 4,180.93' },
    ],
  },
  {
    id: 'ict',
    label: 'ICT',
    name: 'Inner Circle Trader',
    body: 'Inside a fixed hour, price runs the stops near an old high or low, turns and leaves a gap behind. The bot waits for price to dip back into that gap.',
    when: 'Buy, 27 August 2026',
    steps: [
      { at: 25, price: 4565.11, text: 'Price runs the stops under an earlier low' },
      { at: 35, price: 4584.01, text: 'It turns up fast and leaves a gap' },
      { at: 37, price: 4578.59, text: 'Price dips into the gap and the bot buys at 4,578.59' },
      { at: 86, price: 4614.78, text: 'The bot takes profit at 4,614.78' },
    ],
  },
  {
    id: 'crt',
    label: 'CRT',
    name: 'Candle Range Theory',
    body: 'One large candle sets a range. The next one pokes outside it and fails to stay there. The bot trades back into the range.',
    when: 'Sell, 2 September 2026',
    steps: [
      { at: 15, price: 4326.51, text: 'One large candle sets the range' },
      { at: 24, price: 4331.71, text: 'The next one pushes above it and fails' },
      { at: 28, price: 4322.33, text: 'Price is back inside the range and the bot sells at 4,322.33' },
      { at: 32, price: 4304.45, text: 'The bot takes profit at 4,304.45' },
    ],
  },
];

const DRAW_SECONDS = 3.6;

export default function TradeReplay() {
  const [method, setMethod] = useState<Method>('ict');
  // Zero until the visitor asks for a replay: the chart starts fully drawn.
  const [run, setRun] = useState(0);

  const { when, steps } = METHODS.find((m) => m.id === method)!;
  const trade = tradeReplays[method];
  const n = trade.candles.length;
  const lows = Math.min(trade.stop, ...trade.candles.map((c) => c[2]));
  const highs = Math.max(trade.stop, ...trade.candles.map((c) => c[1]));
  const pad = (highs - lows) * 0.09;
  const lo = lows - pad;
  const hi = highs + pad;
  const x = (i: number) => ((i + 0.5) / n) * 100;
  const y = (p: number) => ((hi - p) / (hi - lo)) * 100;

  const exitAt = steps[steps.length - 1].at;
  const span = { left: `${x(trade.entryAt)}%`, width: `${x(exitAt) - x(trade.entryAt)}%` };
  const box = (a: number, b: number) => ({ ...span, top: `${y(Math.max(a, b))}%`, height: `${Math.abs(y(a) - y(b))}%` });
  const levels = [
    { label: 'Target', price: trade.exit, line: 'border-good', text: 'text-good' },
    { label: 'Entry', price: trade.entry, line: 'border-fg/50', text: 'text-fg' },
    { label: 'Stop loss', price: trade.stop, line: 'border-bad', text: 'text-bad' },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[21.25rem_1fr] lg:gap-10">
      <div role="group" aria-label="Trading method" className="grid grid-cols-3 gap-2 lg:flex lg:flex-col">
        {METHODS.map((m) => {
          const on = m.id === method;
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={on}
              onClick={() => {
                setMethod(m.id);
                setRun((r) => r + 1);
              }}
              className={cn(
                'focus-ring rounded-2xl border p-3 text-center transition-colors lg:p-5 lg:text-left',
                on ? 'border-line bg-panel' : 'border-transparent hover:bg-raise',
              )}
            >
              <span className="flex flex-wrap items-baseline justify-center gap-x-2 lg:justify-start">
                <span className={cn('display text-xl', on && 'text-action-text')}>{m.label}</span>
                <span className="hidden text-sm text-soft lg:inline">{m.name}</span>
              </span>
              <span className="mt-2 hidden text-[0.9375rem] leading-relaxed text-soft lg:block">{m.body}</span>
            </button>
          );
        })}
      </div>

      <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-panel">
        <div className="flex items-center justify-between gap-3 border-b border-line py-2 pl-4 pr-2 sm:pl-5">
          <p className="text-sm">
            <span className="font-semibold">XAUUSD</span>
            <span className="ml-2 text-soft">{when}</span>
          </p>
          <button
            type="button"
            onClick={() => setRun((r) => r + 1)}
            className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-soft transition-colors hover:bg-raise hover:text-fg"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Replay</span>
          </button>
        </div>

        <div className="relative h-[18.75rem] overflow-hidden sm:h-[25rem]">
          {/* The long or short position box every charting platform draws. */}
          <div
            key={`l${run}`}
            className={cn('absolute inset-0', run > 0 && 'replay-mark')}
            style={{ '--at': `${(x(trade.entryAt) / 100) * DRAW_SECONDS}s` } as CSSProperties}
          >
            <span className="absolute bg-good/15" style={box(trade.entry, trade.exit)} />
            <span className="absolute bg-bad/15" style={box(trade.entry, trade.stop)} />
            {levels.map((l) => (
              <span key={l.label} className={cn('absolute border-t', l.line)} style={{ ...span, top: `${y(l.price)}%` }} />
            ))}
          </div>

          <div key={`c${run}`} className={cn('absolute inset-0', run > 0 && 'replay-draw')}>
            <Candles candles={trade.candles} lo={lo} hi={hi} />
          </div>

          {steps.map((s, i) => (
            <span
              key={`${run}-${i}`}
              aria-hidden="true"
              className={cn(
                'absolute grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-content-center rounded-full bg-action text-[0.8125rem] font-semibold text-white ring-2 ring-panel',
                run > 0 && 'replay-mark',
              )}
              style={
                {
                  left: `${x(s.at)}%`,
                  top: `${y(s.price)}%`,
                  '--at': `${(x(s.at) / 100) * DRAW_SECONDS}s`,
                } as CSSProperties
              }
            >
              {i + 1}
            </span>
          ))}
        </div>

        <ul className="flex flex-wrap gap-x-6 gap-y-1 border-t border-line px-4 py-3 text-[0.8125rem] tabular-nums sm:px-5">
          {levels.map((l) => (
            <li key={l.label} className="flex items-center gap-2">
              <span aria-hidden="true" className={cn('w-4 border-t-2', l.line)} />
              <span className="text-soft">{l.label}</span>
              <span className={cn('font-medium', l.text)}>{l.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            </li>
          ))}
        </ul>

        <ol className="grid gap-x-6 gap-y-3 border-t border-line p-4 text-sm leading-relaxed sm:grid-cols-2 sm:p-5 xl:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.text} className="flex gap-2.5">
              <span className="grid h-5 w-5 shrink-0 place-content-center rounded-full bg-action text-xs font-semibold text-white">
                {i + 1}
              </span>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
