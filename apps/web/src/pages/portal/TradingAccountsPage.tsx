import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgePercent,
  Building2,
  Clock,
  Download,
  Info,
  Rocket,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { PortalHeader, PreviewBanner } from '@/components/layout/PortalLayout';
import { Card, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Select } from '@/components/ui/form';
import { useToast } from '@/components/ui/toast';
import ConnectedCelebration from '@/components/portal/ConnectedCelebration';
import {
  capacityError,
  checkoutApi,
  portalApi,
  type ActivatedAccount,
  type ActivationOverview,
  type CapacityError,
  type CheckoutQuote,
} from '@/lib/api';
import { usePortalResource } from '@/lib/portalData';
import { money } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import { cn } from '@/lib/utils';

const DEMO_ACTIVATION: ActivationOverview = {
  products: [{ slug: 'investor', name: 'TradeFx Gold', owned: 2, used: 1, available: 1 }],
  accounts: [
    {
      activationId: 'demo-1',
      licenseId: 'demo-l1',
      productSlug: 'investor',
      productName: 'TradeFx Gold',
      accountLogin: '37196386',
      accountType: 'REAL',
      server: 'Vantage-Live',
      platform: 'MT5',
      status: 'ACTIVE',
      eaVersion: '1.11',
      online: true,
      lastSeenAt: new Date().toISOString(),
      activatedAt: '2026-11-25T11:26:59Z',
      expiresAt: null,
      isTrial: false,
      trialDaysLeft: null,
    },
  ],
  addonDiscountPct: 50,
};

/** Money with its currency, e.g. "$800.00" for USD, "800.00 EUR" otherwise. */
function price(amount: string, currency: string): string {
  return currency === 'USD' ? `$${money(amount)}` : `${money(amount)} ${currency}`;
}

function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function TrialBadge({ account }: { account: ActivatedAccount }) {
  if (!account.isTrial) return null;
  const left = account.trialDaysLeft ?? 0;
  const tone =
    left <= 0 ? 'bg-bad/10 text-bad' : left <= 3 ? 'bg-warn/10 text-warn' : 'bg-action/10 text-action';
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', tone)}>
      <Clock className="h-3 w-3" />
      {left <= 0 ? 'Trial ended' : `Trial · ${left} day${left === 1 ? '' : 's'} left`}
    </span>
  );
}

/** Buy an additional account for an owned product at the discounted price, via Oxapay. */
function AddonDialog({
  product,
  discountPct,
  onClose,
}: {
  product: { slug: string; name: string } | null;
  discountPct: number;
  onClose: () => void;
}) {
  const toast = useToast();
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!product) return;
    setQuote(null);
    setError(null);
    setOpened(false);
    setLoading(true);
    checkoutApi
      .addonQuote({ productSlug: product.slug, accounts: 1 })
      .then(setQuote)
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load the price.'))
      .finally(() => setLoading(false));
  }, [product]);

  async function pay() {
    if (!product) return;
    setPaying(true);
    setError(null);
    try {
      const order = await checkoutApi.createAddon({
        productSlug: product.slug,
        accounts: 1,
        idempotencyKey: `addon-${product.slug}-${Date.now()}`,
      });
      if (order.paymentUrl) {
        window.open(order.paymentUrl, '_blank', 'noopener');
        setOpened(true);
        toast('Payment opened in a new tab. Your new licence appears here once it confirms.', 'info');
      } else {
        setError('Could not open the payment page. Please try again.');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start the payment.');
    } finally {
      setPaying(false);
    }
  }

  return (
    <Dialog open={product !== null} onClose={onClose} title="Buy an additional account">
      {product && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-action/10 p-4">
            <BadgePercent className="mt-0.5 h-5 w-5 shrink-0 text-action" />
            <p className="text-sm text-soft">
              You already own <span className="font-semibold">{product.name}</span>. Additional accounts are{' '}
              <span className="font-semibold">{discountPct}% off</span> the licence price — buy one to activate
              another trading account.
            </p>
          </div>

          {loading ? (
            <LoadingBlock label="Pricing your extra account…" />
          ) : quote ? (
            <div className="rounded-xl border border-line p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-soft">One additional account</span>
                <span className="text-sm text-faint line-through tabular-nums">
                  {price(quote.subtotal, quote.currency)}
                </span>
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-fg">You pay</span>
                <span className="text-2xl font-bold text-fg tabular-nums">
                  {price(quote.total, quote.currency)}
                </span>
              </div>
            </div>
          ) : null}

          {error && (
            <p className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">{error}</p>
          )}

          {opened ? (
            <div className="rounded-xl border border-good/30 bg-good/10 p-4 text-sm text-good">
              Finish the payment in the new tab (USDT or any supported coin). Once it confirms, your new
              licence is issued automatically and you can activate this account. You can close this window.
            </div>
          ) : (
            <Button onClick={pay} loading={paying} disabled={!quote} className="w-full">
              <ShoppingCart className="h-4 w-4" />
              {quote ? `Pay ${price(quote.total, quote.currency)} with crypto` : 'Pay with crypto'}
            </Button>
          )}
          <p className="text-center text-xs text-faint">
            Secure crypto checkout via Oxapay. Pay in USDT or any supported currency.
          </p>
        </div>
      )}
    </Dialog>
  );
}

