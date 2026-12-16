import { useEffect, useState } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { productBySlug } from '@/lib/catalog';

const mql5Url = productBySlug('investor')?.mql5Url;
const KEY = 'tradefx-mql5-ribbon-dismissed';

/**
 * Thin "now live on the MQL5 Market" announcement bar.
 *
 * Hydration-safe: it renders visible on the server and on the first client
 * render (so the prerendered HTML and hydration agree), then an effect hides it
 * if the visitor dismissed it before. Dismissal is remembered in localStorage.
 * Neutral surface + a single orange accent — no bright full-width fill.
 */
export default function AnnounceRibbon() {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) === '1') setDismissed(true);
    } catch {
      /* storage blocked: keep showing */
    }
  }, []);

  if (!mql5Url || dismissed) return null;

  return (
    <div className="relative border-b border-line bg-raise text-fg">
      <div className="wrap flex items-center justify-center gap-x-3 gap-y-1 py-2 pr-8 text-sm">
        <span className="inline-flex items-center gap-2 text-center">
          <span className="inline-flex items-center rounded-full bg-action px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
            New
          </span>
          <span className="text-soft">TradeFx Investor is now live on the MQL5 Market — listed there as TradeFx Gold</span>
        </span>
        <a
          href={mql5Url}
          target="_blank"
          rel="noreferrer"
          className="focus-ring inline-flex items-center gap-1 rounded font-medium text-action-text underline decoration-1 underline-offset-4 hover:decoration-2"
        >
          View on MQL5
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        </a>
      </div>
      <button
        type="button"
        onClick={() => {
          setDismissed(true);
          try {
            localStorage.setItem(KEY, '1');
          } catch {
            /* ignore */
          }
        }}
        aria-label="Dismiss announcement"
        className="focus-ring absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-faint transition-colors hover:text-fg"
      >
        <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}
