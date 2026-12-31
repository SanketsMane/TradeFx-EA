import { Link } from 'react-router-dom';
import { productBySlug, products, services } from '@/lib/catalog';
import { INSTAGRAM_URL, TELEGRAM_GROUP_URL, YOUTUBE_URL } from '@/lib/contact';
import FloatingTelegram from './FloatingTelegram';
import Mql5Badge from './Mql5Badge';
import Logo from './Logo';

const mql5Url = productBySlug('investor')?.mql5Url;

/** Brand marks drawn from their official glyphs (simple-icons paths), 24×24. */
function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
    </svg>
  );
}

function YouTubeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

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
          <div className="mt-5 flex items-center gap-2">
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="TradeFx on Instagram"
              className="focus-ring inline-flex h-11 w-11 items-center justify-center rounded-md text-soft transition-colors hover:text-fg"
            >
              <InstagramIcon />
            </a>
            <a
              href={YOUTUBE_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="TradeFx on YouTube"
              className="focus-ring inline-flex h-11 w-11 items-center justify-center rounded-md text-soft transition-colors hover:text-fg"
            >
              <YouTubeIcon />
            </a>
            <a
              href={TELEGRAM_GROUP_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="Join the TradeFx Telegram group"
              className="focus-ring inline-flex h-11 w-11 items-center justify-center rounded-md text-soft transition-colors hover:text-fg"
            >
              <TelegramIcon />
            </a>
          </div>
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
          TradeFx is a trading-software developer, not a broker or money manager. We supply Expert
          Advisors and infrastructure; we do not give investment advice, manage money, hold client
          funds or operate a brokerage. MetaTrader is a trademark of MetaQuotes Ltd, which has no
          connection with TradeFx.
        </p>
      </div>

      <FloatingTelegram />
    </footer>
  );
}
