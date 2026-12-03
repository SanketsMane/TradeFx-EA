import ProductShell from '@/components/marketing/ProductShell';
import { Band, Heading } from '@/components/investor/primitives';

const stroke = { fill: 'none', strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

function Dot({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="13" className="fill-action" />
      <text x={x} y={y + 5} textAnchor="middle" className="fill-white text-[0.875rem] font-semibold">
        {n}
      </text>
    </g>
  );
}

export default function ScalperPage() {
  return (
    <ProductShell slug="scalper" title="TradeFx Scalper: Gold Scalping EA for MT5">
      <Band sunk>
        <Heading>Two engines, one gold chart</Heading>
        <div className="mt-12 grid gap-12 md:grid-cols-2">
          <figure>
            <svg viewBox="0 0 440 240" role="img" aria-label="Price jumps up, dips a little, then carries on" className="w-full rounded-2xl border border-line bg-panel">
              <path {...stroke} className="stroke-faint" d="M20 190L60 182L96 196L136 184" />
              <path {...stroke} className="stroke-price" d="M136 184L236 72" />
              <path {...stroke} className="stroke-faint" d="M236 72L282 112" />
              <path {...stroke} className="stroke-price" d="M282 112L420 30" />
              <Dot x={186} y={128} n={1} />
              <Dot x={282} y={112} n={2} />
            </svg>
            <figcaption className="mt-5 text-lg leading-relaxed text-soft">
              <strong className="display block text-2xl text-fg">The pullback engine</strong>
              <span className="mt-1 block">
                Gold makes a strong move (1). The bot lets it come back a little and joins from there (2).
              </span>
            </figcaption>
          </figure>
          <figure>
            <svg viewBox="0 0 440 240" role="img" aria-label="Price falls to a level where an order is already waiting, then rises" className="w-full rounded-2xl border border-line bg-panel">
              <path {...stroke} strokeWidth={2} strokeDasharray="6 6" className="stroke-price" d="M20 182H420" />
              <path {...stroke} className="stroke-faint" d="M20 60L70 92L108 78L168 136L200 122L252 182" />
              <path {...stroke} className="stroke-price" d="M252 182L306 118L340 134L420 48" />
              <Dot x={60} y={182} n={1} />
              <Dot x={252} y={182} n={2} />
            </svg>
            <figcaption className="mt-5 text-lg leading-relaxed text-soft">
              <strong className="display block text-2xl text-fg">The level engine</strong>
              <span className="mt-1 block">
                It places an order at a price worked out before the session (1) and lets gold come to it (2).
              </span>
            </figcaption>
          </figure>
        </div>
      </Band>
    </ProductShell>
  );
}
