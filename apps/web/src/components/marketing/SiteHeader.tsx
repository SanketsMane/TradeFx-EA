import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isAuthenticated } from '@/lib/api';
import { products } from '@/lib/catalog';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';
import AnnounceRibbon from './AnnounceRibbon';

const links = [
  { to: '/backtest', label: 'Backtest' },
  { to: '/services', label: 'Services' },
  { to: '/guides', label: 'Guides' },
  { to: '/blog', label: 'Blog' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact us' },
];

const productLinks = [
  ...products.map((p) => ({ to: `/products/${p.slug}`, label: p.name, note: p.tag })),
  { to: '/products/compare', label: 'Compare all four', note: '' },
];

const item = ({ isActive }: { isActive: boolean }) =>
  cn(
    'focus-ring inline-flex h-11 items-center rounded-md px-3 text-sm font-medium transition-colors',
    isActive ? 'text-fg' : 'text-soft hover:text-fg',
  );

/** Sticky nav, shared by every public marketing page. */
export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  /*
   * Resolved after mount, not during render. The page is prerendered as a
   * logged-out visitor, so reading the token during the first render would
   * make a signed-in user's markup disagree with the served HTML and force
   * React to discard the hydrated tree.
   */
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => setSignedIn(isAuthenticated()), []);

  // Route change closes the drawer — otherwise it hangs open over the new page.
  useEffect(() => setOpen(false), [pathname]);

  const account = { to: signedIn ? '/app' : '/login', label: signedIn ? 'My dashboard' : 'Member login' };

  return (
    <>
      <AnnounceRibbon />
      <header className="sticky top-0 z-50 border-b border-line bg-page text-fg">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <Link to="/" className="focus-ring shrink-0 rounded-md" aria-label="TradeFx home">
            <Logo eager />
          </Link>

          <nav aria-label="Main" className="hidden items-center lg:flex">
            {/* Opens on hover and on keyboard focus, so it needs no state. */}
            <div className="group relative">
              <NavLink to="/products" className={item} onClick={(e) => e.currentTarget.blur()}>
                Products
                <ChevronDown className="ml-1 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </NavLink>
              <ul className="invisible absolute left-0 top-full w-72 rounded-2xl border border-line bg-panel p-2 opacity-0 shadow-[0_8px_24px_rgba(0,0,0,0.12)] transition-opacity duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                {productLinks.map((p) => (
                  <li key={p.to}>
                    <Link
                      to={p.to}
                      onClick={(e) => e.currentTarget.blur()}
                      className="focus-ring flex min-h-11 items-center justify-between gap-4 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-raise"
                    >
                      <span>{p.label}</span>
                      <span className="text-[0.8125rem] font-normal text-faint">{p.note}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={item}>
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link
              to={account.to}
              className="focus-ring hidden h-11 items-center rounded-md px-3 text-sm font-medium text-soft transition-colors hover:text-fg lg:inline-flex"
            >
              {account.label}
            </Link>
            <Link to="/quote" className="btn btn-brand btn-sm ml-2 hidden lg:inline-flex">
              Request a quotation
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              className="focus-ring -mr-2 grid h-11 w-11 place-content-center rounded-[10px] hover:bg-raise lg:hidden"
            >
              {open ? <X className="h-5 w-5" strokeWidth={1.5} /> : <Menu className="h-5 w-5" strokeWidth={1.5} />}
            </button>
          </div>
        </div>

        {open && (
          <nav
            aria-label="Main"
            className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line px-5 pb-6 pt-2 sm:px-8 lg:hidden"
          >
            <ul>
              {[{ to: '/', label: 'Home' }, ...productLinks, ...links, account].map((l) => (
                <li key={l.to}>
                  <NavLink
                    to={l.to}
                    end
                    className={({ isActive }) =>
                      cn(
                        'focus-ring flex min-h-12 items-center border-b border-line text-base font-medium',
                        isActive ? 'text-action-text' : 'text-fg',
                      )
                    }
                  >
                    {l.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <Link to="/quote" className="btn btn-brand mt-6 w-full">
              Request a quotation
            </Link>
          </nav>
        )}
      </header>
    </>
  );
}
