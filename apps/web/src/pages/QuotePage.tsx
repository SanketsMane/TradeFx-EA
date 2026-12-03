import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, Check } from 'lucide-react';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import { products, services } from '@/lib/catalog';
import { quotesApi } from '@/lib/api';
import { trackLead } from '@/lib/analytics';
import { Band, Questions, Split } from '@/components/investor/primitives';
import { useSeo } from '@/lib/useSeo';
import { faqSchema } from '@/lib/seo';

const FIELD = 'field';

const ACCOUNT_SIZES = [
  'Under $1,000',
  '$1,000 – $5,000',
  '$5,000 – $25,000',
  '$25,000 – $100,000',
  'Over $100,000',
];

/** Answers the questions that stop people submitting the form. */
const FAQS = [
  {
    q: 'Why is there no price list?',
    a: 'Because the right figure depends on which Expert Advisor you want, the size of the account it will run on and how many accounts you are licensing. A single published number would be wrong for most people who read it. An advisor reads your request and replies with a figure for your situation.',
  },
  {
    q: 'How long until I hear back?',
    a: 'Normally within one business day. Requests that arrive over a weekend are answered on Monday.',
  },
  {
    q: 'Am I committing to anything?',
    a: 'No. This is a request for a price, not an order. Nothing is charged, no payment details are taken on this form, and nothing starts trading until you have agreed a price and confirmed a purchase.',
  },
  {
    q: 'What happens after I accept a quote?',
    a: 'We issue a nine-character licence code to your account and email it to you. You connect your MT4 or MT5 account with that code, we verify it, and the Expert Advisor starts trading.',
  },
  {
    q: 'What if I am not sure which Expert Advisor I need?',
    a: 'Say so in the message. Tell us your account size, your broker and how much drawdown you are willing to sit through, and the reply will include a recommendation as well as a price.',
  },
  {
    q: 'Do you quote for development work too?',
    a: 'Yes. Pick the relevant service instead of an Expert Advisor and describe the project. Development quotes usually need a short conversation first, so expect a reply asking a few questions before a number.',
  },
];

