import { Link } from 'react-router-dom';
import { Send } from 'lucide-react';
import { productBySlug, products, services } from '@/lib/catalog';
import { TELEGRAM_URL } from '@/lib/contact';
import FloatingTelegram from './FloatingTelegram';
import Mql5Badge from './Mql5Badge';
import Logo from './Logo';

const mql5Url = productBySlug('investor')?.mql5Url;

const columns = [
  {
    title: 'Expert Advisors',
    links: [
      ...products.map((p) => ({ to: `/products/${p.slug}`, label: p.name })),
      { to: '/products/compare', label: 'Compare all four' },
    ],
  },
  { title: 'Services', links: services.map((s) => ({ to: `/services/${s.slug}`, label: s.name })) },
  {
    title: 'Help',
    links: [
      { to: '/how-it-works', label: 'How it works' },
      { to: '/forex-vps', label: 'Forex VPS' },
      { to: '/supported-brokers', label: 'Brokers' },
      { to: '/guides', label: 'Guides' },
      { to: '/blog', label: 'Blog' },
      { to: '/faq', label: 'FAQ' },
    ],
  },
  {
    title: 'TradeFx',
    links: [
      { to: '/contact', label: 'Contact us' },
      { to: '/quote', label: 'Request a quotation' },
      { to: '/login', label: 'Member login' },
      { to: '/register', label: 'Create an account' },
    ],
  },
];

/**
 * Public footer. The risk disclosure is not decoration: we market leveraged
 * products and publish simulated results, so it belongs on every public page.
 */
export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-sunk text-fg">
      <div className="wrap grid gap-10 py-14 lg:grid-cols-[1fr_3fr]">
        <div>
          <Logo />
          <a
            href={TELEGRAM_URL}
            target="_blank"
            rel="noreferrer"
            className="focus-ring mt-5 inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-medium text-soft transition-colors hover:text-fg"
          >
            <Send className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>TradeFx on Telegram</span>
          </a>
          {mql5Url && <Mql5Badge href={mql5Url} compact className="mt-5" />}
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
          {columns.map((c) => (
            <div key={c.title}>
              <p className="text-sm font-semibold">{c.title}</p>
              <ul className="mt-2">
                {c.links.map((l) => (
                  <li key={l.to}>
                    <Link
                      to={l.to}
                      className="focus-ring inline-block rounded-md py-1.5 text-sm leading-snug text-soft transition-colors hover:text-fg"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="wrap space-y-4 border-t border-line py-8 text-[0.8125rem] leading-relaxed text-faint">
        <p className="text-sm text-soft">{`© ${year} TradeFx. All rights reserved.`}</p>
        <p>
          <strong className="font-semibold text-soft">Risk warning. </strong>
          <span>
            Trading gold, foreign exchange and CFDs on margin carries a high level of risk and may
            not suit every investor. Leverage works against you as well as for you, and you can lose
            some or all of your deposit, or more than it. An automated strategy does not remove that
            risk. Only trade with money you can afford to lose, and take independent financial
            advice if you are unsure.
          </span>
        </p>
        <p>
          <strong className="font-semibold text-soft">Simulated results. </strong>
          <span>
            Backtests are simulations and have limits. No real money was traded, they are prepared
            with hindsight, and they may not fully reflect liquidity, slippage or how you would react
            to a losing run. Live results will differ. Nothing here says an account will, or is
            likely to, make profits or losses similar to those shown.
          </span>
        </p>
        <p>
          TradeFx supplies trading software and infrastructure. We do not give investment advice,
          manage money or hold client funds. MetaTrader is a trademark of MetaQuotes Ltd, which has
          no connection with TradeFx.
        </p>
      </div>

      <FloatingTelegram />
    </footer>
  );
}
