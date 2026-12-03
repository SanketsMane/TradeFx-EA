import { Link } from 'react-router-dom';
import { Building2, FileText, KeyRound, LineChart, Link2, UserPlus } from 'lucide-react';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import { Band, Questions, Split } from '@/components/investor/primitives';
import { useSeo } from '@/lib/useSeo';
import { breadcrumbSchema, faqSchema } from '@/lib/seo';

const steps = [
  {
    icon: UserPlus,
    title: 'Create your account',
    body: 'Register with your email. That gets you the dashboard, where everything below happens.',
  },
  {
    icon: FileText,
    title: 'Request a quotation',
    body: 'Pick the Expert Advisor you want and send us your account size and broker. We quote per account, so the figure comes back from an advisor rather than a price list.',
  },
  {
    icon: Building2,
    title: 'Open a broker account',
    body: 'Already trading? Use the account you have. If not, open one through the link in your dashboard — it takes a few minutes and we can support it directly.',
  },
  {
    icon: KeyRound,
    title: 'Get your licence code',
    body: 'Once your purchase is confirmed we issue a nine-character licence code, one per trading account. It appears in your dashboard and you can copy it from there.',
  },
  {
    icon: Link2,
    title: 'Link your MT4 or MT5 account',
    body: 'For Scalper, Infinity and Heddge, enter the code with your MetaTrader login and server and we attach the Expert Advisor. For TradeFx Investor, paste the code into the settings in your own MetaTrader 5.',
  },
  {
    icon: LineChart,
    title: 'Watch it work',
    body: 'Your dashboard shows the active Expert Advisor, daily return, running profit and loss, and a full statement of every trade it has placed.',
  },
];

const faqs = [
  {
    q: 'Do I need to leave my computer on?',
    a: 'For Scalper, Infinity and Heddge, no. They run on our infrastructure and keep trading with your machine off. TradeFx Investor runs in your own MetaTrader 5, so keep that open on a computer or a VPS.',
  },
  {
    q: 'Can I use my existing broker?',
    a: 'Usually, yes — anything offering MT4 or MT5 will work. TradeFx Investor and Heddge are the exceptions: they need an MT5 account with hedging enabled, which some brokers do not offer. Send us your broker when you request a quote and we will confirm.',
  },
  {
    q: 'What exactly is a licence code?',
    a: 'A nine-character code, letters and numbers, issued per trading account. It is what ties your MetaTrader account to the Expert Advisor you bought. One code, one account.',
  },
  {
    q: 'Can I run more than one Expert Advisor?',
    a: 'Yes, though we would normally put each on its own account so the results stay readable. Each one needs its own licence.',
  },
  {
    q: 'Do you take my money or trade on my behalf?',
    a: 'Neither. Your funds stay with your broker in your own account, in your name. We supply the software that places the trades. You can withdraw or stop at any time.',
  },
  {
    q: 'Why is there no price on the site?',
    a: 'Because the right figure depends on the Expert Advisor, your account size and how many accounts you are running. Request a quote and an advisor sends you a number.',
  },
];

export default function HowItWorksPage() {
  useSeo({
    title: 'How TradeFx Expert Advisors Work',
    path: '/how-it-works',
    description:
      'From sign-up to your first automated trade in six steps. Keep your own broker account and funds; TradeFx supplies the Expert Advisor and helps you set it up.',
    jsonLd: [
      faqSchema(faqs),
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'How it works', path: '/how-it-works' },
      ]),
    ],
  });

  return (
    <div className="site min-h-screen">
      <SiteHeader />

      <section className="border-b border-line">
        <div className="wrap py-16 sm:py-24">
          <h1 className="max-w-3xl display text-[2.5rem] sm:text-[3.75rem]">
            From sign-up to your first automated trade
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-soft">
            Six steps. You keep your own broker account and your own funds throughout.
          </p>
        </div>
      </section>

      <ol className="wrap divide-y divide-line pb-8">
        {steps.map((s, i) => (
          <li key={s.title} className="grid gap-x-20 gap-y-3 py-10 lg:grid-cols-[5fr_7fr]">
            <div className="flex items-baseline gap-5">
              <span className="figure w-8 text-[1.75rem] text-faint">{i + 1}</span>
              <h2 className="display text-2xl">{s.title}</h2>
            </div>
            <p className="text-lg leading-relaxed text-soft">{s.body}</p>
          </li>
        ))}
      </ol>

      <Band sunk>
        <Questions title="Questions we get asked" items={faqs} />
      </Band>

      <Band>
        <Split title="Ready when you are">
          <p className="text-lg leading-relaxed text-soft">
            Create an account to see the dashboard, or send us a quote request and we will come back
            with a figure and a recommendation.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="btn btn-brand">
              Create an account
            </Link>
            <Link to="/quote" className="btn btn-line">
              Request a quotation
            </Link>
          </div>
        </Split>
      </Band>

      <SiteFooter />
    </div>
  );
}
