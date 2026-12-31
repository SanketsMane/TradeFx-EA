import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BrainCircuit,
  Building2,
  ChevronDown,
  Info,
  Instagram,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  MessageCircle,
  MonitorSmartphone,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Rocket,
  Send,
  Server,
  ShoppingBag,
  X,
  Youtube,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getUser, logout, logoutServer } from '@/lib/api';
import { INSTAGRAM_URL, TELEGRAM_GROUP_URL, TELEGRAM_URL, YOUTUBE_URL } from '@/lib/contact';
import { productBySlug } from '@/lib/catalog';
import { ToastProvider } from '@/components/ui/toast';
import { Avatar } from '@/components/ui/misc';
import { NotificationBell } from '@/components/NotificationBell';
import { AnnouncementBanner } from '@/components/AnnouncementBanner';
import FloatingTelegram from '@/components/marketing/FloatingTelegram';
import ThemeToggle from '@/components/marketing/ThemeToggle';
import { ChangePasswordDialog } from '@/components/ChangePasswordDialog';
import { SessionsDialog } from '@/components/SessionsDialog';
import { GoldBrandBanner, GoldSplashAd } from '@/components/portal/GoldPromo';

const MQL5_URL = productBySlug('investor')?.mql5Url;

export function PortalHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-fg">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-soft">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

/**
 * Shown whenever a screen is rendering fixture data because the portal API is
 * not reachable. Deliberately loud — nobody should mistake these numbers for
 * their own.
 */
export function PreviewBanner() {
  return (
    <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-warn/30 bg-warn/10 px-4 py-3">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
      <p className="text-sm text-fg/90">
        <span className="font-semibold">Preview data.</span> The portal API is not running, so
        these figures are samples for laying out the page — not your account.
      </p>
    </div>
  );
}

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

const groups: { label: string; items: NavItem[] }[] = [
  {
    label: 'Trading',
    items: [
      { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/app/bots', label: 'My EA', icon: BrainCircuit },
      { to: '/app/accounts', label: 'Activation', icon: Rocket },
    ],
  },
  {
    label: 'Shop & Billing',
    items: [
      { to: '/app/buy', label: 'Store', icon: ShoppingBag },
      { to: '/app/orders', label: 'Invoices', icon: Receipt },
      { to: '/app/broker', label: 'Recommended Broker', icon: Building2 },
      { to: '/app/vps', label: 'Forex VPS', icon: Server },
    ],
  },
];

/** Secondary, in-dashboard destinations (never redirect to the marketing site). */
const secondary: NavItem[] = [{ to: '/app/support', label: 'Support', icon: LifeBuoy }];

interface ExtLink {
  label: string;
  href: string;
  icon?: typeof LayoutDashboard;
  img?: string;
}

/** Community + where-to-find-us links. */
const community: ExtLink[] = [
  { label: 'Telegram community', href: TELEGRAM_GROUP_URL, icon: Send },
  { label: 'Live chat support', href: TELEGRAM_URL, icon: MessageCircle },
  { label: 'Instagram', href: INSTAGRAM_URL, icon: Instagram },
  { label: 'YouTube', href: YOUTUBE_URL, icon: Youtube },
  ...(MQL5_URL ? [{ label: 'MQL5 Market', href: MQL5_URL, img: '/brand/mql5.png' } as ExtLink] : []),
];

function UserMenu() {
  const user = getUser();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const onLogout = async () => {
    await logoutServer();
    logout();
    navigate('/login');
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="focus-ring flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-raise"
      >
        <Avatar name={user?.email ?? '?'} className="h-9 w-9 text-sm" />
        <div className="hidden text-left sm:block">
          <div className="text-sm font-semibold leading-tight text-fg">
            {user?.email?.split('@')[0]}
          </div>
          <div className="text-xs leading-tight text-faint">Client</div>
        </div>
        <ChevronDown className="h-4 w-4 text-faint" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-panel shadow-card-hover">
          <div className="border-b border-line px-4 py-3">
            <div className="truncate text-sm font-medium text-fg">{user?.email}</div>
          </div>
          <button
            onClick={() => {
              setOpen(false);
              setPwOpen(true);
            }}
            className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-soft hover:bg-raise"
          >
            <KeyRound className="h-4 w-4" /> Change password
          </button>
          <button
            onClick={() => {
              setOpen(false);
              setSessionsOpen(true);
            }}
            className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-soft hover:bg-raise"
          >
            <MonitorSmartphone className="h-4 w-4" /> Active sessions
          </button>
          <button
            onClick={onLogout}
            className="flex w-full items-center gap-2 border-t border-line px-4 py-2.5 text-sm text-soft hover:bg-raise"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}

      <ChangePasswordDialog open={pwOpen} onClose={() => setPwOpen(false)} />
      <SessionsDialog open={sessionsOpen} onClose={() => setSessionsOpen(false)} />
    </div>
  );
}

const navItemClass = (collapsed: boolean) =>
  ({ isActive }: { isActive: boolean }) =>
    cn(
      'focus-ring flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
      collapsed && 'md:justify-center md:px-2',
      isActive ? 'bg-action/10 font-semibold text-action' : 'text-soft hover:bg-raise hover:text-fg',
    );

