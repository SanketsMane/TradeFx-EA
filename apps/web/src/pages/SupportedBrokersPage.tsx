import { Link } from 'react-router-dom';
import { ChevronRight, X } from 'lucide-react';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import { Band, Questions, Split } from '@/components/investor/primitives';
import { useSeo } from '@/lib/useSeo';
import { breadcrumbSchema, faqSchema } from '@/lib/seo';

/**
 * Broker compatibility is stated by capability, not by brand.
 *
 * Naming specific brokers as "supported" would imply a relationship we may
 * not have and would go stale the moment a broker changes its account types.
 * What actually determines compatibility is the account's capabilities, so
 * that is what this page lists.
 */
const REQUIREMENTS = [
  {
    need: 'MetaTrader 4 or MetaTrader 5',
    why: 'Our execution layer connects over MetaTrader. A broker with only a proprietary web platform cannot be used.',
    ok: true,
  },
  {
    need: 'A live account (not investor-password only)',
    why: 'The Expert Advisor has to place orders, so a read-only investor password will not work.',
    ok: true,
  },
  {
    need: 'Automated trading permitted',
    why: 'A handful of brokers restrict algorithmic trading or scalping in their terms. Check before you buy.',
    ok: true,
  },
  {
    need: 'Hedging enabled, for TradeFx Investor and Heddge',
    why: 'Both can hold a buy and a sell at once. A netting account closes one against the other, so neither can run there.',
    ok: true,
  },
  {
    need: 'Raw-spread or ECN — recommended for Scalper',
    why: 'Scalping edges are small. On a wide-spread standard account the spread eats the edge.',
    ok: true,
  },
];

const WONT_WORK = [
  'Brokers with no MetaTrader access (proprietary platforms only)',
  'Demo-only accounts, if you want the bot trading real money',
  'Accounts where the broker forbids automated trading in its terms',
  'Netting-only MT5 accounts, for TradeFx Investor and Heddge',
];

const FAQS = [
  {
    q: 'Which brokers work with TradeFx Expert Advisors?',
    a: 'Any broker offering a live MetaTrader 4 or MetaTrader 5 account where automated trading is permitted. That covers the large majority of retail forex brokers. We check your specific account automatically when you connect it, and tell you before anything starts trading if something is wrong.',
  },
  {
    q: 'Can I keep my existing broker?',
    a: 'Usually, yes. Most customers keep the account they already trade on. Send us your broker and account type with your quotation request and we will confirm compatibility before you buy.',
  },
  {
    q: 'How do I know if my MT5 account is hedging or netting?',
    a: 'Your broker states it when you open the account, and it is shown in the MetaTrader terminal under account properties. Heddge is checked when you link the account, and Investor stops and says so on the chart if the account is netting.',
  },
  {
    q: 'Do I need a VPS?',
    a: 'For TradeFx Investor, usually yes: it runs in your own MetaTrader 5, which has to stay open. Scalper, Infinity and Heddge run on our infrastructure, not in a terminal on your machine. For those three there is nothing to rent or leave switched on.',
  },
  {
    q: 'Does TradeFx hold my money?',
    a: 'No. The broker account is in your name and under your control. We place trades on it; we cannot deposit or withdraw. You can stop the Expert Advisor or withdraw your funds at any time.',
  },
  {
    q: 'What happens if I switch brokers?',
    a: 'Disconnect the old trading account in your dashboard and connect the new one with the same licence code. One licence covers one trading account at a time, not one broker forever.',
  },
];

export default function SupportedBrokersPage() {
  useSeo({
    title: 'Supported Brokers — MT4 and MT5 Compatibility',
    path: '/supported-brokers',
    description:
      'TradeFx Expert Advisors work with any live MetaTrader 4 or MT5 account where automated trading is permitted. Check hedging, spread type and account requirements before you buy.',
    jsonLd: [
      faqSchema(FAQS),
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Supported brokers', path: '/supported-brokers' },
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
          <li aria-current="page" className="font-medium text-fg">
            Supported brokers
          </li>
        </ol>
      </nav>

      <section className="border-b border-line">
        <div className="wrap py-14 sm:py-20">
          <h1 className="display max-w-4xl text-[2.5rem] sm:text-[3.75rem]">Will it work with my broker?</h1>
          <div className="mt-6 max-w-[65ch] space-y-4 text-lg leading-relaxed text-soft">
            <p>
              Almost certainly. TradeFx Expert Advisors run on any live MetaTrader 4 or MetaTrader 5
              account where the broker permits automated trading, which is the large majority of
              retail forex brokers.
            </p>
            <p>
              We list requirements by capability rather than by brand name. Brokers change their
              account types, and a list of logos would be out of date within a quarter. What decides
              whether an Expert Advisor can run is what your account can do.
            </p>
          </div>
        </div>
      </section>

      <Band>
        <Split title="What your account needs">
          <dl className="divide-y divide-line border-y border-line">
            {REQUIREMENTS.map((r) => (
              <div key={r.need} className="py-5">
                <dt className="text-lg font-semibold">{r.need}</dt>
                <dd className="mt-1 leading-relaxed text-soft">{r.why}</dd>
              </div>
            ))}
          </dl>
        </Split>
      </Band>

      <Band sunk>
        <Split title="What will not work">
          <ul className="divide-y divide-line border-y border-line">
            {WONT_WORK.map((w) => (
              <li key={w} className="flex gap-3 py-4">
                <X className="mt-1 h-4 w-4 shrink-0 text-bad" strokeWidth={1.75} aria-hidden="true" />
                <span>{w}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 rounded-2xl bg-warn/10 p-6">
            <h3 className="font-semibold">We check before anything trades</h3>
            <p className="mt-1.5 leading-relaxed text-soft">
              When you connect an account we verify the platform, the account type and whether
              hedging is available. If something is incompatible you are told at that point, not
              after a trade has failed.
            </p>
          </div>
        </Split>
      </Band>

      <Band>
        <Questions title="Broker questions" items={FAQS} />
      </Band>

      <Band sunk>
        <Split title="Send us your broker and we will confirm">
          <p className="text-lg leading-relaxed text-soft">
            Include your broker and account type with a quotation request. We check compatibility
            before you buy anything.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/quote" className="btn btn-brand">
              Request a quotation
            </Link>
            <Link to="/products/compare" className="btn btn-line">
              Compare the Expert Advisors
            </Link>
          </div>
        </Split>
      </Band>

      <SiteFooter />
    </div>
  );
}
