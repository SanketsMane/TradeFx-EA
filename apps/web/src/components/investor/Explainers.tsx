import { cn } from '@/lib/utils';

const SIZES = [
  { setup: 'Very strong', size: 1.25 },
  { setup: 'Strong', size: 1.12 },
  { setup: 'Average', size: 1.0 },
  { setup: 'Weak', size: 0.88 },
  { setup: 'Very weak', size: 0.75 },
];

/** How the AI rating turns into a trade size. */
export function AiSizing() {
  return (
    <figure className="rounded-2xl border border-line bg-panel p-6 sm:p-8">
      <figcaption>
        <p className="text-lg font-semibold">Trade size by setup rating</p>
        <p className="mt-1 text-sm text-soft">1.00 is your normal risk per trade</p>
      </figcaption>
      <dl className="mt-8 space-y-5">
        {SIZES.map((s) => (
          <div key={s.setup} className="grid grid-cols-[5.75rem_1fr_3.25rem] items-center gap-4">
            <dt className="text-[0.9375rem] text-soft">{s.setup}</dt>
            <dd className="relative h-3 rounded-full bg-raise">
              <span
                className={cn('absolute inset-y-0 left-0 rounded-full', s.size > 1 ? 'bg-action' : 'bg-price-down')}
                style={{ width: `${(s.size / 1.25) * 100}%` }}
              />
            </dd>
            <dd className="figure text-right text-xl">{s.size.toFixed(2)}</dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}

const RANGES = [
  { name: 'Gold', range: 2.54 },
  { name: 'USDJPY', range: 0.65 },
  { name: 'GBPUSD', range: 0.6 },
  { name: 'EURUSD', range: 0.55 },
];

/** Average high-to-low range per day, from daily candles. */
export function DailyRange() {
  return (
    <figure>
      <dl className="space-y-6">
        {RANGES.map((r, i) => (
          <div key={r.name}>
            <dt className={i === 0 ? 'font-semibold' : 'text-soft'}>{r.name}</dt>
            <dd className="mt-2 flex items-center gap-4">
              <span
                className={cn('rounded', i === 0 ? 'h-12 bg-price' : 'h-6 bg-price-down')}
                style={{ width: `${(r.range / 2.54) * 76}%` }}
              />
              <span className={cn('figure', i === 0 ? 'text-[2rem]' : 'text-xl text-soft')}>{`${r.range.toFixed(2)}%`}</span>
            </dd>
          </div>
        ))}
      </dl>
      <figcaption className="mt-8 text-sm text-faint">
        Average distance between the day’s high and low, December 2025 to November 2026
      </figcaption>
    </figure>
  );
}

/** A losing day, and the line where the bot stops opening trades. */
export function DailyLimit({ className }: { className?: string }) {
  const points: [number, number][] = [
    [0, 14], [8, 22], [15, 17], [23, 33], [30, 29], [38, 48], [45, 43], [53, 63], [58, 72],
  ];
  return (
    <div className={cn('relative min-h-[20rem]', className)}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 h-full w-full">
        <path d="M0 72H100" fill="none" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" className="stroke-bad" />
        <path
          d={points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('')}
          fill="none"
          strokeWidth="2"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          className="stroke-fg"
        />
        <path d="M58 72H100" fill="none" strokeWidth="2" vectorEffect="non-scaling-stroke" className="stroke-fg" />
      </svg>
      <span className="absolute left-0 top-0 text-sm text-soft">Balance at midnight</span>
      <span className="absolute left-0 top-[72%] pt-2.5 text-sm font-medium text-bad">Daily loss limit</span>
      <span
        aria-hidden="true"
        className="absolute left-[58%] top-[72%] h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bad ring-4 ring-page"
      />
      <span className="absolute left-[58%] right-0 top-[72%] pt-2.5 text-sm">No new trades until tomorrow</span>
    </div>
  );
}
