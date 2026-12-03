import { Link } from 'react-router-dom';
import { Check, ChevronRight } from 'lucide-react';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import { products } from '@/lib/catalog';
import { Band, Questions, Split } from '@/components/investor/primitives';
import { useSeo } from '@/lib/useSeo';
import { breadcrumbSchema, faqSchema, itemListSchema } from '@/lib/seo';
import { cn } from '@/lib/utils';

const RISK_TONE: Record<string, string> = {
  Lower: 'bg-good/10 text-good ring-good/40',
  Moderate: 'bg-warn/10 text-warn ring-warn/40',
  Higher: 'bg-bad/10 text-bad ring-bad/40',
};

const ROWS: { label: string; get: (p: (typeof products)[number]) => string }[] = [
  { label: 'Strategy', get: (p) => p.strategy },
  { label: 'Markets', get: (p) => p.markets },
  { label: 'Platform', get: (p) => p.platform },
  { label: 'Trade frequency', get: (p) => p.compare.frequency },
  { label: 'Typical horizon', get: (p) => p.compare.horizon },
  { label: 'Risk controls', get: () => 'A stop loss and a take profit on every trade' },
  { label: 'Account needed', get: (p) => p.compare.accountType },
  { label: 'Best for', get: (p) => p.compare.bestFor },
];

const FAQS = [
  {
    q: 'Which TradeFx Expert Advisor should I start with?',
    a: 'Infinity, in most cases. It works a fixed basket of four currency pairs and sets risk as a share of your balance rather than a lot size, so it can start deliberately low while you get used to how an Expert Advisor behaves on your own account.',
  },
  {
    q: 'Can I run more than one Expert Advisor at the same time?',
    a: 'Yes, though we would normally put each on its own trading account so the results stay readable. Each Expert Advisor needs its own 9-character licence, and one licence covers one account.',
  },
  {
    q: 'What is the difference between Scalper and Heddge?',
    a: 'Scalper takes a direction and exits quickly, several times a session. Heddge holds both sides of a market at once and closes the pair on a combined target. Scalper aims for frequent small wins; Heddge aims for a flatter equity curve through volatility.',
  },
  {
    q: 'Do any of them need a special broker account?',
    a: 'Two of them do. Heddge needs an MT5 account with hedging enabled, because a netting account cannot hold both sides at once. Scalper works best on a raw-spread or ECN account, since wide spreads erode a scalping edge. Investor needs MT5 with hedging enabled too, and Infinity runs on a standard MT4 or MT5 account.',
  },
  {
    q: 'How much do the Expert Advisors cost?',
    a: 'They are priced per trading account rather than from a price list, because the right figure depends on which Expert Advisor you want, your account size and how many accounts you run. Request a quotation and an advisor replies with a figure.',
  },
];