/** Shell for everything under /app — the customer's own area. */
export default function PortalLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('portal_sidebar_collapsed') === '1',
  );

  const toggleCollapsed = () =>
    setCollapsed((v) => {
      localStorage.setItem('portal_sidebar_collapsed', v ? '0' : '1');
      return !v;
    });

  return (
    <ToastProvider>
      <div className="portal min-h-screen bg-page text-fg">
        <aside
          className={cn(
            'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-panel transition-[transform,width] md:translate-x-0',
            collapsed ? 'md:w-16' : 'md:w-64',
            mobileOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <div
            className={cn(
              'flex h-16 items-center border-b border-line',
              collapsed ? 'justify-between px-5 md:justify-center md:px-2' : 'justify-between px-5',
            )}
          >
            <Link to="/" className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt="TradeFx"
                className={cn('hidden h-8 w-8 shrink-0 object-contain', collapsed && 'md:block')}
              />
              <img
                src="/logo-dark.webp"
                alt="TradeFx"
                className={cn('h-7 w-auto shrink-0 object-contain dark:hidden', collapsed && 'md:hidden')}
              />
              <img
                src="/logo-light.webp"
                alt="TradeFx"
                className={cn('hidden h-7 w-auto shrink-0 object-contain dark:block', collapsed && 'md:hidden')}
              />
            </Link>
            <button
              className="text-faint md:hidden"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
            {groups.map((group) => (
              <div key={group.label}>
                <div
                  className={cn(
                    'px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-faint',
                    collapsed && 'md:hidden',
                  )}
                >
                  {group.label}
                </div>
                <div className="space-y-1">
                  {group.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      title={collapsed ? item.label : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={navItemClass(collapsed)}
                    >
                      <item.icon className="h-[18px] w-[18px] shrink-0" />
                      <span className={cn(collapsed && 'md:hidden')}>{item.label}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}

            <div className="!mt-6 space-y-1 border-t border-line pt-4">
              {secondary.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={navItemClass(collapsed)}
                >
                  <item.icon className="h-[18px] w-[18px] shrink-0" />
                  <span className={cn(collapsed && 'md:hidden')}>{item.label}</span>
                </NavLink>
              ))}
            </div>

            {/* Community + social links. */}
            <div className="!mt-6 space-y-1 border-t border-line pt-4">
              <div
                className={cn(
                  'px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-faint',
                  collapsed && 'md:hidden',
                )}
              >
                Community
              </div>
              {community.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    'focus-ring flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-soft transition-colors hover:bg-raise hover:text-fg',
                    collapsed && 'md:justify-center md:px-2',
                  )}
                >
                  {item.icon ? (
                    <item.icon className="h-[18px] w-[18px] shrink-0" />
                  ) : (
                    <img src={item.img} alt="" className="h-[18px] w-[18px] shrink-0 rounded-[3px] object-contain" />
                  )}
                  <span className={cn(collapsed && 'md:hidden')}>{item.label}</span>
                </a>
              ))}
            </div>

            {/* Account-manager card: our team is the product's human face. */}
            <div
              className={cn(
                '!mt-6 rounded-xl border border-action/20 bg-action/5 p-4',
                collapsed && 'md:hidden',
              )}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-fg">
                <LifeBuoy className="h-4 w-4 text-action" /> Need a hand?
              </div>
              <p className="mt-1 text-xs leading-relaxed text-soft">
                We usually reply within minutes on Telegram.
              </p>
              <Link
                to="/app/support"
                onClick={() => setMobileOpen(false)}
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-action hover:opacity-80"
              >
                Contact support <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </nav>
        </aside>

        {mobileOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/50 md:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        <div
          className={cn(
            'flex min-h-screen flex-col transition-[padding]',
            collapsed ? 'md:pl-16' : 'md:pl-64',
          )}
        >
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-panel/80 px-4 backdrop-blur sm:px-6">
            <button
              onClick={() => setMobileOpen(true)}
              className="text-soft md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              onClick={toggleCollapsed}
              className="hidden text-faint hover:text-fg md:inline-flex"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
            </button>
            <div className="flex items-center gap-2 md:hidden">
              <img src="/logo-dark.webp" alt="TradeFx" className="h-6 w-auto object-contain dark:hidden" />
              <img src="/logo-light.webp" alt="TradeFx" className="hidden h-6 w-auto object-contain dark:block" />
            </div>
            <div className="ml-auto flex items-center gap-1">
              <ThemeToggle className="h-10 w-10" />
              <NotificationBell />
              <UserMenu />
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1760px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
            {/* Site-wide notices from the admin, dismissible per visitor. */}
            <div className="mb-6 empty:mb-0">
              <AnnouncementBanner />
            </div>
            {/* TradeFx Gold — brand, first place, on every portal page. */}
            <GoldBrandBanner className="mb-6" />
            {/* Inner boundary: a lazy page loads inside the content area only,
                so the sidebar and header stay mounted (no full-screen flash). */}
            <Suspense
              fallback={
                <div className="grid min-h-[40vh] place-content-center">
                  <div className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-action" />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </main>

          <footer className="border-t border-line px-4 py-4 text-center text-xs text-faint sm:px-6">
            TradeFx · Trading involves risk. Only trade with capital you can afford to lose.
          </footer>
        </div>

        <FloatingTelegram />
        <GoldSplashAd />
      </div>
    </ToastProvider>
  );
}
