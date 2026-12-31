// API client for the TradeFx Trade Copier backend.
// Requests go through the Vite dev proxy (`/api` → http://localhost:3000).

const API = '/api/v1';

const TOKEN_KEY = 'tcp.accessToken';
const REFRESH_KEY = 'tcp.refreshToken';
const USER_KEY = 'tcp.user';
// Set only while an admin is viewing a customer account (read-only).
const IMPERSONATOR_KEY = 'tcp.impersonator';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'CUSTOMER';
export type UserStatus = 'ACTIVE' | 'DISABLED';
export type Platform = 'MT4' | 'MT5';
export type AccountStatus = 'PROVISIONING' | 'CONNECTED' | 'DISCONNECTED' | 'ERROR';
export type ReceiverStatus = 'ACTIVE' | 'PAUSED' | 'ERROR';
export type SizingMode = 'FIXED_LOT' | 'MULTIPLIER' | 'BALANCE_RATIO';
export type SymbolFilterMode = 'NONE' | 'INCLUDE' | 'EXCLUDE';
export type Side = 'BUY' | 'SELL';
export type CopyAction = 'OPEN' | 'CLOSE' | 'MODIFY';
export type CopyStatus = 'SUCCESS' | 'FAILED' | 'FILTERED';

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  status: UserStatus;
}

export interface Admin {
  id: string;
  email: string;
  role: Role;
  status: UserStatus;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AccountMini {
  id: string;
  label: string;
  login: string;
  server: string;
  platform: Platform;
  status: AccountStatus;
  marginMode: string | null;
}

export interface Account {
  id: string;
  label: string;
  metaapiAccountId: string;
  login: string;
  server: string;
  platform: Platform;
  status: AccountStatus;
  marginMode: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  sourceForConfig: { id: string; name: string } | null;
  _count: { receiverSubscriptions: number };
}

export interface SymbolMap {
  from: string;
  to: string;
}

export interface Subscription {
  id: string;
  copierConfigId: string;
  receiverAccountId: string;
  sizingMode: SizingMode;
  multiplier: string;
  copySl: boolean;
  copyTp: boolean;
  reverse: boolean;
  symbolMapping: SymbolMap[] | null;
  symbolFilterMode: SymbolFilterMode;
  symbolFilterList: string[];
  minVolume: number | null;
  maxVolume: number | null;
  tradeWindowStart: number | null;
  tradeWindowEnd: number | null;
  enabled: boolean;
  status: ReceiverStatus;
  createdAt: string;
  receiverAccount: AccountMini;
}

export interface CopierConfig {
  id: string;
  name: string;
  /** Catalogue product this master runs. Null = internal, not sellable. */
  productSlug: string | null;
  sourceAccountId: string;
  copyfactoryStrategyId: string;
  enabled: boolean;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  sourceAccount: AccountMini;
  _count: { subscriptions: number };
}

export interface CopierConfigDetail extends CopierConfig {
  subscriptions: Subscription[];
}

export interface CopyEvent {
  id: string;
  copierConfigId: string | null;
  sourceAccountId: string;
  receiverAccountId: string;
  sourceTicket: string;
  receiverTicket: string | null;
  symbol: string;
  side: Side;
  lots: string;
  sl: string | null;
  tp: string | null;
  action: CopyAction;
  status: CopyStatus;
  latencyMs: number | null;
  pnl: string | null;
  ts: string;
}

export interface MetaApiStatus {
  configured: boolean;
  region: string;
  tokenPreview: string | null;
  source: 'settings' | 'env' | 'none';
  updatedAt: string | null;
  /** Which transport actually sends mail right now. */
  transport: 'resend' | 'smtp' | 'none';
  /** Resend is configured from the environment, not this screen. */
  resend: { enabled: boolean; from: string | null };
}

export interface SmtpStatus {
  configured: boolean;
  host: string | null;
  port: number | null;
  secure: boolean;
  user: string | null;
  fromName: string | null;
  fromEmail: string | null;
  alertEmail: string | null;
  alertsEnabled: boolean;
  source: 'settings' | 'env' | 'none';
  updatedAt: string | null;
  /** Which transport actually sends mail right now. */
  transport: 'resend' | 'smtp' | 'none';
  /** Resend is configured from the environment, not this screen. */
  resend: { enabled: boolean; from: string | null };
}

export interface SmtpInput {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password?: string;
  fromName?: string;
  fromEmail?: string;
  alertEmail?: string;
  alertsEnabled?: boolean;
}

// ---------------------------------------------------------------------------
// Token storage
// ---------------------------------------------------------------------------
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
export function getUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as AuthUser) : null;
}
export function isAuthenticated(): boolean {
  return !!getToken();
}
export function logout(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(IMPERSONATOR_KEY);
}

/** The admin behind the current session, when an admin is viewing a customer. */
export interface Impersonator {
  id: string;
  email: string;
}
/** Non-null only while viewing a customer account as an admin (read-only). */
export function getImpersonator(): Impersonator | null {
  const raw = localStorage.getItem(IMPERSONATOR_KEY);
  return raw ? (JSON.parse(raw) as Impersonator) : null;
}
export function isImpersonating(): boolean {
  return !!localStorage.getItem(IMPERSONATOR_KEY);
}
function storeSession(data: { accessToken: string; refreshToken: string; user?: AuthUser }): void {
  localStorage.setItem(TOKEN_KEY, data.accessToken);
  localStorage.setItem(REFRESH_KEY, data.refreshToken);
  // A fresh session always carries the user; a token refresh does not. Clear any
  // stale impersonation flag on a fresh login (impersonateUser sets it again
  // right after), while a refresh leaves an active impersonation untouched.
  if (data.user) {
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    localStorage.removeItem(IMPERSONATOR_KEY);
  }
}

// ---------------------------------------------------------------------------
// Core fetch with typed errors + one-shot refresh on 401
// ---------------------------------------------------------------------------
export class ApiError extends Error {
  status: number;
  /** The parsed JSON error body, when the server sent one — carries typed codes. */
  body?: unknown;
  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

/** Reads the response body once, returning a display message and the raw body. */
async function readError(res: Response): Promise<{ message: string; body: unknown }> {
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return { message: `Request failed (${res.status})`, body: undefined };
  }
  const b = body as { message?: unknown; error?: unknown } | null;
  // A typed error may carry its own object in `message` (code + details).
  const inner = b?.message;
  let message = `Request failed (${res.status})`;
  if (typeof inner === 'string') message = inner;
  else if (Array.isArray(inner)) message = inner.join(', ');
  else if (inner && typeof inner === 'object' && typeof (inner as { message?: unknown }).message === 'string') {
    message = (inner as { message: string }).message;
  } else if (typeof b?.error === 'string') message = b.error;
  return { message, body };
}

/** Back-compat message-only reader for endpoints that don't need the body. */
async function parseError(res: Response): Promise<string> {
  return (await readError(res)).message;
}

