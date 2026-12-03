import ProductShell from '@/components/marketing/ProductShell';
import { Band, Heading } from '@/components/investor/primitives';

const buy = [150, 138, 152, 112, 124, 86, 104, 132, 158, 140, 108, 78, 62];

export default function HeddgePage() {
  const x = (i: number) => 20 + i * 50;
  const path = (ys: number[]) => ys.map((y, i) => `${i ? 'L' : 'M'}${x(i)} ${y}`).join('');
  const sell = buy.map((y) => 300 - y);
  const both = buy.map((_, i) => 152 - i * 2.4 + (i % 2 ? 4 : -3));

  return (
    <ProductShell slug="heddge" title="TradeFx Heddge: Hedging EA for MT5">
      <Band sunk>
        <div className="grid items-center gap-12 lg:grid-cols-[7fr_5fr] lg:gap-20">
          <figure className="order-last lg:order-none">
            <svg
              viewBox="0 0 640 300"
              role="img"
              aria-label="A buy and a sell move in opposite directions while the two together stay close to flat"
              className="w-full rounded-2xl border border-line bg-panel"
            >
              <g fill="none" strokeLinejoin="round">
                <path d={path(buy)} strokeWidth="2" className="stroke-faint" />
                <path d={path(sell)} strokeWidth="2" strokeDasharray="6 5" className="stroke-faint" />
                <path d={path(both)} strokeWidth="4" className="stroke-price" />
              </g>
            </svg>
            <figcaption className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-soft">
              <span className="inline-flex items-center gap-2">
                <span className="w-6 border-t-2 border-faint" />
                Buy
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-6 border-t-2 border-dashed border-faint" />
                Sell
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-6 border-t-4 border-price" />
                Both together
              </span>
              <span>Illustration, not a result</span>
            </figcaption>
          </figure>
          <div>
            <Heading>One side falls, the other holds it up</Heading>
            <p className="mt-5 text-lg leading-relaxed text-soft">
              Heddge opens a buy and a sell on the same market. A sharp move against one is cushioned
              by the other, and both close once the pair reaches its target. The cost of holding two
              positions comes off the result.
            </p>
          </div>
        </div>
      </Band>
    </ProductShell>
  );
}
