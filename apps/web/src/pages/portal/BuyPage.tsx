import { useEffect, useMemo, useState } from 'react';
import { Check, Loader2, Minus, Plus, ShoppingBag, Tag } from 'lucide-react';
import { PortalHeader } from '@/components/layout/PortalLayout';
import { Card, ErrorState, LoadingBlock } from '@/components/ui/misc';
import { useToast } from '@/components/ui/toast';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/lib/usePageTitle';
import {
  checkoutApi,
  formatMoney,
  pricingApi,
  type CheckoutQuote,
  type ProductPriceView,
} from '@/lib/api';
import { productBySlug } from '@/lib/catalog';
import { cn } from '@/lib/utils';

export default function BuyPage() {
  usePageTitle('Buy a Bot');
  const toast = useToast();
  const prices = useAsync(() => pricingApi.list(), []);

  const [slug, setSlug] = useState<string>('');
  const [accounts, setAccounts] = useState(1);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | undefined>(undefined);

  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [quoteErr, setQuoteErr] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  // Pick the first product once prices load.
  useEffect(() => {
    if (!slug && prices.data && prices.data.length > 0) setSlug(prices.data[0].productSlug);
  }, [prices.data, slug]);

  // Re-quote whenever the product, quantity or applied coupon changes.
  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setQuoting(true);
    setQuoteErr(null);
    checkoutApi
      .quote({ productSlug: slug, accounts, couponCode: appliedCoupon })
      .then((q) => {
        if (!cancelled) setQuote(q);
      })
      .catch((e) => {
        if (!cancelled) {
          // A coupon error should not blank the price — drop the coupon and report.
          setQuoteErr(e instanceof Error ? e.message : 'Could not price this purchase.');
          if (appliedCoupon) setAppliedCoupon(undefined);
        }
      })
      .finally(() => !cancelled && setQuoting(false));
    return () => {
      cancelled = true;
    };
  }, [slug, accounts, appliedCoupon]);

  const applyCoupon = () => {
    const code = couponInput.trim();
    if (!code) return;
    setAppliedCoupon(code);
  };
  const clearCoupon = () => {
    setAppliedCoupon(undefined);
    setCouponInput('');
  };

  const pay = async () => {
    if (!slug) return;
    setPaying(true);
    try {
      const order = await checkoutApi.create({
        productSlug: slug,
        accounts,
        couponCode: appliedCoupon,
        idempotencyKey: crypto.randomUUID(),
      });
      if (order.paymentUrl) {
        window.location.href = order.paymentUrl;
      } else {
        toast('Order created, but no payment link was returned.', 'error');
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not start checkout.', 'error');
    } finally {
      setPaying(false);
    }
  };

  const selected = useMemo<ProductPriceView | undefined>(
    () => prices.data?.find((p) => p.productSlug === slug),
    [prices.data, slug],
  );
  const currency = quote?.currency ?? selected?.currency ?? 'USD';

  return (
    <>
      <PortalHeader
        title="Buy a Bot"
        subtitle="Choose your Expert Advisor and how many trading accounts you want to run it on. Pay in crypto; your licence codes are issued the moment payment confirms."
      />

      {prices.loading ? (
        <LoadingBlock label="Loading products…" />
      ) : prices.error ? (
        <ErrorState message={prices.error} onRetry={prices.reload} />
      ) : !prices.data || prices.data.length === 0 ? (
        <Card className="p-6 text-sm text-gray-500">
          No products are available for online purchase right now. Please request a quotation.
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          {/* Product picker */}
          <div className="space-y-3">
            {prices.data.map((p) => {
              const prod = productBySlug(p.productSlug);
              const active = p.productSlug === slug;
              return (
                <button
                  key={p.productSlug}
                  onClick={() => setSlug(p.productSlug)}
                  className={cn(
                    'flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors',
                    active ? 'border-brand-500 bg-brand-50/40 ring-1 ring-brand-500' : 'border-gray-200 hover:bg-gray-50',
                  )}
                >
                  {prod?.cardImage && <img src={prod.cardImage} alt="" className="h-14 w-auto object-contain" />}
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-gray-900">{p.productName}</div>
                    <div className="text-sm text-gray-500">{prod?.tag ?? 'Expert Advisor'}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-gray-900">{formatMoney(p.basePrice, p.currency)}</div>
                    <div className="text-xs text-gray-400">per account</div>
                  </div>
                  {active && <Check className="h-5 w-5 text-brand-600" />}
                </button>
              );
            })}
          </div>

          {/* Order summary */}
          <Card className="h-fit p-5">
            <h3 className="text-base font-semibold text-gray-900">Your order</h3>

            {/* Accounts stepper */}
            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm text-gray-600">Trading accounts</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setAccounts((n) => Math.max(1, n - 1))}
                  className="grid h-8 w-8 place-content-center rounded-lg border border-gray-200 hover:bg-gray-50"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center font-semibold tabular-nums">{accounts}</span>
                <button
                  onClick={() => setAccounts((n) => Math.min(50, n + 1))}
                  className="grid h-8 w-8 place-content-center rounded-lg border border-gray-200 hover:bg-gray-50"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Coupon */}
            <div className="mt-4">
              <label className="text-sm text-gray-600">Coupon code</label>
              {appliedCoupon && quote?.coupon?.applied ? (
                <div className="mt-1 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
                  <span className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                    <Tag className="h-4 w-4" /> {quote.coupon.code} applied
                  </span>
                  <button onClick={clearCoupon} className="text-xs font-medium text-emerald-700 hover:underline">
                    Remove
                  </button>
                </div>
              ) : (
                <div className="mt-1 flex gap-2">
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Have a code?"
                    className="h-10 min-w-0 flex-1 rounded-lg border border-gray-200 px-3 text-sm uppercase"
                    onKeyDown={(e) => e.key === 'Enter' && applyCoupon()}
                  />
                  <button
                    onClick={applyCoupon}
                    className="rounded-lg border border-gray-200 px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Apply
                  </button>
                </div>
              )}
            </div>

            {/* Breakdown */}
            <div className="mt-5 space-y-2 border-t border-gray-100 pt-4 text-sm">
              {quote?.lineItems.map((li, i) => (
                <div key={i} className="flex justify-between gap-3 text-gray-600">
                  <span className="min-w-0">{li.label}</span>
                  <span className="shrink-0 tabular-nums">{formatMoney(li.amount, currency)}</span>
                </div>
              ))}
              {quote && Number(quote.discount) > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Coupon discount</span>
                  <span className="tabular-nums">−{formatMoney(quote.discount, currency)}</span>
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
              <span className="font-semibold text-gray-900">Total</span>
              <span className="text-xl font-bold text-gray-900 tabular-nums">
                {quoting ? '…' : quote ? formatMoney(quote.total, currency) : '—'}
              </span>
            </div>

            {quoteErr && <p className="mt-2 text-sm text-red-600">{quoteErr}</p>}

            <button
              onClick={pay}
              disabled={paying || quoting || !quote}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
            >
              {paying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Starting checkout…
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" /> Pay with crypto
                </>
              )}
            </button>
            <p className="mt-3 text-center text-xs text-gray-400">
              Secure crypto checkout via Oxapay. Licence codes are issued automatically on payment.
            </p>
          </Card>
        </div>
      )}
    </>
  );
}