async function tryRefresh(): Promise<boolean> {
  const refreshToken = localStorage.getItem(REFRESH_KEY);
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    storeSession(await res.json());
    return true;
  } catch {
    return false;
  }
}

async function apiFetch<T>(path: string, options: RequestInit = {}, allowRefresh = true): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
      Authorization: `Bearer ${getToken() ?? ''}`,
    },
  });

  if (res.status === 401 && allowRefresh) {
    if (await tryRefresh()) return apiFetch<T>(path, options, false);
    logout();
    if (window.location.pathname !== '/login') window.location.assign('/login');
    throw new ApiError(401, 'Your session has expired. Please sign in again.');
  }

  if (!res.ok) {
    const { message, body } = await readError(res);
    throw new ApiError(res.status, message, body);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/**
 * Download a file from an authenticated endpoint. A plain <a href> cannot carry
 * the bearer token, so we fetch the bytes as a blob and trigger a save. Retries
 * once through the refresh flow on a 401, like apiFetch.
 */
async function downloadFile(path: string, fallbackName: string, allowRefresh = true): Promise<void> {
  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${getToken() ?? ''}` },
  });
  if (res.status === 401 && allowRefresh) {
    if (await tryRefresh()) return downloadFile(path, fallbackName, false);
    logout();
    if (window.location.pathname !== '/login') window.location.assign('/login');
    throw new ApiError(401, 'Your session has expired. Please sign in again.');
  }
  if (!res.ok) throw new ApiError(res.status, await parseError(res));

  const blob = await res.blob();
  const cd = res.headers.get('content-disposition') ?? '';
  const match = /filename="?([^"]+)"?/.exec(cd);
  const name = match?.[1] ?? fallbackName;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export async function login(email: string, password: string): Promise<AuthUser> {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new ApiError(res.status, await parseError(res));
  const data = await res.json();
  storeSession(data);
  return data.user as AuthUser;
}
export const fetchMe = () => apiFetch<AuthUser & { impersonator?: Impersonator }>('/auth/me');

/**
 * Admin "view as user": swaps the current session for a read-only customer
 * session. The admin identity is kept server-side in the token, so exiting
 * needs no re-login. Returns the customer now being viewed.
 */
export async function impersonateUser(userId: string): Promise<AuthUser> {
  const data = await apiFetch<{
    accessToken: string;
    refreshToken: string;
    user: AuthUser;
    impersonator: Impersonator;
  }>(`/auth/impersonate/${userId}`, { method: 'POST' });
  storeSession(data);
  localStorage.setItem(IMPERSONATOR_KEY, JSON.stringify(data.impersonator));
  return data.user;
}

/** Ends a "view as user" session and restores the admin's own session. */
export async function stopImpersonation(): Promise<AuthUser> {
  const data = await apiFetch<{ accessToken: string; refreshToken: string; user: AuthUser }>(
    '/auth/stop-impersonation',
    { method: 'POST' },
  );
  storeSession(data);
  localStorage.removeItem(IMPERSONATOR_KEY);
  return data.user;
}
export const logoutServer = () =>
  apiFetch<void>('/auth/logout', { method: 'POST' }).catch(() => undefined);
export const changePassword = (currentPassword: string, newPassword: string) =>
  apiFetch<void>('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
// Public reset flow — these do not require auth.
export const forgotPassword = (email: string) =>
  apiFetch<void>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
export const resetPassword = (email: string, token: string, newPassword: string) =>
  apiFetch<void>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email, token, newPassword }),
  });

export interface Session {
  id: string;
  userAgent: string | null;
  ip: string | null;
  createdAt: string;
  lastUsedAt: string;
  current: boolean;
}
export const sessionsApi = {
  list: () => apiFetch<Session[]>('/auth/sessions'),
  revoke: (id: string) => apiFetch<void>(`/auth/sessions/${id}`, { method: 'DELETE' }),
  revokeOthers: () => apiFetch<void>('/auth/sessions/revoke-others', { method: 'POST' }),
};

// ---------------------------------------------------------------------------
// Accounts
// ---------------------------------------------------------------------------
export interface CreateAccountInput {
  label: string;
  login: string;
  password: string;
  server: string;
  platform: Platform;
}
export interface OpenPosition {
  id: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  volume: number;
  openPrice: number;
  currentPrice: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
  swap: number;
  profit: number;
  time: string | null;
}

export const accountsApi = {
  list: () => apiFetch<Account[]>('/accounts'),
  get: (id: string) => apiFetch<Account>(`/accounts/${id}`),
  positions: (id: string) => apiFetch<OpenPosition[]>(`/accounts/${id}/positions`),
  create: (body: CreateAccountInput) =>
    apiFetch<Account>('/accounts', { method: 'POST', body: JSON.stringify(body) }),
  rename: (id: string, label: string) =>
    apiFetch<Account>(`/accounts/${id}`, { method: 'PATCH', body: JSON.stringify({ label }) }),
  update: (id: string, body: { label?: string; password?: string; server?: string }) =>
    apiFetch<Account>(`/accounts/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  /** Broker-server suggestions (in-use servers + curated list). Free text still allowed. */
  servers: (q?: string) =>
    apiFetch<{ server: string; inUse: boolean }[]>(
      `/accounts/servers${q ? `?q=${encodeURIComponent(q)}` : ''}`,
    ),
  connect: (id: string) => apiFetch<Account>(`/accounts/${id}/connect`, { method: 'POST' }),
  disconnect: (id: string) => apiFetch<Account>(`/accounts/${id}/disconnect`, { method: 'POST' }),
  remove: (id: string) => apiFetch<void>(`/accounts/${id}`, { method: 'DELETE' }),
};

// ---------------------------------------------------------------------------
// Copiers (configs + receivers)
// ---------------------------------------------------------------------------
export interface ReceiverRules {
  sizingMode?: SizingMode;
  multiplier?: number;
  copySl?: boolean;
  copyTp?: boolean;
  reverse?: boolean;
  symbolMapping?: SymbolMap[];
  symbolFilterMode?: SymbolFilterMode;
  symbolFilterList?: string[];
  minVolume?: number | null;
  maxVolume?: number | null;
  tradeWindowStart?: number | null;
  tradeWindowEnd?: number | null;
}
export interface CopierLimits {
  maxCopiers: number;
  maxReceiversPerCopier: number;
  used: number;
}

export const copierApi = {
  list: () => apiFetch<CopierConfig[]>('/copiers'),
  limits: () => apiFetch<CopierLimits>('/copiers/limits'),
  get: (id: string) => apiFetch<CopierConfigDetail>(`/copiers/${id}`),
  create: (name: string, sourceAccountId: string, productSlug?: string) =>
    apiFetch<CopierConfig>('/copiers', {
      method: 'POST',
      body: JSON.stringify({ name, sourceAccountId, productSlug: productSlug || undefined }),
    }),
  update: (id: string, body: { name?: string; enabled?: boolean; productSlug?: string | null }) =>
    apiFetch<CopierConfig>(`/copiers/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (id: string) => apiFetch<void>(`/copiers/${id}`, { method: 'DELETE' }),
  closeAll: (id: string) =>
    apiFetch<{ closed: number }>(`/copiers/${id}/close-all`, { method: 'POST' }),

  addReceiver: (configId: string, receiverAccountId: string, rules: ReceiverRules) =>
    apiFetch<Subscription>(`/copiers/${configId}/receivers`, {
      method: 'POST',
      body: JSON.stringify({ receiverAccountId, ...rules }),
    }),
  updateReceiver: (subId: string, rules: ReceiverRules & { enabled?: boolean }) =>
    apiFetch<Subscription>(`/receivers/${subId}`, { method: 'PATCH', body: JSON.stringify(rules) }),
  pauseReceiver: (subId: string) =>
    apiFetch<Subscription>(`/receivers/${subId}/pause`, { method: 'POST' }),
  resumeReceiver: (subId: string) =>
    apiFetch<Subscription>(`/receivers/${subId}/resume`, { method: 'POST' }),
  removeReceiver: (subId: string) => apiFetch<void>(`/receivers/${subId}`, { method: 'DELETE' }),
};

// ---------------------------------------------------------------------------
// Admins (Super Admin)
// ---------------------------------------------------------------------------
export const adminsApi = {
  list: () => apiFetch<Admin[]>('/admins'),
  create: (email: string, password: string) =>
    apiFetch<Admin>('/admins', { method: 'POST', body: JSON.stringify({ email, password }) }),
  setStatus: (id: string, status: UserStatus) =>
    apiFetch<Admin>(`/admins/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  resetPassword: (id: string, password: string) =>
    apiFetch<void>(`/admins/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  remove: (id: string) => apiFetch<void>(`/admins/${id}`, { method: 'DELETE' }),
};

// ---------------------------------------------------------------------------
// Monitoring
// ---------------------------------------------------------------------------
export interface AccountSnapshot {
  id: string;
  accountId: string;
  balance: string;
  equity: string;
  margin: string;
  openPositions: number;
  ts: string;
}

export interface HistoryQuery {
  status?: CopyStatus;
  symbol?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

export const monitoringApi = {
  copierEvents: (id: string, limit = 100) =>
    apiFetch<CopyEvent[]>(`/copiers/${id}/copy-events?limit=${limit}`),
  accountEvents: (id: string, limit = 100) =>
    apiFetch<CopyEvent[]>(`/accounts/${id}/copy-events?limit=${limit}`),
  snapshot: (id: string) => apiFetch<AccountSnapshot | null>(`/accounts/${id}/snapshot`),
  history: (q: HistoryQuery = {}) => {
    const p = new URLSearchParams();
    Object.entries(q).forEach(([k, v]) => v != null && v !== '' && p.set(k, String(v)));
    return apiFetch<{ items: CopyEvent[]; total: number }>(`/copy-events?${p.toString()}`);
  },
};

// ---------------------------------------------------------------------------
// Reports (FR-20) — money fields arrive as decimal strings, never floats
// ---------------------------------------------------------------------------
export type ReportBucket = 'day' | 'week' | 'month';

export interface ReportSummary {
  trades: number;
  wins: number;
  losses: number;
  breakEven: number;
  winRate: number;
  realizedPnl: string;
  grossProfit: string;
  grossLoss: string;
  profitFactor: number | null;
  avgPnl: string;
  bestTrade: string | null;
  worstTrade: string | null;
  maxDrawdown: string;
  volumeLots: string;
  opened: number;
  closed: number;
  failed: number;
  filtered: number;
  avgLatencyMs: number | null;
}

export interface ReportPeriod {
  period: string;
  start: string;
  trades: number;
  wins: number;
  losses: number;
  winRate: number;
  pnl: string;
  cumulativePnl: string;
}

export interface ReportSymbol {
  symbol: string;
  trades: number;
  wins: number;
  winRate: number;
  pnl: string;
  volumeLots: string;
}

export interface ReportRange {
  from: string | null;
  to: string | null;
  bucket: ReportBucket;
}

export interface AccountReport {
  account: { id: string; label: string; login: string; platform: Platform };
  range: ReportRange;
  summary: ReportSummary;
  unrealizedPnl: string | null;
  snapshotAt: string | null;
  periods: ReportPeriod[];
  symbols: ReportSymbol[];
  asSource: { events: number; receivers: number; aggregateReceiverPnl: string } | null;
}

export interface OverviewReport {
  range: ReportRange;
  summary: ReportSummary;
  periods: ReportPeriod[];
  symbols: ReportSymbol[];
  accounts: Array<{
    accountId: string;
    label: string;
    trades: number;
    wins: number;
    winRate: number;
    realizedPnl: string;
    maxDrawdown: string;
  }>;
}

export interface ReportQuery {
  from?: string;
  to?: string;
  bucket?: ReportBucket;
}

const reportQuery = (q: ReportQuery) => {
  const p = new URLSearchParams();
  Object.entries(q).forEach(([k, v]) => v != null && v !== '' && p.set(k, String(v)));
  return p.toString();
};

export const reportsApi = {
  overview: (q: ReportQuery = {}) => apiFetch<OverviewReport>(`/reports/overview?${reportQuery(q)}`),
  account: (id: string, q: ReportQuery = {}) =>
    apiFetch<AccountReport>(`/reports/accounts/${id}?${reportQuery(q)}`),
};

// ---------------------------------------------------------------------------
// Audit log (Super Admin) + runtime flags
// ---------------------------------------------------------------------------
export interface AuditLog {
  id: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  meta: unknown;
  ts: string;
  user: { email: string } | null;
}
export interface AuditQuery {
  action?: string;
  entityType?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}
export const auditApi = {
  list: (q: AuditQuery = {}) => {
    const p = new URLSearchParams();
    Object.entries(q).forEach(([k, v]) => v != null && v !== '' && p.set(k, String(v)));
    return apiFetch<{ items: AuditLog[]; total: number }>(`/audit-logs?${p.toString()}`);
  },
};

// ---------------------------------------------------------------------------
// In-app notifications (bell)
// ---------------------------------------------------------------------------
export type NotificationType = 'COPY_FAILED' | 'ACCOUNT_OFFLINE' | 'ACCOUNT_ONLINE' | 'INFO';
export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  meta: unknown;
  readAt: string | null;
  createdAt: string;
}
export const notificationsApi = {
  list: () => apiFetch<Notification[]>('/notifications'),
  unreadCount: () => apiFetch<{ count: number }>('/notifications/unread-count'),
  markRead: (id: string) => apiFetch<void>(`/notifications/${id}/read`, { method: 'POST' }),
  markAllRead: () => apiFetch<void>('/notifications/read-all', { method: 'POST' }),
};

export interface RuntimeInfo {
  liveTrading: boolean;
  simulationEnabled: boolean;
}
export const runtimeApi = {
  info: () => apiFetch<RuntimeInfo>('/runtime'),
};

// Dev-only simulation (disabled server-side when METAAPI_TOKEN is set).
export const simApi = {
  open: (copierId: string, body: { symbol?: string; side?: Side; lots?: number; sl?: number; tp?: number }) =>
    apiFetch<{ sourceTicket: string; copiedTo: number }>(`/dev/simulate/copiers/${copierId}/open`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  close: (copierId: string, sourceTicket: string) =>
    apiFetch<{ closed: number }>(`/dev/simulate/copiers/${copierId}/close`, {
      method: 'POST',
      body: JSON.stringify({ sourceTicket }),
    }),
};

// ---------------------------------------------------------------------------
// Settings (Super Admin) — MetaApi token
// ---------------------------------------------------------------------------
export const settingsApi = {
  status: () => apiFetch<MetaApiStatus>('/settings/metaapi'),
  set: (token: string, region: string) =>
    apiFetch<MetaApiStatus>('/settings/metaapi', { method: 'PUT', body: JSON.stringify({ token, region }) }),
  test: (token?: string, region?: string) =>
    apiFetch<{ ok: boolean; message: string; accounts?: number }>('/settings/metaapi/test', {
      method: 'POST',
      body: JSON.stringify({ token, region }),
    }),
  clear: () => apiFetch<MetaApiStatus>('/settings/metaapi', { method: 'DELETE' }),

  // ---- Email / SMTP ----
  smtpStatus: () => apiFetch<SmtpStatus>('/settings/smtp'),
  smtpSet: (body: SmtpInput) =>
    apiFetch<SmtpStatus>('/settings/smtp', { method: 'PUT', body: JSON.stringify(body) }),
  /** Tests whichever transport is active (Resend, or the stored SMTP config). */
  emailTest: (body: { to?: string }) =>
    apiFetch<{ ok: boolean; message: string }>('/settings/email/test', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  smtpTest: (body: Partial<SmtpInput> & { to?: string }) =>
    apiFetch<{ ok: boolean; message: string }>('/settings/smtp/test', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  smtpClear: () => apiFetch<SmtpStatus>('/settings/smtp', { method: 'DELETE' }),

  // ---- Oxapay (crypto payments) ----
  oxapayStatus: () => apiFetch<OxapayStatus>('/settings/oxapay'),
  oxapaySet: (body: OxapayInput) =>
    apiFetch<OxapayStatus>('/settings/oxapay', { method: 'PUT', body: JSON.stringify(body) }),
};

export interface OxapayStatus {
  enabled: boolean;
  sandbox: boolean;
  underpaidCoverage: string | null;
  lifetimeMinutes: number | null;
  feePaidByPayer: boolean;
  callbackUrl: string | null;
  returnUrl: string | null;
  description: string | null;
  thanksMessage: string | null;
  logoLightUrl: string | null;
  logoDarkUrl: string | null;
  themeMode: string | null;
  orgColor: string | null;
  configured: boolean;
  merchantKeyPreview: string | null;
  payoutKeyConfigured: boolean;
  updatedAt: string | null;
}

/** Any subset may be sent; a key field is only written when present (empty clears it). */
export interface OxapayInput {
  merchantKey?: string;
  payoutKey?: string;
  enabled?: boolean;
  sandbox?: boolean;
  underpaidCoverage?: string | null;
  lifetimeMinutes?: number;
  feePaidByPayer?: boolean;
  callbackUrl?: string;
  returnUrl?: string;
  description?: string;
  thanksMessage?: string;
  logoLightUrl?: string;
  logoDarkUrl?: string;
  themeMode?: string;
  orgColor?: string;
}

// ---------------------------------------------------------------------------
// Public (no auth) — quote requests and self-service registration
// ---------------------------------------------------------------------------

/** Like `apiFetch`, but never attaches a token or bounces to /login on 401. */
async function publicFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers ?? {}) },
  });
  if (!res.ok) throw new ApiError(res.status, await parseError(res));
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export type QuoteStatus = 'NEW' | 'IN_REVIEW' | 'QUOTED' | 'ACCEPTED' | 'DECLINED' | 'CLOSED';

export interface QuoteRequestInput {
  name: string;
  email: string;
  phone?: string;
  /** Product slug from the catalogue, when the enquiry is about an Expert Advisor. */
  productSlug?: string;
  /** Service slug from the catalogue, when the enquiry is about a service. */
  serviceSlug?: string;
  broker?: string;
  accountSize?: string;
  message: string;
}

export interface QuoteRequest {
  id: string;
  reference: string;
  productSlug: string | null;
  serviceSlug: string | null;
  broker: string | null;
  accountSize: string | null;
  message: string;
  status: QuoteStatus;
  /** Only ever set by an admin, and only visible to the requester. */
  quotedNote: string | null;
  quotedAt: string | null;
  createdAt: string;
}

export const quotesApi = {
  /** Open to logged-out visitors; the server links it to a user when one is signed in. */
  submit: (input: QuoteRequestInput) =>
    publicFetch<{ reference: string }>('/quotes', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  /** The signed-in customer's own requests. */
  mine: () => apiFetch<QuoteRequest[]>('/quotes/mine'),
};

export async function register(input: {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<AuthUser> {
  const data = await publicFetch<{ accessToken: string; refreshToken: string; user: AuthUser }>(
    '/auth/register',
    { method: 'POST', body: JSON.stringify(input) },
  );
  storeSession(data);
  return data.user;
}

// ---------------------------------------------------------------------------
// Customer portal
// ---------------------------------------------------------------------------
export type LicenseStatus = 'UNASSIGNED' | 'ACTIVE' | 'SUSPENDED' | 'REVOKED' | 'EXPIRED';

/**
 * An Expert Advisor the customer owns. `code` is the 9-character licence they
 * enter when linking a MetaTrader account.
 */
/**
 * The account the Expert Advisor is running on, as the EA itself reported it.
 * For self-installed EAs the customer never types any of this — the EA reads it
 * from the terminal and binds the licence on its first check-in.
 */
export interface EaLicenseActivation {
  id: string;
  accountLogin: string;
  accountType: 'DEMO' | 'REAL';
  broker: string | null;
  /** Null until the EA reports it (portal-pre-registered accounts). */
  server: string | null;
  platform: Platform;
  status: 'ACTIVE' | 'BLOCKED';
  eaVersion: string | null;
  balance: string | null;
  equity: string | null;
  openPositions: number;
  lastSeenAt: string | null;
  firstSeenAt: string;
}

export interface EaLicense {
  id: string;
  code: string;
  productSlug: string;
  productName: string;
  status: LicenseStatus;
  issuedAt: string;
  activatedAt: string | null;
  expiresAt: string | null;
  /** Legacy copier binding — null for self-installed EAs (all current products). */
  linkedAccount: { id: string; label: string; login: string; platform: Platform } | null;
  /** Present once the EA has checked in from the customer's own terminal. */
  eaActivation: EaLicenseActivation | null;
}

/** A downloadable file for a licence — the EA binary, a preset, or the member guide. */
export interface LicenseFile {
  key: string;
  filename: string;
  label: string;
  kind: 'ea' | 'preset' | 'guide';
  bytes: number;
  /** True for the preset flagged as the recommended starter. */
  recommended?: boolean;
}

export interface LicenseFiles {
  /** Release version, or null when no downloads exist for the product yet. */
  version: string | null;
  files: LicenseFile[];
}

/** The EA user agreement + whether the current customer has accepted it. */
export interface AgreementStatus {
  version: string;
  title: string;
  clauses: string[];
  accepted: boolean;
  acceptedAt: string | null;
}

/** One signed agreement, for the admin list. */
export interface AgreementRecord {
  id: string;
  version: string;
  acceptedAt: string;
  ip: string | null;
  user: { id: string; email: string; fullName: string | null };
}

/** Headline numbers for one active Expert Advisor. All money as decimal strings. */
export interface EaPerformance {
  licenseId: string;
  productName: string;
  accountLabel: string;
  /** ISO 4217 code for the trading account, e.g. USD. */
  currency: string;
  balance: string;
  equity: string;
  /** Today's return as a percentage of opening equity, e.g. 1.24 for +1.24%. */
  dailyRoiPct: number;
  dailyPnl: string;
  totalPnl: string;
  openPositions: number;
  trades: number;
  winRate: number;
  lastTradeAt: string | null;
  /** EA telemetry: whether the bot checked in within the last ~3h. */
  online: boolean;
  lastSeenAt: string | null;
  accountLogin: string;
  accountType: 'DEMO' | 'REAL';
  eaVersion: string | null;
}

/** One trade reported by the Expert Advisor. Money/price as decimal strings. */
export interface EaTradeRow {
  id: string;
  ticket: string;
  strategy: string | null;
  symbol: string;
  side: Side;
  lots: string;
  openPrice: string;
  openTime: string;
  sl: string | null;
  tp: string | null;
  closePrice: string | null;
  closeTime: string | null;
  profit: string | null;
  reason: string | null;
  open: boolean;
}

export interface LiveTrades {
  items: EaTradeRow[];
  openPositions: number;
  online: boolean;
  lastSeenAt: string | null;
}

export interface PortalOverview {
  activeBots: number;
  linkedAccounts: number;
  /** Currency the aggregate figures are reported in. */
  currency: string;
  totalEquity: string;
  dailyPnl: string;
  dailyRoiPct: number;
  performance: EaPerformance[];
}

export interface BrokerOffer {
  id: string;
  name: string;
  logo: string | null;
  blurb: string;
  /** Our affiliate link — the customer opens their account through this. */
  signupUrl: string;
  highlights: string[];
}

/** Customer KPI dashboard analytics. All money as 2dp decimal strings. */
export interface PortalDashboard {
  kpis: {
    activeBots: number;
    linkedAccounts: number;
    currency: string;
    totalEquity: string;
    totalBalance: string;
    totalPnl: string;
    dailyPnl: string;
    dailyRoiPct: number;
    openPositions: number;
    totalTrades: number;
    /** 0..1 */
    winRate: number;
  };
  windowDays: number;
  /** Daily realised P/L over the window, ascending. */
  dailySeries: { date: string; pnl: string; trades: number }[];
  bySymbol: { symbol: string; pnl: string; trades: number; winRate: number }[];
  byBot: {
    licenseId: string;
    productName: string;
    currency: string;
    equity: string;
    totalPnl: string;
    dailyPnl: string;
    trades: number;
    winRate: number;
    online: boolean;
  }[];
}

export const portalApi = {
  overview: () => apiFetch<PortalOverview>('/portal/overview'),
  dashboard: () => apiFetch<PortalDashboard>('/portal/dashboard'),
  licenses: () => apiFetch<EaLicense[]>('/portal/licenses'),
  license: (id: string) => apiFetch<EaLicense>(`/portal/licenses/${id}`),
  /** The EA binary + preset files downloadable for a licence the customer owns. */
  licenseFiles: (licenseId: string) =>
    apiFetch<LicenseFiles>(`/portal/licenses/${licenseId}/files`),
  /** Download one file (EA or preset) through an authenticated request. */
  downloadLicenseFile: (licenseId: string, filename: string) =>
    downloadFile(
      `/portal/licenses/${licenseId}/download/${encodeURIComponent(filename)}`,
      filename,
    ),
  performance: (licenseId: string) =>
    apiFetch<EaPerformance>(`/portal/licenses/${licenseId}/performance`),
  /** The trade statement for one Expert Advisor (EA telemetry, newest first). */
  statement: (licenseId: string, limit = 100) =>
    apiFetch<{ items: EaTradeRow[]; total: number }>(
      `/portal/licenses/${licenseId}/statement?limit=${limit}`,
    ),
  /** The EA's current open positions — the live view. */
  liveTrades: (licenseId: string) =>
    apiFetch<LiveTrades>(`/portal/licenses/${licenseId}/live`),
  /** The customer's own MetaTrader accounts. */
  accounts: () => apiFetch<AccountMini[]>('/portal/accounts'),
  /**
   * Bind a licence to a MetaTrader account. The server validates the code,
   * provisions the account and attaches the Expert Advisor.
   */
  linkAccount: (input: {
    licenseCode: string;
    label: string;
    login: string;
    password: string;
    server: string;
    platform: Platform;
  }) => apiFetch<AccountMini>('/portal/accounts', { method: 'POST', body: JSON.stringify(input) }),
  unlinkAccount: (id: string) => apiFetch<void>(`/portal/accounts/${id}`, { method: 'DELETE' }),
  brokers: () => apiFetch<BrokerOffer[]>('/portal/brokers'),

  // --- User agreement (must be accepted before any download) ---
  agreement: () => apiFetch<AgreementStatus>('/agreements/me'),
  acceptAgreement: () =>
    apiFetch<{ accepted: boolean; version: string; acceptedAt: string }>('/agreements/accept', {
      method: 'POST',
    }),

  // --- Expert Advisor activation (self-installed model) ---
  activationOverview: () => apiFetch<ActivationOverview>('/portal/activation'),
  activate: (input: { productSlug: string; accountLogin: string; accountType: 'DEMO' | 'REAL' }) =>
    apiFetch<ActivateResult>('/portal/activate', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  removeActivation: (activationId: string) =>
    apiFetch<void>(`/portal/activations/${activationId}`, { method: 'DELETE' }),

  // --- Invoices (rendered + printed to PDF in the browser) ---
  invoices: () => apiFetch<InvoiceListItem[]>('/portal/invoices'),
  invoice: (id: string) => apiFetch<InvoiceDetail>(`/portal/invoices/${id}`),
};

export interface InvoiceListItem {
  id: string;
  number: string;
  amount: string;
  currency: string;
  issuedAt: string;
  reference: string | null;
  productName: string | null;
  accounts: number | null;
  status: OrderStatus | null;
}

export interface InvoiceDetail {
  id: string;
  number: string;
  issuedAt: string;
  currency: string;
  status: OrderStatus;
  buyer: { email: string | null; name: string | null };
  order: {
    reference: string;
    productName: string;
    accounts: number;
    subtotal: string;
    discount: string;
    total: string;
    couponCode: string | null;
    paidAt: string | null;
    createdAt: string;
  };
  items: { label: string; quantity: number; unitAmount: string; amount: string }[];
}

/** Per-product licence capacity on the activation page. */
export interface ActivationProduct {
  slug: string;
  name: string;
  owned: number;
  used: number;
  available: number;
}

/** One activated trading account (one licence = one account). */
export interface ActivatedAccount {
  activationId: string;
  licenseId: string;
  productSlug: string;
  productName: string;
  accountLogin: string;
  accountType: 'DEMO' | 'REAL';
  server: string | null;
  platform: Platform;
  status: 'ACTIVE' | 'BLOCKED';
  eaVersion: string | null;
  online: boolean;
  lastSeenAt: string | null;
  activatedAt: string | null;
  expiresAt: string | null;
  isTrial: boolean;
  trialDaysLeft: number | null;
}

export interface ActivationOverview {
  products: ActivationProduct[];
  accounts: ActivatedAccount[];
  addonDiscountPct: number;
}

export interface ActivateResult {
  activationId: string;
  licenseId: string;
  productSlug: string;
  productName: string;
  accountLogin: string;
  accountType: 'DEMO' | 'REAL';
}

/** The typed body a capacity error carries, for the "buy another" prompt. */
export interface CapacityError {
  code: 'NO_LICENCE_AVAILABLE' | 'PRODUCT_NOT_OWNED';
  message: string;
  productSlug: string;
  productName: string;
  owned: number;
}

/** Reads a capacity error off an ApiError, or null if it isn't one. */
export function capacityError(err: unknown): CapacityError | null {
  if (!(err instanceof ApiError) || err.status !== 409) return null;
  const inner = (err.body as { message?: unknown } | null)?.message;
  if (inner && typeof inner === 'object' && 'code' in inner) {
    const c = inner as CapacityError;
    if (c.code === 'NO_LICENCE_AVAILABLE' || c.code === 'PRODUCT_NOT_OWNED') return c;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Pricing — admin-configurable product prices (public read, admin write)
// ---------------------------------------------------------------------------

export interface ProductPriceView {
  productSlug: string;
  productName: string;
  /** Decimal strings, 2dp — never parse to a float for money display/maths. */
  basePrice: string;
  /** Promo price everyone pays (first account), or null. When set it is below
   *  basePrice, which becomes the struck-through list price. */
  salePrice: string | null;
  extraAccountPrice: string;
  currency: string;
  active: boolean;
  updatedAt: string;
}

export interface PriceQuoteLine {
  label: string;
  quantity: number;
  unitAmount: string;
  amount: string;
}

export interface PriceQuote {
  productSlug: string;
  productName: string;
  currency: string;
  accounts: number;
  extraAccounts: number;
  unitBase: string;
  unitExtra: string;
  subtotal: string;
  total: string;
  lineItems: PriceQuoteLine[];
}

/** Staff: all signed user agreements (admin Agreements page). */
export const adminAgreementsApi = {
  list: () => apiFetch<AgreementRecord[]>('/agreements'),
};

export const pricingApi = {
  /** Public: active product prices for the marketing site + checkout. */
  list: () => publicFetch<ProductPriceView[]>('/pricing'),
  /** Public: price a purchase of N accounts. */
  quote: (slug: string, accounts: number) =>
    publicFetch<PriceQuote>(`/pricing/${slug}/quote?accounts=${accounts}`),
  /** Admin: every row (including inactive) for the pricing editor. */
  listAll: () => apiFetch<ProductPriceView[]>('/pricing/admin/all'),
  /** Admin: set a product's price. */
  set: (
    slug: string,
    input: {
      basePrice: string;
      extraAccountPrice: string;
      /** Omit to leave unchanged; "" to clear the sale; else a value below base. */
      salePrice?: string;
      currency?: string;
      active?: boolean;
    },
  ) => apiFetch<ProductPriceView>(`/pricing/${slug}`, { method: 'PUT', body: JSON.stringify(input) }),
};

// ---------------------------------------------------------------------------
// Public performance showcase — the one admin-selected "house account"
// ---------------------------------------------------------------------------

/** When no account is flagged as the public showcase. */
export interface ShowcaseUnavailable {
  available: false;
}

/** Anonymised live performance of the showcase account. Money as 2dp strings. */
export interface ShowcaseSummary {
  available: true;
  productSlug: string;
  productName: string;
  accountType: 'DEMO' | 'REAL';
  eaVersion: string | null;
  currency: string;
  /** ISO timestamp the account first came online. */
  since: string;
  online: boolean;
  lastSeenAt: string | null;
  balance: string | null;
  equity: string | null;
  totalPnl: string;
  dailyPnl: string;
  winRate: number;
  closedTrades: number;
  openPositions: number;
  openTrades: EaTradeRow[];
}

export type Showcase = ShowcaseSummary | ShowcaseUnavailable;

export const showcaseApi = {
  /** Public: headline stats + live open positions for the showcase account. */
  summary: () => publicFetch<Showcase>('/showcase'),
  /** Public: paged closed-trade history for the showcase account. */
  statement: (limit = 100, offset = 0) =>
    publicFetch<{ items: EaTradeRow[]; total: number }>(
      `/showcase/statement?limit=${limit}&offset=${offset}`,
    ),
};

/** Format a decimal money string + ISO currency for display, e.g. "$1,600". */
export function formatMoney(amount: string, currency = 'USD'): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return `${amount} ${currency}`;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    }).format(n);
  } catch {
    return `${amount} ${currency}`;
  }
}

// ---------------------------------------------------------------------------
// Mobile sign-in (one-time code by SMS)
// ---------------------------------------------------------------------------
export interface OtpRequestResult {
  sent: true;
  expiresInSeconds: number;
  resendAfterSeconds: number;
}

/**
 * Verification either signs you in, or tells us the number is new and needs a
 * name before an account can be created.
 */
export type OtpVerifyResult =
  | { status: 'SIGNED_IN'; user: AuthUser }
  | { status: 'PROFILE_REQUIRED'; phone: string };

export const otpApi = {
  /**
   * Always resolves the same way for a known and an unknown number — the API
   * will not confirm whether a mobile has an account, so nothing here can be
   * used to harvest the customer list.
   */
  request: (phone: string) =>
    publicFetch<OtpRequestResult>('/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    }),

  async verify(phone: string, code: string, fullName?: string): Promise<OtpVerifyResult> {
    const data = await publicFetch<
      | { status: 'SIGNED_IN'; accessToken: string; refreshToken: string; user: AuthUser }
      | { status: 'PROFILE_REQUIRED'; phone: string }
    >('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ phone, code, ...(fullName ? { fullName } : {}) }),
    });

    if (data.status === 'PROFILE_REQUIRED') return data;
    storeSession(data);
    return { status: 'SIGNED_IN', user: data.user };
  },
};

// ---------------------------------------------------------------------------
// Admin: platform users
// ---------------------------------------------------------------------------
export interface PlatformUser {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  role: Role;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
  _count: { licenses: number; ownedAccounts: number; quoteRequests: number };
}

export interface PlatformUserDetail extends PlatformUser {
  licenses: EaLicense[];
  ownedAccounts: (AccountMini & { server: string; currency: string; createdAt: string })[];
  quoteRequests: {
    id: string;
    reference: string;
    productSlug: string | null;
    serviceSlug: string | null;
    status: QuoteStatus;
    createdAt: string;
  }[];
  sessions: {
    id: string;
    userAgent: string | null;
    ip: string | null;
    createdAt: string;
    lastUsedAt: string;
  }[];
}

export interface UserQuery {
  role?: Role;
  status?: UserStatus;
  q?: string;
  limit?: number;
  offset?: number;
}

export interface PlatformStats {
  customers: number;
  activeCustomers: number;
  staff: number;
  licenses: number;
  activeLicenses: number;
  openQuotes: number;
}

export const usersApi = {
  list: (q: UserQuery = {}) => {
    const p = new URLSearchParams();
    Object.entries(q).forEach(([k, v]) => v != null && v !== '' && p.set(k, String(v)));
    return apiFetch<{ items: PlatformUser[]; total: number }>(`/users?${p.toString()}`);
  },
  stats: () => apiFetch<PlatformStats>('/users/stats'),
  get: (id: string) => apiFetch<PlatformUserDetail>(`/users/${id}`),
  setStatus: (id: string, status: UserStatus, reason?: string) =>
    apiFetch<{ user: PlatformUser; pausedSubscriptions: number; revokedSessions: number }>(
      `/users/${id}/status`,
      { method: 'PATCH', body: JSON.stringify({ status, reason }) },
    ),
  resetPassword: (id: string, password: string) =>
    apiFetch<void>(`/users/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  revokeSessions: (id: string) =>
    apiFetch<{ revoked: number }>(`/users/${id}/revoke-sessions`, { method: 'POST' }),
  remove: (id: string) => apiFetch<void>(`/users/${id}`, { method: 'DELETE' }),
};

// ---------------------------------------------------------------------------
// Admin: quotations
// ---------------------------------------------------------------------------
export interface AdminQuoteRequest extends QuoteRequest {
  userId: string | null;
  name: string;
  email: string;
  phone: string | null;
  quotedById: string | null;
  updatedAt: string;
}

export const adminQuotesApi = {
  list: (status?: QuoteStatus) =>
    apiFetch<AdminQuoteRequest[]>(`/quotes${status ? `?status=${status}` : ''}`),
  update: (id: string, body: { status?: QuoteStatus; quotedNote?: string }) =>
    apiFetch<AdminQuoteRequest>(`/quotes/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
};

// ---------------------------------------------------------------------------
// Admin: licences
// ---------------------------------------------------------------------------
export interface AdminLicense extends Omit<EaLicense, 'linkedAccount' | 'eaActivation'> {
  user: { id: string; email: string; fullName: string | null };
  linkedAccount: { id: string; label: string; login: string; platform: Platform } | null;
}

export const adminLicensesApi = {
  list: (userId?: string) =>
    apiFetch<AdminLicense[]>(`/licenses${userId ? `?userId=${userId}` : ''}`),
  issue: (body: { userId: string; productSlug: string; expiresAt?: string }) =>
    apiFetch<AdminLicense>('/licenses', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: string, body: { status?: LicenseStatus; expiresAt?: string }) =>
    apiFetch<AdminLicense>(`/licenses/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
};

// ---------------------------------------------------------------------------
// Admin: partner brokers
// ---------------------------------------------------------------------------
export interface AdminBroker extends BrokerOffer {
  sortOrder: number;
  published: boolean;
}

export interface BrokerInput {
  name: string;
  blurb: string;
  signupUrl: string;
  logo?: string;
  highlights?: string[];
  sortOrder?: number;
  published?: boolean;
}

export const adminBrokersApi = {
  list: () => apiFetch<AdminBroker[]>('/brokers'),
  create: (body: BrokerInput) =>
    apiFetch<AdminBroker>('/brokers', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: string, body: Partial<BrokerInput>) =>
    apiFetch<AdminBroker>(`/brokers/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (id: string) => apiFetch<void>(`/brokers/${id}`, { method: 'DELETE' }),
};

// ---------------------------------------------------------------------------
// EA licensing monitor — live view of running Expert Advisors and their trades
// ---------------------------------------------------------------------------
export interface EaActivation {
  id: string;
  account: string;
  accountType: 'DEMO' | 'REAL';
  broker: string | null;
  server: string;
  platform: Platform;
  status: 'ACTIVE' | 'BLOCKED';
  eaVersion: string | null;
  /** Whether this installation is the public performance showcase. */
  showcase: boolean;
  balance: string | null;
  equity: string | null;
  openPositions: number;
  lastSeenAt: string | null;
  online: boolean;
  tradeCount: number;
  customer: { email: string; fullName: string | null } | null;
  product: string;
  licenseCode: string;
}

export interface EaTrade {
  id: string;
  ticket: string;
  strategy: string | null;
  symbol: string;
  side: Side;
  lots: string;
  openPrice: string;
  openTime: string;
  sl: string | null;
  tp: string | null;
  closePrice: string | null;
  closeTime: string | null;
  profit: string | null;
  reason: string | null;
  open: boolean;
}

export const eaApi = {
  activations: () => apiFetch<EaActivation[]>('/ea/activations'),
  trades: (id: string, limit = 200) => apiFetch<EaTrade[]>(`/ea/activations/${id}/trades?limit=${limit}`),
  /** Admin: make this activation the public showcase (or clear it). */
  setShowcase: (id: string, on: boolean) =>
    apiFetch<{ id: string; showcase: boolean }>(`/ea/activations/${id}/showcase`, {
      method: 'PATCH',
      body: JSON.stringify({ on }),
    }),
};

// ---------------------------------------------------------------------------
// Checkout — self-serve purchase (customer)
// ---------------------------------------------------------------------------

export interface CheckoutQuote {
  productSlug: string;
  productName: string;
  currency: string;
  accounts: number;
  subtotal: string;
  discount: string;
  total: string;
  coupon: { code: string; applied: boolean } | null;
  lineItems: { label: string; quantity: number; unitAmount: string; amount: string }[];
}

export type OrderStatus =
  | 'PENDING'
  | 'AWAITING_PAYMENT'
  | 'PAID'
  | 'FULFILLED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'FAILED';

export interface OrderView {
  id: string;
  reference: string;
  productSlug: string;
  productName: string;
  accounts: number;
  currency: string;
  subtotal: string;
  discount: string;
  total: string;
  couponCode: string | null;
  status: OrderStatus;
  paymentUrl: string | null;
  paymentStatus: string | null;
  createdAt: string;
  paidAt: string | null;
}

export const checkoutApi = {
  quote: (input: { productSlug: string; accounts: number; couponCode?: string }) =>
    apiFetch<CheckoutQuote>('/checkout/quote', { method: 'POST', body: JSON.stringify(input) }),
  create: (input: {
    productSlug: string;
    accounts: number;
    couponCode?: string;
    idempotencyKey?: string;
  }) => apiFetch<OrderView>('/checkout', { method: 'POST', body: JSON.stringify(input) }),
  orders: () => apiFetch<OrderView[]>('/checkout/orders'),
  order: (id: string) => apiFetch<OrderView>(`/checkout/orders/${id}`),

  // --- Additional accounts (50% off the base price) for an owned product ---
  addonQuote: (input: { productSlug: string; accounts: number }) =>
    apiFetch<CheckoutQuote>('/checkout/addon/quote', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  createAddon: (input: { productSlug: string; accounts: number; idempotencyKey?: string }) =>
    apiFetch<OrderView>('/checkout/addon', { method: 'POST', body: JSON.stringify(input) }),

  // --- Forex VPS subscription (Oxapay) ---
  createVps: (input: {
    plan: 'W1' | 'W2' | 'W3' | 'W4';
    cycle: 'monthly' | 'annual';
    idempotencyKey?: string;
  }) => apiFetch<OrderView>('/checkout/vps', { method: 'POST', body: JSON.stringify(input) }),
};

// ---------------------------------------------------------------------------
// Forex VPS
// ---------------------------------------------------------------------------

export type VpsStatus = 'PENDING_SETUP' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED' | 'EXPIRED';

/** A customer's own VPS subscription (credentials present once ACTIVE). */
export interface VpsSubscription {
  id: string;
  plan: string;
  planName: string;
  cycle: string;
  status: VpsStatus;
  dueBy: string;
  host: string | null;
  port: number | null;
  username: string | null;
  password: string | null;
  notes: string | null;
  provisionedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  reference: string | null;
  amount: string | null;
  currency: string;
}

/** Admin view of a VPS order, with the customer + decrypted credentials. */
export interface AdminVps extends VpsSubscription {
  overdue: boolean;
  provisioned: boolean;
  customer: { email: string; name: string | null } | null;
}

export interface ProvisionVpsInput {
  host: string;
  port: number;
  username: string;
  password: string;
  notes?: string;
  expiresAt?: string;
}

export const vpsApi = {
  /** The customer's own VPS subscriptions. */
  list: () => apiFetch<VpsSubscription[]>('/portal/vps'),
};

export const adminVpsApi = {
  list: (status?: string) =>
    apiFetch<AdminVps[]>(`/vps${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  provision: (id: string, input: ProvisionVpsInput) =>
    apiFetch<{ id: string; status: VpsStatus }>(`/vps/${id}/provision`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  setStatus: (id: string, status: VpsStatus) =>
    apiFetch<{ id: string; status: VpsStatus }>(`/vps/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};

// Admin: all customer orders (bot, add-on, VPS). OrderStatus is defined above.
export type OrderKind = 'BOT' | 'VPS';

export interface AdminOrder {
  id: string;
  reference: string;
  kind: OrderKind;
  productName: string;
  productSlug: string;
  accounts: number;
  billingCycle: string | null;
  currency: string;
  subtotal: string;
  discount: string;
  total: string;
  couponCode: string | null;
  status: OrderStatus;
  paymentStatus: string | null;
  buyerEmail: string | null;
  buyerName: string | null;
  licenseCount: number;
  vpsStatus: string | null;
  createdAt: string;
  paidAt: string | null;
}

export const adminOrdersApi = {
  list: (status?: string) =>
    apiFetch<AdminOrder[]>(`/orders${status ? `?status=${encodeURIComponent(status)}` : ''}`),
};

// ---------------------------------------------------------------------------
// Announcements (dashboard banners)
// ---------------------------------------------------------------------------

export type AnnouncementLevel = 'INFO' | 'SUCCESS' | 'WARNING' | 'CRITICAL';

export interface ActiveAnnouncement {
  id: string;
  title: string;
  body: string | null;
  level: AnnouncementLevel;
  createdAt: string;
}

export interface AdminAnnouncement extends ActiveAnnouncement {
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
  updatedAt: string;
  createdBy: { email: string; fullName: string | null } | null;
}

export interface AnnouncementInput {
  title: string;
  body?: string;
  level?: AnnouncementLevel;
  active?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
}

export const announcementsApi = {
  active: () => apiFetch<ActiveAnnouncement[]>('/announcements/active'),
};

export const adminAnnouncementsApi = {
  list: () => apiFetch<AdminAnnouncement[]>('/announcements'),
  create: (input: AnnouncementInput) =>
    apiFetch<AdminAnnouncement>('/announcements', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: string, input: Partial<AnnouncementInput>) =>
    apiFetch<AdminAnnouncement>(`/announcements/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  remove: (id: string) => apiFetch<void>(`/announcements/${id}`, { method: 'DELETE' }),
};

// ---------------------------------------------------------------------------
// Coupons (admin)
// ---------------------------------------------------------------------------

export interface CouponView {
  id: string;
  code: string;
  productSlug: string | null;
  priceOverride: string;
  currency: string;
  expiresAt: string | null;
  maxUses: number | null;
  usedCount: number;
  active: boolean;
  note: string | null;
  createdAt: string;
}

export interface CouponInput {
  code: string;
  productSlug?: string | null;
  priceOverride: string;
  currency?: string;
  expiresAt?: string | null;
  maxUses?: number | null;
  active?: boolean;
  note?: string;
}

export const couponsApi = {
  list: () => apiFetch<CouponView[]>('/coupons'),
  create: (body: CouponInput) =>
    apiFetch<CouponView>('/coupons', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: string, body: Partial<CouponInput>) =>
    apiFetch<CouponView>(`/coupons/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (id: string) => apiFetch<void>(`/coupons/${id}`, { method: 'DELETE' }),
};
