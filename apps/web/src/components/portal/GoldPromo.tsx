import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, TrendingUp, X } from 'lucide-react';
import { pricingApi, type ProductPriceView } from '@/lib/api';
import { productBySlug } from '@/lib/catalog';
import { amount } from '@/lib/format';
import { cn } from '@/lib/utils';

const TAGLINE = 'AI gold trading on MT5';
const SUBLINE = 'XAUUSD Expert Advisor — SMC · ICT · CRT, every trade with a stop-loss and target.';
const MQL5_URL = productBySlug('investor')?.mql5Url;
const SPLASH_KEY = 'tfx_gold_splash_v2';

/** Live launch price for TradeFx Gold, read from the authoritative pricing API. */
function useGoldPrice() {
  const [price, setPrice] = useState<ProductPriceView | null>(null);
  useEffect(() => {
    let alive = true;
    pricingApi
      .list()
      .then((rows) => {
        if (alive) setPrice(rows.find((r) => r.productSlug === 'investor') ?? null);
      })
      .catch(() => {
        /* price is decorative here — the store is authoritative */
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!price) return null;
  const onSale = price.salePrice != null && Number(price.salePrice) < Number(price.basePrice);
  return {
    name: price.productName,
    list: amount(price.basePrice, price.currency),
    now: amount(onSale ? price.salePrice! : price.basePrice, price.currency),
    onSale,
  };
}

/** The gold wordmark: "TradeFx" in ink, "Gold" in brand gold. */
function GoldWordmark({ className }: { className?: string }) {
  return (
    <span className={cn('font-semibold tracking-tight', className)}>
      <span className="text-white">TradeFx</span> <span className="text-[#E7BE7E]">Gold</span>
    </span>
  );
}

function GoldMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'grid place-content-center rounded-xl bg-gradient-to-br from-[#E7BE7E] to-[#B8862F] text-[#1a1407] shadow-[0_2px_10px_-2px_rgba(184,134,47,0.6)]',
        className,
      )}
    >
      <TrendingUp className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
    </span>
  );
}

/**
 * Persistent brand banner — "TradeFx Gold · AI gold trading" at the top of the
 * portal. Premium black-gold so it reads as the one bright moment on the page.
 */
export function GoldBrandBanner({ className }: { className?: string }) {
  const price = useGoldPrice();
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-[#3a2e18] bg-gradient-to-br from-[#171310] via-[#1d1710] to-[#2a2012] p-5 sm:p-6',
        className,
      )}
    >
      {/* soft gold glow, kept subtle */}
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#b8862f]/15 blur-3xl" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <GoldMark className="h-12 w-12 shrink-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <GoldWordmark className="text-xl" />
              <span className="rounded-full border border-[#E7BE7E]/30 bg-[#E7BE7E]/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#E7BE7E]">
                {TAGLINE}
              </span>
            </div>
            <p className="mt-1 max-w-xl text-sm text-white/60">{SUBLINE}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          {price && (
            <div className="text-right">
              {price.onSale && <div className="text-xs text-white/40 line-through tabular-nums">{price.list}</div>}
              <div className="text-xl font-semibold tabular-nums text-[#E7BE7E]">{price.now}</div>
              <div className="text-[11px] text-white/45">{price.onSale ? 'launch price' : 'one-time'}</div>
            </div>
          )}
          <Link
            to="/app/buy"
            className="focus-ring inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#EBC988] to-[#C79A42] px-4 py-2.5 text-sm font-semibold text-[#1a1407] transition-opacity hover:opacity-95"
          >
            Get TradeFx Gold <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
      {MQL5_URL && (
        <a
          href={MQL5_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="relative mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-white/50 transition-colors hover:text-[#E7BE7E]"
        >
          <BadgeCheck className="h-3.5 w-3.5" /> Verified vendor on the MQL5 Market
        </a>
      )}
    </div>
  );
}

/**
 * One-time splash ad for TradeFx Gold shown on entering the portal. Dismissed
 * forever (per browser) once closed. Deliberately premium, not a pop-up blare.
 */
export function GoldSplashAd() {
  const [open, setOpen] = useState(false);
  const price = useGoldPrice();

  useEffect(() => {
    try {
      if (localStorage.getItem(SPLASH_KEY) !== '1') setOpen(true);
    } catch {
      /* storage blocked — skip the splash */
    }
  }, []);

  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(SPLASH_KEY, '1');
    } catch {
      /* ignore */
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="TradeFx Gold"
      onClick={close}
    >
      <div
        className="tfx-rise relative w-full max-w-md overflow-hidden rounded-3xl border border-[#3a2e18] bg-gradient-to-br from-[#161210] via-[#1d1710] to-[#2b2013] p-7 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#b8862f]/20 blur-3xl" />
        <button
          onClick={close}
          aria-label="Close"
          className="focus-ring absolute right-3 top-3 grid h-9 w-9 place-content-center rounded-lg text-white/50 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="relative flex flex-col items-center">
          <GoldMark className="h-16 w-16" />
          <GoldWordmark className="mt-4 text-2xl" />
          <div className="mt-1.5 text-sm font-medium uppercase tracking-[0.18em] text-[#E7BE7E]">{TAGLINE}</div>
          <p className="mt-3 text-sm text-white/60">{SUBLINE}</p>

          {price && (
            <div className="mt-5 flex items-baseline justify-center gap-3">
              {price.onSale && <span className="text-base text-white/35 line-through tabular-nums">{price.list}</span>}
              <span className="text-3xl font-semibold tabular-nums text-[#E7BE7E]">{price.now}</span>
            </div>
          )}
          {price?.onSale && (
            <div className="mt-1 text-xs font-medium text-white/50">Limited launch price</div>
          )}

          <Link
            to="/app/buy"
            onClick={close}
            className="focus-ring mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#EBC988] to-[#C79A42] px-5 py-3 text-sm font-semibold text-[#1a1407] transition-opacity hover:opacity-95"
          >
            Get TradeFx Gold <ArrowRight className="h-4 w-4" />
          </Link>
          <button onClick={close} className="focus-ring mt-3 text-xs font-medium text-white/45 hover:text-white/70">
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}
