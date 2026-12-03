import { Link } from 'react-router-dom';
import { Mail, MessageCircle, Send } from 'lucide-react';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import { Questions } from '@/components/investor/primitives';
import { useSeo } from '@/lib/useSeo';
import { breadcrumbSchema, faqSchema } from '@/lib/seo';
import { TELEGRAM_URL } from '@/lib/contact';

/**
 * Contact details are placeholders until the real ones are supplied — they are
 * gathered here so there is one place to change them.
 */
const CONTACT = {
  email: 'support@tradefx.com',
  telegram: TELEGRAM_URL,
  hours: 'Monday to Friday, 09:00–18:00 GMT',
};

const channels = [
  {
    icon: Mail,
    title: 'Email',
    body: 'For quotes, licences and account questions.',
    action: CONTACT.email,
    href: `mailto:${CONTACT.email}`,
  },
  {
    icon: Send,
    title: 'Telegram',
    body: 'The quickest way to reach us during market hours.',
    action: 'Message us on Telegram',
    href: CONTACT.telegram,
  },
  {
    icon: MessageCircle,
    title: 'Existing customer?',
    body: 'Raise it from inside your dashboard and we will have your account details to hand.',
    action: 'Go to my dashboard',
    href: '/app',
  },
];

/** What people actually write in, ordered by how often. */
const FAQS = [
  {
    q: 'How quickly do you reply?',
    a: 'Telegram is usually answered within the hour during market hours. Email is answered the same business day, and by Monday for anything that arrives over a weekend.',
  },
  {
    q: 'I am an existing customer and something has stopped trading.',
    a: 'Message us on Telegram with your licence code and the account it runs on. That is the fastest route, because we can look at the account straight away rather than asking for details by email.',
  },
  {
    q: 'Can you tell me whether my broker will work before I buy?',
    a: 'Yes, and we would rather you asked. Send us the broker and the account type. Most MT4 and MT5 accounts work; the exceptions are TradeFx Investor and Heddge, which need MT5 with hedging enabled.',
  },
  {
    q: 'Do you offer phone support?',
    a: 'Not as a general channel. Trading questions are easier to answer with the account in front of us, so almost everything is handled over Telegram or email. For development projects we will happily arrange a call.',
  },
  {
    q: 'Can I visit an office?',
    a: 'We work remotely and do not run a walk-in office. Everything from a quotation to a full development project is handled online.',
  },
];

export default function ContactPage() {
  useSeo({
    title: 'Contact TradeFx',
    path: '/contact',
    description:
      'Questions about which Expert Advisor suits your account, whether your broker is supported, or a project you want built. Reach TradeFx by email or Telegram.',
    jsonLd: [
      faqSchema(FAQS),
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Contact', path: '/contact' },
      ]),
    ],
  });

  return (
    <div className="site min-h-screen">
      <SiteHeader />

      <section className="border-b border-line">
        <div className="wrap py-16 sm:py-24">
          <h1 className="display text-[2.5rem] sm:text-[3.75rem]">
            Talk to us
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-soft">
            Questions about which Expert Advisor suits your account, whether your broker is
            supported, or a project you want built — all of it goes to the same people.
          </p>
          <p className="mt-5 text-soft">{CONTACT.hours}</p>
        </div>
      </section>

      <section className="wrap py-16 sm:py-20">
        <div className="grid gap-6 sm:grid-cols-3">
          {channels.map((c) => {
            const internal = c.href.startsWith('/');
            const inner = (
              <>
                <h2 className="display text-2xl">{c.title}</h2>
                <p className="mt-1.5 flex-1 text-base leading-relaxed text-soft">{c.body}</p>
                <span className="mt-6 font-medium text-action-text underline decoration-1 underline-offset-4">{c.action}</span>
              </>
            );
            const className =
              'focus-ring flex flex-col rounded-2xl border border-line bg-panel p-7 transition-colors hover:border-fg/40';
            return internal ? (
              <Link key={c.title} to={c.href} className={className}>
                {inner}
              </Link>
            ) : (
              <a
                key={c.title}
                href={c.href}
                target={c.href.startsWith('http') ? '_blank' : undefined}
                rel={c.href.startsWith('http') ? 'noreferrer' : undefined}
                className={className}
              >
                {inner}
              </a>
            );
          })}
        </div>

        <div className="mt-20 grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="display text-[1.75rem] sm:text-[2rem]">
              What to include
            </h2>
            <p className="mt-3 text-base leading-relaxed text-soft">
              The more of this you send first time, the fewer rounds it takes to get you a real
              answer.
            </p>
            <ul className="mt-4 space-y-2.5">
              {[
                'Which Expert Advisor or service you are asking about',
                'Your broker and the account type, if you already trade',
                'Roughly what size account it would run on',
                'Your licence code, if you are an existing customer',
              ].map((x) => (
                <li key={x} className="flex gap-2.5 text-base leading-relaxed text-soft">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-action" />
                  {x}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="display text-[1.75rem] sm:text-[2rem]">
              What we cannot help with
            </h2>
            <p className="mt-3 text-base leading-relaxed text-soft">
              Saying this up front saves everyone a round of email.
            </p>
            <ul className="mt-4 space-y-2.5">
              {[
                'Investment advice, or telling you what to trade — we supply software, not advice',
                'Managing your money; your funds stay with your broker, in your name',
                'Predictions of what an Expert Advisor will return',
                'Legal or tax questions about trading in your jurisdiction',
              ].map((x) => (
                <li key={x} className="flex gap-2.5 text-base leading-relaxed text-soft">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-faint" />
                  {x}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-20">
          <Questions title="Common questions" items={FAQS} />
        </div>

        <div className="mt-20 flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-sunk p-8 sm:p-10">
          <div className="max-w-xl">
            <h2 className="display text-2xl">After a price rather than a conversation?</h2>
            <p className="mt-2 leading-relaxed text-soft">
              The quote form asks the handful of questions we would otherwise ask you by email, so the
              first reply you get already has a figure in it.
            </p>
          </div>
          <Link to="/quote" className="btn btn-brand">
            Request a quotation
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
