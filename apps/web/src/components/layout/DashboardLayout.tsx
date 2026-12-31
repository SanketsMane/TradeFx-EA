import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Building2,
  Server,
  BarChart3,
  ChevronDown,
  Copy,
  History,
  KeyRound,
  FileSignature,
  Tag,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MonitorSmartphone,
  Cpu,
  PanelLeftClose,
  PanelLeftOpen,
  FileText,
  Receipt,
  ScrollText,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Ticket,
  Wallet,
  Users,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getUser, logout, logoutServer } from '@/lib/api';
import { ToastProvider } from '@/components/ui/toast';
import { Avatar } from '@/components/ui/misc';
import ThemeToggle from '@/components/marketing/ThemeToggle';
import { ChangePasswordDialog } from '@/components/ChangePasswordDialog';
import { SessionsDialog } from '@/components/SessionsDialog';
import { NotificationBell } from '@/components/NotificationBell';

export function PageHeader({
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

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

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
          <div className="text-xs leading-tight text-faint">
            {user?.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Admin'}
          </div>
        </div>
        <ChevronDown className="h-4 w-4 text-faint" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-panel shadow-card-hover">
          <div className="border-b border-line px-4 py-3">
            <div className="truncate text-sm font-medium text-fg">{user?.email}</div>
            <div className="text-xs text-action">{user?.role}</div>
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

export default function DashboardLayout() {
  const user = getUser();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('sidebar_collapsed') === '1',
  );

  const toggleCollapsed = () =>
    setCollapsed((v) => {
      localStorage.setItem('sidebar_collapsed', v ? '0' : '1');
      return !v;
    });

  const groups: { label: string; items: NavItem[] }[] = [
    {
      label: 'General',
      items: [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/dashboard/accounts', label: 'Accounts', icon: SlidersHorizontal },
        { to: '/dashboard/announcements', label: 'Announcements', icon: Megaphone },
      ],
    },
    {
      label: 'Customers',
      items: [
        { to: '/dashboard/users', label: 'Users', icon: Users },
        { to: '/dashboard/orders', label: 'Orders', icon: Receipt },
        { to: '/dashboard/quotes', label: 'Quotations', icon: FileText },
        { to: '/dashboard/licenses', label: 'Licences', icon: KeyRound },
        { to: '/dashboard/agreements', label: 'Agreements', icon: FileSignature },
        { to: '/dashboard/pricing', label: 'Pricing', icon: Tag },
        { to: '/dashboard/coupons', label: 'Coupons', icon: Ticket },
        { to: '/dashboard/brokers', label: 'Partner Brokers', icon: Building2 },
        { to: '/dashboard/vps', label: 'Forex VPS', icon: Server },
      ],
    },
    {
      label: 'Expert Advisors',
      items: [
        { to: '/dashboard/copiers', label: 'EA Masters', icon: Copy },
        { to: '/dashboard/monitor', label: 'Live Monitor', icon: Activity },
        { to: '/dashboard/ea', label: 'EA Monitor', icon: Cpu },
        { to: '/dashboard/history', label: 'Trade History', icon: History },
        { to: '/dashboard/reports', label: 'Reports', icon: BarChart3 },
      ],
    },
    ...(user?.role === 'SUPER_ADMIN'
      ? [
          {
            label: 'Administration',
            items: [
              { to: '/dashboard/admins', label: 'Admins', icon: ShieldCheck },
              { to: '/dashboard/payments', label: 'Payments', icon: Wallet },
              { to: '/dashboard/audit', label: 'Audit Log', icon: ScrollText },
              { to: '/dashboard/settings', label: 'Settings', icon: Settings },
            ] as NavItem[],
          },
        ]
      : []),
  ];

  return (
    <ToastProvider>
      <div className="dashboard min-h-screen bg-page text-fg">
        {/* Sidebar */}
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
            <div className="flex items-center gap-2.5">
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
            </div>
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
                      className={({ isActive }) =>
                        cn(
                          'focus-ring flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                          collapsed && 'md:justify-center md:px-2',
                          isActive
                            ? 'bg-action/10 font-semibold text-action'
                            : 'text-soft hover:bg-raise hover:text-fg',
                        )
                      }
                    >
                      <item.icon className="h-[18px] w-[18px] shrink-0" />
                      <span className={cn(collapsed && 'md:hidden')}>{item.label}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        {mobileOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/50 md:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* Content */}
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

          {/* Footer — shown at the bottom of every dashboard page */}
          <footer className="border-t border-line px-4 py-4 text-center text-xs text-faint sm:px-6">
            <div>TradeFx · v{__APP_VERSION__}</div>
            <div>
              Developed by <span className="font-medium text-soft">Sanket Patil</span> · 9270507170
            </div>
          </footer>
        </div>
      </div>
    </ToastProvider>
  );
}
