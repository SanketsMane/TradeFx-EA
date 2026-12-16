import { Suspense, lazy, type ReactElement } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import ProductsPage from './pages/ProductsPage';
import InvestorPage from './pages/products/InvestorPage';
import ScalperPage from './pages/products/ScalperPage';
import InfinityPage from './pages/products/InfinityPage';
import HeddgePage from './pages/products/HeddgePage';
import CompareProductsPage from './pages/CompareProductsPage';
import SupportedBrokersPage from './pages/SupportedBrokersPage';
import ServicesPage from './pages/ServicesPage';
import ServiceDetailPage from './pages/ServiceDetailPage';
import GuidesPage from './pages/GuidesPage';
import GuidePage from './pages/GuidePage';
import BlogIndexPage from './pages/BlogIndexPage';
import BlogPostPage from './pages/BlogPostPage';
import HowItWorksPage from './pages/HowItWorksPage';
import BacktestPage from './pages/BacktestPage';
import ForexVpsMarketingPage from './pages/ForexVpsMarketingPage';
import FaqPage from './pages/FaqPage';
import ContactPage from './pages/ContactPage';
import QuotePage from './pages/QuotePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import NotFoundPage from './pages/NotFoundPage';
import ScrollToTop from './components/ScrollToTop';
import Analytics from './components/Analytics';
import ImpersonationBanner from './components/ImpersonationBanner';
import { getUser, isAuthenticated } from './lib/api';

/*
 * Everything behind a sign-in is split out. Marketing visitors — who are
 * the ones search engines measure — should not download the admin
 * dashboard and the customer portal before the page paints.
 */
const DashboardLayout = lazy(() => import('./components/layout/DashboardLayout'));
const OverviewPage = lazy(() => import('./pages/dashboard/OverviewPage'));
const AccountsPage = lazy(() => import('./pages/dashboard/AccountsPage'));
const AccountDetailPage = lazy(() => import('./pages/dashboard/AccountDetailPage'));
const CopiersPage = lazy(() => import('./pages/dashboard/CopiersPage'));
const CopierDetailPage = lazy(() => import('./pages/dashboard/CopierDetailPage'));
const MonitorPage = lazy(() => import('./pages/dashboard/MonitorPage'));
const EaMonitorPage = lazy(() => import('./pages/dashboard/EaMonitorPage'));
const HistoryPage = lazy(() => import('./pages/dashboard/HistoryPage'));
const ReportsPage = lazy(() => import('./pages/dashboard/ReportsPage'));
const UsersPage = lazy(() => import('./pages/dashboard/UsersPage'));
const UserDetailPage = lazy(() => import('./pages/dashboard/UserDetailPage'));
const QuotesPage = lazy(() => import('./pages/dashboard/QuotesPage'));
const LicensesPage = lazy(() => import('./pages/dashboard/LicensesPage'));
const AgreementsPage = lazy(() => import('./pages/dashboard/AgreementsPage'));
const PricingPage = lazy(() => import('./pages/dashboard/PricingPage'));
const CouponsPage = lazy(() => import('./pages/dashboard/CouponsPage'));
const PaymentsPage = lazy(() => import('./pages/dashboard/PaymentsPage'));
const BrokersPage = lazy(() => import('./pages/dashboard/BrokersPage'));
const VpsAdminPage = lazy(() => import('./pages/dashboard/VpsAdminPage'));
const AnnouncementsPage = lazy(() => import('./pages/dashboard/AnnouncementsPage'));
const OrdersAdminPage = lazy(() => import('./pages/dashboard/OrdersAdminPage'));
const AdminsPage = lazy(() => import('./pages/dashboard/AdminsPage'));
const AuditPage = lazy(() => import('./pages/dashboard/AuditPage'));
const SettingsPage = lazy(() => import('./pages/dashboard/SettingsPage'));
const PortalLayout = lazy(() => import('./components/layout/PortalLayout'));
const PortalOverviewPage = lazy(() => import('./pages/portal/PortalOverviewPage'));
const MyExpertAdvisorsPage = lazy(() => import('./pages/portal/MyExpertAdvisorsPage'));
const BotDetailPage = lazy(() => import('./pages/portal/BotDetailPage'));
const BuyPage = lazy(() => import('./pages/portal/BuyPage'));
const OrdersPage = lazy(() => import('./pages/portal/OrdersPage'));
const InvoicePage = lazy(() => import('./pages/portal/InvoicePage'));
const TradingAccountsPage = lazy(() => import('./pages/portal/TradingAccountsPage'));
const BrokerAccountPage = lazy(() => import('./pages/portal/BrokerAccountPage'));
const ForexVpsPage = lazy(() => import('./pages/portal/ForexVpsPage'));
const SupportPage = lazy(() => import('./pages/portal/SupportPage'));

function RequireAuth({ children }: { children: ReactElement }) {
  return isAuthenticated() ? children : <Navigate to="/login" replace />;
}

/** Staff only. A customer who lands on /dashboard is sent to their own portal. */
function RequireStaff({ children }: { children: ReactElement }) {
  const role = getUser()?.role;
  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  return role === 'CUSTOMER' ? <Navigate to="/app" replace /> : children;
}

