import ProductShell from '@/components/marketing/ProductShell';
import { Band, Heading } from '@/components/investor/primitives';

const nodes = [
  { id: 'AUD', x: 250, y: 60 },
  { id: 'NZD', x: 110, y: 280 },
  { id: 'CAD', x: 390, y: 280 },
  { id: 'GBP', x: 560, y: 60 },
  { id: 'USD', x: 560, y: 280 },
];

const pairs = [
  { name: 'AUDNZD', from: 0, to: 1, lx: 180, ly: 170 },
  { name: 'AUDCAD', from: 0, to: 2, lx: 320, ly: 170 },
  { name: 'NZDCAD', from: 1, to: 2, lx: 250, ly: 280 },
  { name: 'GBPUSD', from: 3, to: 4, lx: 560, ly: 170 },
];

export default function InfinityPage() {
  return (
    <ProductShell slug="infinity" title="TradeFx Infinity: Multi-Pair Forex EA for MT4 and MT5">
      <Band sunk>
        <div className="grid items-center gap-12 lg:grid-cols-[7fr_5fr] lg:gap-20">
          <svg
            viewBox="0 0 660 340"
            role="img"
            aria-label="AUD, NZD and CAD joined in a triangle by three pairs, with GBPUSD on its own"
            className="order-last w-full lg:order-none"
          >
            {pairs.map((p) => (
              <line
                key={p.name}
                x1={nodes[p.from].x}
                y1={nodes[p.from].y}
                x2={nodes[p.to].x}
                y2={nodes[p.to].y}
                strokeWidth="4"
                className="stroke-price"
              />
            ))}
            {pairs.map((p) => (
              <g key={p.name}>
                <rect x={p.lx - 48} y={p.ly - 15} width="96" height="30" rx="4" className="fill-sunk" />
                <text x={p.lx} y={p.ly + 6} textAnchor="middle" className="fill-fg text-[1.0625rem] font-semibold">
                  {p.name}
                </text>
              </g>
            ))}
            {nodes.map((n) => (
              <g key={n.id}>
                <circle cx={n.x} cy={n.y} r="40" className="fill-raise" />
                <text x={n.x} y={n.y + 7} textAnchor="middle" className="fill-fg text-[1.25rem] font-semibold">
                  {n.id}
                </text>
              </g>
            ))}
          </svg>
          <div>
            <Heading>Four pairs, counted as two bets</Heading>
            <p className="mt-5 text-lg leading-relaxed text-soft">
              AUDNZD, AUDCAD and NZDCAD are built from the same three currencies, so they often move
              together. Infinity adds their risk up as one position. GBPUSD stands on its own.
            </p>
          </div>
        </div>
      </Band>
    </ProductShell>
  );
}
