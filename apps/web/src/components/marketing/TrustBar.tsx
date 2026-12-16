import { ShieldCheck, Landmark, LineChart } from 'lucide-react';
import { productBySlug } from '@/lib/catalog';

const mql5Url = productBySlug('investor')?.mql5Url;

/**
 * Credibility strip of *verifiable* signals only — no ratings, counts or
 * testimonials are claimed until there is real, citable evidence for them.
 * Every item here is provably true: the Market listing exists, the EA runs on
 * MT5 and the user's own broker, and the backtest window is published.
 */
export default function TrustBar() {
  const items = [
    {
      icon: ShieldCheck,
      label: 'Live on the MQL5 Market',
      href: mql5Url,
    },
    { icon: LineChart, label: 'Built for MetaTrader 5' },
    { icon: Landmark, label: 'Trades on your own broker account' },
    { icon: LineChart, label: 'Backtested 2022–2026, losing months shown' },
  ];

  return (
    <div className="border-b border-line bg-sunk">
      <ul className="wrap flex flex-wrap items-center justify-center gap-x-8 gap-y-3 py-4 text-sm text-soft sm:justify-between">
        {items.map(({ icon: Icon, label, href }) => {
          const inner = (
            <>
              <Icon className="h-4 w-4 shrink-0 text-faint" strokeWidth={1.75} aria-hidden="true" />
              <span>{label}</span>
            </>
          );
          return (
            <li key={label}>
              {href ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="focus-ring inline-flex items-center gap-2 rounded transition-colors hover:text-fg"
                >
                  {inner}
                </a>
              ) : (
                <span className="inline-flex items-center gap-2">{inner}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