export default function TradingAccountsPage() {
  usePageTitle('Activation');
  const toast = useToast();
  const overview = usePortalResource(() => portalApi.activationOverview(), DEMO_ACTIVATION);

  const data = overview.data ?? DEMO_ACTIVATION;
  const products = data.products;

  const [login, setLogin] = useState('');
  const [accountType, setAccountType] = useState<'DEMO' | 'REAL'>('REAL');
  const [productSlug, setProductSlug] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [capacity, setCapacity] = useState<CapacityError | null>(null);
  const [celebrate, setCelebrate] = useState<string | null>(null);
  const [addon, setAddon] = useState<{ slug: string; name: string } | null>(null);
  const [remove, setRemove] = useState<ActivatedAccount | null>(null);
  const [removing, setRemoving] = useState(false);

  // Default the product picker to the first one with a free licence.
  const defaultSlug = useMemo(() => {
    const free = products.find((p) => p.available > 0);
    return (free ?? products[0])?.slug ?? '';
  }, [products]);
  useEffect(() => {
    if (!productSlug && defaultSlug) setProductSlug(defaultSlug);
  }, [defaultSlug, productSlug]);

  async function onActivate(e: React.FormEvent) {
    e.preventDefault();
    if (!login.trim() || !productSlug) return;
    setSubmitting(true);
    setFormError(null);
    setCapacity(null);
    try {
      const res = await portalApi.activate({
        productSlug,
        accountLogin: login.trim(),
        accountType,
      });
      setCelebrate(res.accountLogin);
      toast(`${res.productName} activated on account ${res.accountLogin}.`, 'success');
      setLogin('');
      overview.reload();
    } catch (err) {
      const cap = capacityError(err);
      if (cap) setCapacity(cap);
      else setFormError(err instanceof Error ? err.message : 'Could not activate the account.');
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmRemove() {
    if (!remove) return;
    setRemoving(true);
    try {
      await portalApi.removeActivation(remove.activationId);
      toast(`Account ${remove.accountLogin} removed. The licence is free to use again.`, 'success');
      setRemove(null);
      overview.reload();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not remove the account.', 'error');
    } finally {
      setRemoving(false);
    }
  }

  const ownsNothing = products.length === 0;

  return (
    <>
      {overview.preview && <PreviewBanner />}
      <PortalHeader
        title="Activation"
        subtitle="Activate your Expert Advisor on a MetaTrader account — one licence runs one account. No password needed."
        actions={
          <Link
            to="/app/bots"
            className="focus-ring inline-flex items-center gap-2 rounded-lg border border-line bg-panel px-4 py-2 text-sm font-semibold text-soft transition-colors hover:bg-sunk"
          >
            <Download className="h-4 w-4" /> Download EA & presets
          </Link>
        }
      />

      {overview.loading ? (
        <LoadingBlock label="Loading your activations…" />
      ) : overview.error ? (
        <ErrorState message={overview.error} onRetry={overview.reload} />
      ) : (
        <div className="space-y-8">
          {/* Activate a new account */}
          <Card className="relative overflow-hidden p-6">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-content-center rounded-xl bg-action/10 text-action">
                <Rocket className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-semibold text-fg">Activate a new account</h2>
                <p className="text-sm text-soft">
                  Enter your MetaTrader account number and choose the product to run on it.
                </p>
              </div>
            </div>

            {ownsNothing ? (
              <div className="mt-6">
                <EmptyState
                  icon={<ShoppingCart className="h-6 w-6" />}
                  title="No licences yet"
                  description="Buy an Expert Advisor from the Store, then come back here to activate it on your trading account."
                  action={
                    <Link
                      to="/app/buy"
                      className="focus-ring inline-flex items-center gap-2 rounded-lg bg-action px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
                    >
                      Go to the Store <ArrowRight className="h-4 w-4" />
                    </Link>
                  }
                />
              </div>
            ) : (
              <form onSubmit={onActivate} className="mt-6 grid gap-5 sm:grid-cols-2">
                <Field label="Account number" htmlFor="account-login">
                  <Input
                    id="account-login"
                    inputMode="numeric"
                    placeholder="e.g. 37196386"
                    value={login}
                    onChange={(e) => setLogin(e.target.value.replace(/[^0-9]/g, ''))}
                    autoComplete="off"
                    required
                  />
                </Field>

                <Field label="Product" htmlFor="product">
                  <Select
                    id="product"
                    value={productSlug}
                    onChange={(e) => setProductSlug(e.target.value)}
                  >
                    {products.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.name} · {p.available > 0 ? `${p.available} available` : 'all in use'}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Account type">
                  <div className="flex gap-2">
                    {(['DEMO', 'REAL'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setAccountType(t)}
                        className={cn(
                          'focus-ring flex-1 rounded-lg border px-4 py-2 text-sm font-semibold capitalize transition-colors',
                          accountType === t
                            ? 'border-action bg-action/10 text-action'
                            : 'border-line bg-panel text-soft hover:bg-sunk',
                        )}
                      >
                        {t.toLowerCase()}
                      </button>
                    ))}
                  </div>
                </Field>

                <div className="flex items-end">
                  <Button type="submit" loading={submitting} className="w-full">
                    <Rocket className="h-4 w-4" /> Activate
                  </Button>
                </div>

                {formError && (
                  <p className="sm:col-span-2 rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">
                    {formError}
                  </p>
                )}

                {capacity && (
                  <div className="sm:col-span-2 rounded-xl border border-warn/30 bg-warn/10 p-4">
                    <div className="flex items-start gap-3">
                      <BadgePercent className="mt-0.5 h-5 w-5 shrink-0 text-warn" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-warn">{capacity.message}</p>
                        {capacity.code === 'NO_LICENCE_AVAILABLE' ? (
                          <Button
                            size="sm"
                            className="mt-3"
                            onClick={() =>
                              setAddon({ slug: capacity.productSlug, name: capacity.productName })
                            }
                          >
                            <ShoppingCart className="h-4 w-4" /> Buy another account ({data.addonDiscountPct}% off)
                          </Button>
                        ) : (
                          <Link
                            to="/app/buy"
                            className="focus-ring mt-3 inline-flex items-center gap-2 rounded-lg bg-action px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                          >
                            Go to the Store <ArrowRight className="h-4 w-4" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <p className="sm:col-span-2 flex items-start gap-2 text-xs text-faint">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  After activating, attach the EA in MetaTrader and enter your licence code once. The broker
                  server is detected automatically — we never ask for your trading password.
                </p>
              </form>
            )}

            {celebrate && (
              <ConnectedCelebration accountLogin={celebrate} onDone={() => setCelebrate(null)} />
            )}
          </Card>

          {/* Currently activated accounts */}
          <div>
            <h2 className="mb-3 text-sm font-semibold text-soft">Currently activated accounts</h2>
            {data.accounts.length === 0 ? (
              <Card className="p-8 text-center text-sm text-soft">
                No accounts activated yet. Use the form above to activate your first one.
              </Card>
            ) : (
              <Card className="overflow-hidden p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-soft">
                        <th className="px-5 py-3">Account</th>
                        <th className="px-5 py-3">Type</th>
                        <th className="px-5 py-3">Product</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3">Activated</th>
                        <th className="px-5 py-3 text-right">Remove</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.accounts.map((a) => (
                        <tr key={a.activationId} className="border-b border-line/70 last:border-0">
                          <td className="px-5 py-3 font-semibold tabular-nums text-fg">#{a.accountLogin}</td>
                          <td className="px-5 py-3 capitalize text-soft">
                            {a.accountType.toLowerCase()}
                          </td>
                          <td className="px-5 py-3 text-soft">{a.productName}</td>
                          <td className="px-5 py-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold',
                                  a.online ? 'bg-good/10 text-good' : 'bg-raise text-soft',
                                )}
                              >
                                <span
                                  className={cn(
                                    'h-2 w-2 rounded-full',
                                    a.online ? 'bg-good' : 'bg-faint',
                                  )}
                                />
                                {a.online ? 'Online' : a.server ? 'Offline' : 'Awaiting EA'}
                              </span>
                              <TrialBadge account={a} />
                            </div>
                          </td>
                          <td className="px-5 py-3 text-soft">{fmtDate(a.activatedAt)}</td>
                          <td className="px-5 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setRemove(a)}
                              aria-label={`Remove account ${a.accountLogin}`}
                              className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded-lg text-faint transition-colors hover:bg-bad/10 hover:text-bad"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Broker upsell */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-panel p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-content-center rounded-xl bg-action/10 text-action">
            <Building2 className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-semibold text-fg">Need a broker account?</h2>
            <p className="mt-1 max-w-lg text-sm text-soft">
              Open one through our recommended broker for low spreads and full setup support.
            </p>
          </div>
        </div>
        <Link
          to="/app/broker"
          className="focus-ring inline-flex items-center gap-2 rounded-lg border border-line bg-panel px-4 py-2 text-sm font-semibold text-soft transition-colors hover:bg-sunk"
        >
          Recommended broker <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <AddonDialog product={addon} discountPct={data.addonDiscountPct} onClose={() => setAddon(null)} />

      <Dialog open={remove !== null} onClose={() => setRemove(null)} title="Remove this account?">
        {remove && (
          <div className="space-y-4">
            <p className="text-sm text-soft">
              This removes account <span className="font-semibold">#{remove.accountLogin}</span> and its
              recorded trades, and frees the {remove.productName} licence so you can activate a different
              account. The EA will stop trading on this account.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setRemove(null)}>
                Cancel
              </Button>
              <Button variant="danger" loading={removing} onClick={confirmRemove}>
                <Trash2 className="h-4 w-4" /> Remove account
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