export default function QuotePage() {
  useSeo({
    title: 'Request a Quotation',
    path: '/quote',
    description:
      'Tell us which Expert Advisor you want and a little about your account. We price per trading account, so an advisor replies with a figure — usually within one business day.',
    jsonLd: faqSchema(FAQS),
  });
  const [params] = useSearchParams();

  /*
   * Deep links from a product or service card pre-select the subject. The slug
   * is checked against the catalogue first: a stale or mistyped link would
   * otherwise sit in state unseen — the select shows nothing matching it — and
   * the API would reject the submission with a message about a field the
   * visitor never filled in.
   */
  const [productSlug, setProductSlug] = useState(() =>
    products.some((p) => p.slug === params.get('product')) ? params.get('product')! : '',
  );
  const [serviceSlug, setServiceSlug] = useState(() =>
    services.some((s) => s.slug === params.get('service')) ? params.get('service')! : '',
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [broker, setBroker] = useState('');
  const [accountSize, setAccountSize] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!productSlug && !serviceSlug) {
      setError('Choose the Expert Advisor or service you would like quoted.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await quotesApi.submit({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        productSlug: productSlug || undefined,
        serviceSlug: serviceSlug || undefined,
        broker: broker.trim() || undefined,
        accountSize: accountSize || undefined,
        message: message.trim(),
      });
      setReference(res.reference);
      trackLead({ productSlug: productSlug || undefined, serviceSlug: serviceSlug || undefined });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'We could not send that just now. Please try again in a moment.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (reference) {
    return (
      <div className="site min-h-screen">
        <SiteHeader />
        <section className="wrap max-w-xl py-24 text-center">
          <div className="mx-auto grid h-14 w-14 place-content-center rounded-full bg-good/10 text-good">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="mt-5 display text-[1.75rem] sm:text-[2rem]">
            Request received
          </h1>
          <p className="mt-3 text-soft">
            <span>Your reference is </span>
            <span className="font-mono font-semibold text-fg">{reference}</span>
            <span>
              . An advisor will review it and send you a price by email, normally within one
              business day.
            </span>
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/products"
              className="btn btn-line"
            >
              Back to Expert Advisors
            </Link>
            <Link
              to="/register"
              className="btn btn-brand"
            >
              Create an account
            </Link>
          </div>
        </section>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="site min-h-screen">
      <SiteHeader />

      <section className="wrap py-12 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[5fr_7fr] lg:gap-20">
          <div>
            <h1 className="display text-[2.25rem] sm:text-[3rem]">
              Request a quotation
            </h1>
            <p className="mt-4 text-base leading-relaxed text-soft">
              We price per account rather than from a list, because the right figure depends on
              which Expert Advisor you want, the size of the account and how many you are running.
            </p>

            <ul className="mt-8 space-y-4">
              {[
                'An advisor reads every request personally.',
                'You get a price by email, normally within one business day.',
                'No payment details are taken on this form.',
              ].map((t) => (
                <li key={t} className="flex gap-3">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-faint" strokeWidth={1.75} aria-hidden="true" />
                  <span className="text-base leading-relaxed text-soft">{t}</span>
                </li>
              ))}
            </ul>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-line bg-panel p-6 sm:p-8"
          >
            <fieldset disabled={submitting} className="space-y-4">
              <div>
                <label htmlFor="q-product" className="mb-1.5 block text-sm font-medium text-soft">
                  Expert Advisor
                </label>
                <select
                  id="q-product"
                  value={productSlug}
                  onChange={(e) => {
                    setProductSlug(e.target.value);
                    if (e.target.value) setServiceSlug('');
                  }}
                  className={FIELD}
                >
                  <option value="">Select an Expert Advisor…</option>
                  {products.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="q-service" className="mb-1.5 block text-sm font-medium text-soft">
                  …or a service
                </label>
                <select
                  id="q-service"
                  value={serviceSlug}
                  onChange={(e) => {
                    setServiceSlug(e.target.value);
                    if (e.target.value) setProductSlug('');
                  }}
                  className={FIELD}
                >
                  <option value="">Select a service…</option>
                  {services.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="q-name" className="mb-1.5 block text-sm font-medium text-soft">
                    Full name
                  </label>
                  <input
                    id="q-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    autoComplete="name"
                    className={FIELD}
                  />
                </div>
                <div>
                  <label htmlFor="q-email" className="mb-1.5 block text-sm font-medium text-soft">
                    Email
                  </label>
                  <input
                    id="q-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    className={FIELD}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="q-phone" className="mb-1.5 block text-sm font-medium text-soft">
                    Phone <span className="text-faint">(optional)</span>
                  </label>
                  <input
                    id="q-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                    className={FIELD}
                  />
                </div>
                <div>
                  <label htmlFor="q-broker" className="mb-1.5 block text-sm font-medium text-soft">
                    Your broker <span className="text-faint">(optional)</span>
                  </label>
                  <input
                    id="q-broker"
                    value={broker}
                    onChange={(e) => setBroker(e.target.value)}
                    placeholder="e.g. Exness, IC Markets"
                    className={FIELD}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="q-size" className="mb-1.5 block text-sm font-medium text-soft">
                  Account size <span className="text-faint">(optional)</span>
                </label>
                <select
                  id="q-size"
                  value={accountSize}
                  onChange={(e) => setAccountSize(e.target.value)}
                  className={FIELD}
                >
                  <option value="">Prefer not to say</option>
                  {ACCOUNT_SIZES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="q-message" className="mb-1.5 block text-sm font-medium text-soft">
                  Anything else we should know?
                </label>
                <textarea
                  id="q-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                  required
                  placeholder="Tell us how you trade today and what you want the Expert Advisor to do."
                  className="field py-3"
                />
              </div>
            </fieldset>

            {error && (
              <div
                role="alert"
                className="mt-4 flex gap-2.5 rounded-lg border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-brand mt-5 w-full disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Sending…
                </>
              ) : (
                'Send request'
              )}
            </button>

            <p className="mt-3 text-center text-[0.8125rem] text-faint">
              We use your details only to answer this enquiry.
            </p>
          </form>
        </div>
      </section>

      {/* Everything below exists because "why no price?" is the objection that
          stops people submitting the form. */}
      <Band sunk>
        <Split title="How our pricing works">
          <div className="space-y-4 text-lg leading-relaxed text-soft">
            <p>
              Expert Advisors are licensed per trading account. One licence covers one MetaTrader
              account, and the code is tied to it when you connect.
            </p>
            <p>
              What changes the figure is which Expert Advisor you want, the size of the account it
              will run on, and how many accounts you are licensing at once. That is why there is no
              price list — a single published number would be wrong for most of the people reading
              it, and we would rather quote you honestly than anchor you to a figure that does not
              apply.
            </p>
            <p>
              Nothing on this page takes payment details, and nothing you send here is an order. If
              the figure does not suit you, that is the end of it.
            </p>
          </div>
        </Split>
        <div className="mt-20">
          <Questions title="Before you ask" items={FAQS} />

          <p className="mt-8 text-sm text-soft">
            <span>Not sure which one fits? </span>
            <Link to="/products/compare" className="link">
              Compare the four Expert Advisors
            </Link>
            <span> or check </span>
            <Link to="/supported-brokers" className="link">
              whether your broker is supported
            </Link>
            <span>.</span>
          </p>
        </div>
      </Band>

      <SiteFooter />
    </div>
  );
}