export default function CompareProductsPage() {
  useSeo({
    title: 'Compare TradeFx Expert Advisors — Scalper vs Infinity vs Investor vs Heddge',
    path: '/products/compare',
    description:
      'Side-by-side comparison of the four TradeFx Expert Advisors: strategy, markets, trade frequency, risk profile and the broker account each one needs. Pick the right EA for how you trade.',
    jsonLd: [
      itemListSchema(products.map((p) => ({ name: p.name, path: `/products/${p.slug}` }))),
      faqSchema(FAQS),
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Expert Advisors', path: '/products' },
        { name: 'Compare', path: '/products/compare' },
      ]),
    ],
  });

  return (
    <div className="site min-h-screen">
      <SiteHeader />

      <nav aria-label="Breadcrumb" className="border-b border-line bg-sunk">
        <ol className="wrap flex items-center gap-1.5 py-3 text-sm">
          <li>
            <Link to="/" className="text-faint hover:text-fg">
              Home
            </Link>
          </li>
          <ChevronRight className="h-3.5 w-3.5 text-faint" />
          <li>
            <Link to="/products" className="text-faint hover:text-fg">
              Expert Advisors
            </Link>
          </li>
          <ChevronRight className="h-3.5 w-3.5 text-faint" />
          <li aria-current="page" className="font-medium text-fg">
            Compare
          </li>
        </ol>
      </nav>

      <section className="wrap py-12 sm:py-16">
        <h1 className="max-w-3xl display text-[2.5rem] sm:text-[3.75rem]">
          Which Expert Advisor is right for you?
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-soft">
          All four are licensed per trading account. Investor runs in your own MetaTrader 5, and the
          other three run on our infrastructure. What differs is how often they trade, how much movement you have to sit through,
          and what kind of broker account they need.
        </p>
        <p className="mt-4 max-w-2xl rounded-2xl border border-warn/40 bg-warn/10 px-4 py-3 text-sm leading-relaxed text-fg">
          Every Expert Advisor here opens each position with a stop loss and a take profit, so no
          trade is left to run unbounded. That is not the same as safety: the risk labels below are
          relative to each other rather than a promise, all of these trade on margin, and a gap or
          fast market can carry a price past a stop. You can lose money, including more than your
          deposit.
        </p>
      </section>

      {/* ---------------- Comparison table ---------------- */}
      <section className="wrap pb-14">
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[51.25rem] text-sm">
            <caption className="sr-only">
              Comparison of TradeFx Scalper, Infinity, Investor and Heddge Expert Advisors
            </caption>
            <thead>
              <tr className="border-b border-line bg-sunk">
                <th scope="col" className="w-40 px-4 py-4 text-left text-[0.8125rem] font-semibold text-faint">
                  &nbsp;
                </th>
                {products.map((p) => (
                  <th key={p.slug} scope="col" className="px-4 py-4 text-left align-top">
                    <img
                      src={p.cardImage}
                      alt={`${p.name} Expert Advisor`}
                      width={p.cardSize.w}
                      height={p.cardSize.h}
                      loading="lazy"
                      className="mb-3 h-24 w-auto object-contain"
                    />
                    <Link
                      to={`/products/${p.slug}`}
                      className="block text-base font-semibold text-fg hover:text-fg"
                    >
                      {p.name}
                    </Link>
                    <span className="mt-1 block text-[0.8125rem] font-normal text-faint">{p.tagline}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr>
                <th scope="row" className="bg-sunk px-4 py-3 text-left font-medium text-soft">
                  Relative risk
                </th>
                {products.map((p) => (
                  <td key={p.slug} className="px-4 py-3">
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[0.8125rem] font-semibold ring-1',
                        RISK_TONE[p.compare.risk],
                      )}
                    >
                      {p.compare.risk}
                    </span>
                  </td>
                ))}
              </tr>
              {ROWS.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="bg-sunk px-4 py-3 text-left font-medium text-soft">
                    {row.label}
                  </th>
                  {products.map((p) => (
                    <td key={p.slug} className="px-4 py-3 align-top text-fg">
                      {row.get(p)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <th scope="row" className="bg-sunk px-4 py-3 text-left font-medium text-soft">
                  Built in
                </th>
                {products.map((p) => (
                  <td key={p.slug} className="px-4 py-3 align-top">
                    <ul className="space-y-1">
                      {p.highlights.map((h) => (
                        <li key={h} className="flex gap-1.5 text-[0.8125rem] text-soft">
                          <Check className="mt-0.5 h-3 w-3 shrink-0 text-action-text" strokeWidth={3} />
                          {h}
                        </li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="bg-sunk px-4 py-3" />
                {products.map((p) => (
                  <td key={p.slug} className="px-4 py-4">
                    <Link
                      to={`/quote?product=${p.slug}`}
                      className="btn btn-brand btn-sm"
                    >
                      Get a quote
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ---------------- Written guidance ---------------- */}
      <Band sunk>
        <Split title="Choosing between them">
          <div className="space-y-5 text-lg leading-relaxed text-soft">
            <p>
              <strong className="text-fg">Start with Infinity</strong> if this is your first
              Expert Advisor. It works four currency pairs rather than one instrument, and risk is
              set as a share of your balance rather than a lot size — so it can begin deliberately
              low while you watch how an Expert Advisor behaves on your own account.
            </p>
            <p>
              <strong className="text-fg">Choose Scalper</strong> if you want the account
              working intraday and you are comfortable with a busy trade log. It trades gold and
              nothing else, and it needs a raw-spread or ECN account — on a wide-spread account the
              edge disappears into the spread.
            </p>
            <p>
              <strong className="text-fg">Choose Investor</strong> if you want gold traded
              with SMC, ICT and CRT. It runs 13 strategies in your own MetaTrader 5 with AI position
              sizing, and everything it does shows on your chart. The terminal has to stay open, so
              plan for a VPS or a computer that stays on.
            </p>
            <p>
              <strong className="text-fg">Choose Heddge</strong> if protecting capital through
              volatile conditions matters more to you than catching a single big directional move.
              It holds both sides of a market and closes the pair on a combined target. It needs an
              MT5 account with hedging enabled — check this before you buy, because netting
              accounts cannot run it.
            </p>
          </div>
        </Split>
      </Band>

      {/* ---------------- FAQ ---------------- */}
      <section className="wrap py-20 sm:py-28">
        <Questions title="Common questions" items={FAQS} />

        <div className="mt-16 flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-sunk p-8 sm:p-10">
          <div className="max-w-xl">
            <h2 className="display text-2xl">Still not sure?</h2>
            <p className="mt-2 leading-relaxed text-soft">
              Tell us your account size, your broker and how much drawdown you are willing to sit
              through. We will tell you which one to start with.
            </p>
          </div>
          <Link to="/quote" className="btn btn-brand">
            Ask an advisor
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
