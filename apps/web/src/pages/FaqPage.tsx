import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import { Heading } from '@/components/investor/primitives';
import { TELEGRAM_URL } from '@/lib/contact';
import { cn } from '@/lib/utils';
import { useSeo } from '@/lib/useSeo';
import { breadcrumbSchema, faqSchema } from '@/lib/seo';

const groups = [
  {
    title: 'TradeFx Investor',
    faqs: [
      {
        q: 'What is TradeFx Investor?',
        a: 'An Expert Advisor, which is a program that trades for you inside MetaTrader 5. It trades gold (XAUUSD) with 13 strategies built on Smart Money Concepts, Inner Circle Trader and Candle Range Theory, and uses AI to size each trade.',
      },
      {
        q: 'What do I need to run it?',
        a: 'MetaTrader 5, a hedging account at a broker that offers gold, and a computer or VPS that stays on. The ready-made settings start at $1,000.',
      },
      {
        q: 'How do I install it?',
        a: 'Copy the file into MetaTrader 5, drop it on a gold chart and paste your licence code into the settings. The user guide shows each step, and we help on Telegram if you get stuck.',
      },
      {
        q: 'Does it work on MetaTrader 4?',
        a: 'No. Investor is made for MetaTrader 5. TradeFx Infinity runs on both.',
      },
      {
        q: 'How many trades does it take?',
        a: 'Usually a few a day with all 13 strategies on, and fewer if you pick a calmer preset. Some days it takes none.',
      },
      {
        q: 'Can I use it with a prop firm?',
        a: 'Yes, if the firm allows Expert Advisors. Set the daily loss limit and the drawdown stop tighter than the firm’s rules before you start.',
      },
      {
        q: 'Does TradeFx see my trades?',
        a: 'Yes. On a licensed account the bot reports the trades it opens and closes to us, so we can support you and check the licence. It cannot see your password or move your money.',
      },
    ],
  },
  {
    title: 'Results and risk',
    faqs: [
      {
        q: 'Are the results on the site from a live account?',
        a: 'No. They are backtests from the MetaTrader 5 Strategy Tester and are labelled that way. Live results will differ and may be worse.',
      },
      {
        q: 'Can I lose money?',
        a: 'Yes. Gold moves fast and is traded on margin, so you can lose part or all of your deposit. The limits in the bot reduce how much one day can cost. They do not prevent losses.',
      },
      {
        q: 'Do you offer a money-back guarantee?',
        a: 'No. Run the bot in the Strategy Tester and on a demo account first, and decide with your own numbers.',
      },
    ],
  },
  {
    title: 'Price and licence',
    faqs: [
      {
        q: 'How much does it cost?',
        a: 'It is priced per trading account, so we quote for your account size and broker. Send the form and we reply, usually the next business day.',
      },
      {
        q: 'How many accounts can I use?',
        a: 'One licence code works on one trading account. Ask for a quotation for several if you run more.',
      },
      {
        q: 'Who holds my money?',
        a: 'Your broker, in an account in your name. TradeFx never takes deposits and cannot withdraw anything.',
      },
    ],
  },
];

export default function FaqPage() {
  useSeo({
    title: 'Questions about TradeFx Investor and Our Expert Advisors',
    path: '/faq',
    description:
      'How TradeFx Investor works, what you need to run it on MetaTrader 5, what the backtests show and what they do not, and how licences are priced.',
    jsonLd: [
      faqSchema(groups.flatMap((g) => g.faqs)),
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'FAQ', path: '/faq' },
      ]),
    ],
  });

  return (
    <div className="site min-h-screen">
      <SiteHeader />
      <main>
        <section className="border-b border-line">
          <div className="wrap py-16 sm:py-24">
            <h1 className="display text-[2.5rem] sm:text-[3.75rem]">Frequently asked questions</h1>
          </div>
        </section>

        <div className="wrap py-16 sm:py-24">
          {groups.map((g, gi) => (
            <section key={g.title} className={cn('grid gap-5 lg:grid-cols-[5fr_7fr] lg:gap-20', gi > 0 && 'mt-16')}>
              <Heading className="text-[1.75rem] sm:text-[2rem]">{g.title}</Heading>
              <div className="border-t border-line">
                {g.faqs.map((f, i) => (
                  <details key={f.q} open={gi === 0 && i === 0} className="group border-b border-line">
                    <summary className="focus-ring flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                      <span>{f.q}</span>
                      <Plus
                        className="h-5 w-5 shrink-0 text-faint transition-transform duration-200 group-open:rotate-45"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </summary>
                    <p className="pb-6 pr-11 text-base leading-relaxed text-soft">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}

          <div className="mt-16 flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-sunk p-8 sm:p-10">
            <p className="display text-2xl">Something else?</p>
            <div className="flex flex-wrap gap-3">
              <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="btn btn-brand">
                Ask on Telegram
              </a>
              <Link to="/contact" className="btn btn-line">
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
