import { cn } from '@/lib/utils';

export type Candle = readonly [open: number, high: number, low: number, close: number];

/** Candles stretched to fill their box. Labels belong in HTML on top. */
export default function Candles({
  candles,
  lo,
  hi,
  className,
}: {
  candles: readonly Candle[];
  lo: number;
  hi: number;
  className?: string;
}) {
  const y = (p: number) => ((hi - p) / (hi - lo)) * 100;
  return (
    <svg
      viewBox={`0 0 ${candles.length} 100`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn('h-full w-full', className)}
    >
      {candles.map(([o, h, l, c], i) => (
        <g key={i} className={c >= o ? 'fill-price stroke-price' : 'fill-price-down stroke-price-down'}>
          <line x1={i + 0.5} x2={i + 0.5} y1={y(h)} y2={y(l)} strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <rect
            x={i + 0.18}
            width="0.64"
            y={y(Math.max(o, c))}
            height={Math.max(0.3, Math.abs(y(o) - y(c)))}
            stroke="none"
          />
        </g>
      ))}
    </svg>
  );
}
