import { ArrowUpRight } from 'lucide-react';

/**
 * "Available on the MQL5 Market" trust strip, carrying the official MQL5 and
 * MetaTrader 5 brand marks and linking to our Market listing.
 *
 * The logos use dark ink and have no dark-theme variant, so they sit on a fixed
 * light chip that stays legible under both site themes — the surrounding strip
 * still uses the site's own surface/border tokens.
 *
 * `compact` is the smaller footer/inline form; the default is the hero strip.
 */
export default function Mql5Badge({
  href,
  className = '',
  compact = false,
}: {
  href: string;
  className?: string;
  compact?: boolean;
}) {
  const logoH = compact ? 'h-5' : 'h-6';
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="View TradeFx Investor on the MQL5 Market"
      className={`focus-ring group inline-flex flex-wrap items-center rounded-2xl border border-line bg-raise transition-colors hover:border-fg/30 ${
        compact ? 'gap-x-3 gap-y-2 px-3.5 py-2.5' : 'gap-x-5 gap-y-3 px-5 py-4'
      } ${className}`}
    >
      <span
        className={`inline-flex items-center gap-2 font-medium text-soft ${compact ? 'text-xs' : 'text-sm'}`}
      >
        {compact ? 'On the MQL5 Market' : 'Verified & available on the MQL5 Market'}
        <ArrowUpRight
          className="h-4 w-4 text-faint transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </span>
      <span
        className={`inline-flex items-center rounded-xl bg-white ring-1 ring-black/5 ${
          compact ? 'gap-2.5 px-3 py-1.5' : 'gap-3.5 px-4 py-2'
        }`}
      >
        <img src="/brand/mql5.png" alt="MQL5" width={77} height={28} className={`${logoH} w-auto`} loading="lazy" />
        <span className="h-5 w-px bg-black/10" aria-hidden="true" />
        <img
          src="/brand/metatrader5.png"
          alt="MetaTrader 5"
          width={175}
          height={47}
          className={`${logoH} w-auto`}
          loading="lazy"
        />
      </span>
    </a>
  );
}
