import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import ProductShell from '@/components/marketing/ProductShell';
import { BotOnChart } from '@/components/investor/BotPanel';
import { Band, Heading } from '@/components/investor/primitives';
import CountUp from '@/components/motion/CountUp';

/**
 * A settings value that counts up when it is a plain number with a unit
 * (`1%`, `60 points`). Non-numeric values (`On`, `Very high`) render as-is.
 */
function statValue(v: string): ReactNode {
  const m = /^(\d+(?:\.\d+)?)(.*)$/.exec(v);
  if (!m) return v;
  const [, num, rest] = m;
  const decimals = num.includes('.') ? num.split('.')[1].length : 0;
  return <CountUp value={Number(num)} decimals={decimals} suffix={rest} />;
}

const settings = [
  ['Lot size mode', 'Fixed or Auto', 'Fixed uses the same lot every time. Auto works the lot out from your risk'],
  ['Risk per trade', '1%', 'The average risk in Auto mode, as a share of your balance'],
  ['Most one trade can risk', '3%', 'If a stop is further away than that, it is moved closer or the trade is skipped'],
  ['AI position sizing', 'On', 'Makes strong setups a little larger and weak ones a little smaller'],
  ['Strategy mode', 'Very high', 'Five presets, or switch all 13 strategies by hand'],
  ['Daily loss limit', '6%', 'No new trades until the next day'],
  ['Drawdown stop', '25%', 'Closes everything and waits for you to restart it'],
  ['News filter', 'On', 'No new trades around high-impact US news'],
  ['Spread limit', '60 points', 'No new trades while the spread is wider'],
];

export default function InvestorPage() {
  return (
    <ProductShell slug="investor" title="TradeFx Investor: AI Gold EA for MT5 with SMC, ICT and CRT">
      <Band>
        <Heading className="mb-12">It shows its work on your chart</Heading>
        <BotOnChart />
      </Band>

      <Band sunk>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Heading>Nine settings you might change</Heading>
          <Link to="/#results" className="btn btn-line">
            See the backtest
          </Link>
        </div>
        <dl className="mt-12 divide-y divide-line border-y border-line">
          {settings.map(([name, value, note]) => (
            <div key={name} className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 py-5 sm:grid-cols-[16.25rem_1fr_auto]">
              <dt className="text-lg font-medium">{name}</dt>
              <dd className="figure row-start-1 text-right text-xl sm:col-start-3">{statValue(value)}</dd>
              <dd className="col-span-2 text-soft sm:col-span-1 sm:col-start-2 sm:row-start-1">{note}</dd>
            </div>
          ))}
        </dl>
      </Band>
    </ProductShell>
  );
}