function RequireSuperAdmin({ children }: { children: ReactElement }) {
  return getUser()?.role === 'SUPER_ADMIN' ? children : <Navigate to="/dashboard" replace />;
}

/**
 * Shown while a lazily-loaded private route downloads.
 *
 * The boundary wraps only the private trees, never the whole router. React
 * hydrates a Suspense boundary by looking for the comment markers a server
 * renderer emits, and our prerendered snapshots come from a browser, which
 * emits none — a boundary anywhere in a public page's tree made hydration
 * fail and threw the entire document away.
 */
function RouteFallback() {
  return (
    <div className="grid min-h-screen place-content-center bg-slate-50">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-gray-200 border-t-brand-600" />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Analytics />
      <ImpersonationBanner />
      <Routes>
        {/* ---- Public marketing site (prerendered, hydrated) ---- */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/compare" element={<CompareProductsPage />} />
        <Route path="/products/investor" element={<InvestorPage />} />
        <Route path="/products/scalper" element={<ScalperPage />} />
        <Route path="/products/infinity" element={<InfinityPage />} />
        <Route path="/products/heddge" element={<HeddgePage />} />
        {/* An old or mistyped product link still lands somewhere useful. */}
        <Route path="/products/:slug" element={<Navigate to="/products" replace />} />
        <Route path="/supported-brokers" element={<SupportedBrokersPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/services/:slug" element={<ServiceDetailPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/forex-vps" element={<ForexVpsMarketingPage />} />
        {/* Live-results page retired — keep the URL alive by redirecting to the backtest. */}
        <Route path="/performance" element={<Navigate to="/backtest" replace />} />
        <Route path="/backtest" element={<BacktestPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/guides" element={<GuidesPage />} />
        <Route path="/guides/:slug" element={<GuidePage />} />
        <Route path="/blog" element={<BlogIndexPage />} />
        <Route path="/blog/:slug" element={<BlogPostPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/quote" element={<QuotePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Standalone printable invoice (protected, no portal chrome for clean print) */}
        <Route
          path="/invoice/:id"
          element={
            <RequireAuth>
              <Suspense fallback={<RouteFallback />}>
                <InvoicePage />
              </Suspense>
            </RequireAuth>
          }
        />

        {/* ---- Customer portal ---- */}
        <Route
          path="/app"
          element={
            <RequireAuth>
              <Suspense fallback={<RouteFallback />}>
                <PortalLayout />
              </Suspense>
            </RequireAuth>
          }
        >
          <Route index element={<PortalOverviewPage />} />
          <Route path="bots" element={<MyExpertAdvisorsPage />} />
          <Route path="bots/:id" element={<BotDetailPage />} />
          <Route path="buy" element={<BuyPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="accounts" element={<TradingAccountsPage />} />
          <Route path="broker" element={<BrokerAccountPage />} />
          <Route path="vps" element={<ForexVpsPage />} />
          <Route path="support" element={<SupportPage />} />
          {/* Old quotations link → the store is the self-serve path now. */}
          <Route path="quotes" element={<Navigate to="/app/buy" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* ---- Staff dashboard ---- */}
        <Route
          path="/dashboard"
          element={
            <RequireStaff>
              <Suspense fallback={<RouteFallback />}>
                <DashboardLayout />
              </Suspense>
            </RequireStaff>
          }
        >
          <Route index element={<OverviewPage />} />
          <Route path="accounts" element={<AccountsPage />} />
          <Route path="accounts/:id" element={<AccountDetailPage />} />
          <Route path="copiers" element={<CopiersPage />} />
          <Route path="copiers/:id" element={<CopierDetailPage />} />
          <Route path="monitor" element={<MonitorPage />} />
          <Route path="ea" element={<EaMonitorPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="reports" element={<ReportsPage />} />
          {/* Customer-facing administration — readable by any staff member;
              the destructive actions are gated server-side to SUPER_ADMIN. */}
          <Route path="users" element={<UsersPage />} />
          <Route path="users/:id" element={<UserDetailPage />} />
          <Route path="quotes" element={<QuotesPage />} />
          <Route path="licenses" element={<LicensesPage />} />
          <Route path="agreements" element={<AgreementsPage />} />
          <Route path="pricing" element={<PricingPage />} />
          <Route path="coupons" element={<CouponsPage />} />
          <Route path="brokers" element={<BrokersPage />} />
          <Route path="vps" element={<VpsAdminPage />} />
          <Route path="announcements" element={<AnnouncementsPage />} />
          <Route path="orders" element={<OrdersAdminPage />} />
          <Route
            path="payments"
            element={
              <RequireSuperAdmin>
                <PaymentsPage />
              </RequireSuperAdmin>
            }
          />
          <Route
            path="admins"
            element={
              <RequireSuperAdmin>
                <AdminsPage />
              </RequireSuperAdmin>
            }
          />
          <Route
            path="audit"
            element={
              <RequireSuperAdmin>
                <AuditPage />
              </RequireSuperAdmin>
            }
          />
          <Route
            path="settings"
            element={
              <RequireSuperAdmin>
                <SettingsPage />
              </RequireSuperAdmin>
            }
          />
          {/* Unknown dashboard path → 404 inside the shell, not a bounce to marketing. */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
