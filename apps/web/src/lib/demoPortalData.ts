/**
 * Sample data for the customer portal.
 *
 * The portal is built against the real `portalApi`. Until the backend routes
 * exist (and a Postgres instance to back them), every call 404s and the pages
 * would render nothing but error states — so `portalData` falls back to this
 * and flips a flag that puts a "preview data" banner on screen.
 *
 * This is never a silent substitute: if the API answers, the API wins, and the
 * banner disappears. Delete this file once /portal/* is live.
 */
import type {
  AccountMini,
  BrokerOffer,
  EaLicense,
  EaPerformance,
  EaTradeRow,
  LiveTrades,
  PortalDashboard,
  PortalOverview,
  QuoteRequest,
} from './api';

const day = 86_400_000;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

export const demoAccounts: AccountMini[] = [
  {
    id: 'acc-demo-1',
    label: 'Exness — Live',
    login: '412 889 03',
    server: 'Exness-MT5Real8',
    platform: 'MT5',
    status: 'CONNECTED',
    marginMode: 'hedging',
  },
  {
    id: 'acc-demo-2',
    label: 'IC Markets — Live',
    login: '308 771 55',
    server: 'ICMarketsSC-MT5',
    platform: 'MT5',
    status: 'CONNECTED',
    marginMode: 'netting',
  },
];

export const demoLicenses: EaLicense[] = [
  {
    id: 'lic-demo-1',
    code: 'K7M4XQ2R9',
    productSlug: 'scalper',
    productName: 'TradeFx Scalper',
    status: 'ACTIVE',
    issuedAt: ago(62 * day),
    activatedAt: ago(61 * day),
    expiresAt: null,
    linkedAccount: null,
    eaActivation: {
      id: 'act-demo-1',
      accountLogin: '41288903',
      accountType: 'REAL',
      broker: 'Exness',
      server: 'Exness-MT5Real8',
      platform: 'MT5',
      status: 'ACTIVE',
      eaVersion: '1.11',
      balance: '10240.50',
      equity: '10315.80',
      openPositions: 1,
      lastSeenAt: ago(4 * 60 * 1000),
      firstSeenAt: ago(61 * day),
    },
  },
  {
    id: 'lic-demo-2',
    code: 'B3H8WD5T6',
    productSlug: 'infinity',
    productName: 'TradeFx Infinity',
    status: 'ACTIVE',
    issuedAt: ago(28 * day),
    activatedAt: ago(27 * day),
    expiresAt: null,
    linkedAccount: null,
    eaActivation: {
      id: 'act-demo-2',
      accountLogin: '30877155',
      accountType: 'REAL',
      broker: 'IC Markets',
      server: 'ICMarketsSC-MT5',
      platform: 'MT5',
      status: 'ACTIVE',
      eaVersion: '1.11',
      balance: '5120.00',
      equity: '5098.20',
      openPositions: 0,
      lastSeenAt: ago(12 * 60 * 1000),
      firstSeenAt: ago(27 * day),
    },
  },
  {
    id: 'lic-demo-3',
    code: 'P9N2GF4V7',
    productSlug: 'heddge',
    productName: 'TradeFx Heddge',
    status: 'UNASSIGNED',
    issuedAt: ago(2 * day),
    activatedAt: null,
    expiresAt: null,
    linkedAccount: null,
    eaActivation: null,
  },
];

export const demoPerformance: EaPerformance[] = [
  {
    licenseId: 'lic-demo-1',
    productName: 'TradeFx Scalper',
    accountLabel: 'Exness — Live',
    currency: 'USD',
    balance: '12480.55',
    equity: '12612.10',
    dailyRoiPct: 1.06,
    dailyPnl: '131.55',
    totalPnl: '2480.55',
    openPositions: 2,
    trades: 318,
    winRate: 0.641,
    lastTradeAt: ago(1_800_000),
    online: true,
    lastSeenAt: ago(120_000),
    accountLogin: '555123',
    accountType: 'REAL',
    eaVersion: '1.11',
  },
  {
    licenseId: 'lic-demo-2',
    productName: 'TradeFx Infinity',
    accountLabel: 'IC Markets — Live',
    currency: 'USD',
    balance: '8150.00',
    equity: '8093.40',
    dailyRoiPct: -0.69,
    dailyPnl: '-56.60',
    totalPnl: '1150.00',
    openPositions: 1,
    trades: 96,
    winRate: 0.583,
    lastTradeAt: ago(5_400_000),
    online: false,
    lastSeenAt: ago(7_200_000),
    accountLogin: '778420',
    accountType: 'REAL',
    eaVersion: '1.11',
  },
];

export const demoOverview: PortalOverview = {
  activeBots: 2,
  linkedAccounts: 2,
  currency: 'USD',
  totalEquity: '20705.50',
  dailyPnl: '74.95',
  dailyRoiPct: 0.36,
  performance: demoPerformance,
};

const SYMBOLS = ['XAUUSD', 'EURUSD', 'GBPUSD', 'USDJPY', 'GBPJPY', 'AUDUSD'];

/** Deterministic pseudo-random so the statement does not reshuffle on re-render. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const STRATEGIES = ['S13', 'S10', 'S12', 'S1'];

export function demoStatement(licenseId: string, count = 40): EaTradeRow[] {
  const rnd = seeded(licenseId.length * 7919 + 13);
  return Array.from({ length: count }, (_, i) => {
    const win = rnd() > 0.38;
    const magnitude = Number((rnd() * 140 + 6).toFixed(2));
    const openPrice = Number((2600 + rnd() * 80).toFixed(2));
    return {
      id: `tr-${licenseId}-${i}`,
      ticket: String(90_000_000 + i * 41),
      strategy: STRATEGIES[Math.floor(rnd() * STRATEGIES.length)],
      symbol: SYMBOLS[Math.floor(rnd() * SYMBOLS.length)],
      side: rnd() > 0.5 ? 'BUY' : 'SELL',
      lots: (Math.floor(rnd() * 8 + 1) / 100).toFixed(2),
      openPrice: openPrice.toFixed(2),
      openTime: ago(i * 3_600_000 + Math.floor(rnd() * 900_000) + 1_800_000),
      sl: null,
      tp: null,
      closePrice: (openPrice + (win ? 1 : -1) * rnd() * 5).toFixed(2),
      closeTime: ago(i * 3_600_000 + Math.floor(rnd() * 400_000)),
      profit: (win ? magnitude : -magnitude).toFixed(2),
      reason: win ? 'TP' : 'SL',
      open: false,
    } satisfies EaTradeRow;
  });
}

export function demoLiveTrades(licenseId: string): LiveTrades {
  const rnd = seeded(licenseId.length * 104729 + 5);
  const items: EaTradeRow[] = Array.from({ length: 2 }, (_, i) => {
    const openPrice = Number((2600 + rnd() * 80).toFixed(2));
    return {
      id: `live-${licenseId}-${i}`,
      ticket: String(95_000_000 + i),
      strategy: STRATEGIES[i % 2],
      symbol: 'XAUUSD',
      side: rnd() > 0.5 ? 'BUY' : 'SELL',
      lots: (Math.floor(rnd() * 5 + 1) / 100).toFixed(2),
      openPrice: openPrice.toFixed(2),
      openTime: ago(Math.floor(rnd() * 3_600_000)),
      sl: (openPrice - 8).toFixed(2),
      tp: (openPrice + 12).toFixed(2),
      closePrice: null,
      closeTime: null,
      profit: ((rnd() - 0.4) * 40).toFixed(2),
      reason: null,
      open: true,
    } satisfies EaTradeRow;
  });
  return { items, openPositions: items.length, online: true, lastSeenAt: ago(90_000) };
}

/** A professional-looking 180-day analytics fixture for the KPI dashboard preview. */
export const demoDashboard: PortalDashboard = (() => {
  const WINDOW = 180;
  const rnd = seeded(424242);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const dailySeries = Array.from({ length: WINDOW }, (_, i) => {
    const d = new Date(today.getTime() - (WINDOW - 1 - i) * day);
    // Gentle positive drift with noise; the occasional flat/quiet day.
    const active = rnd() > 0.18;
    const base = active ? (rnd() - 0.42) * 160 : 0;
    const trades = active ? Math.floor(rnd() * 7) + 1 : 0;
    return { date: d.toISOString().slice(0, 10), pnl: base.toFixed(2), trades };
  });

  const symWeights: Record<string, number> = {
    XAUUSD: 1980, EURUSD: 540, GBPJPY: 410, USDJPY: 260, GBPUSD: 190, AUDUSD: -120,
  };
  const bySymbol = Object.entries(symWeights).map(([symbol, pnl]) => ({
    symbol,
    pnl: pnl.toFixed(2),
    trades: Math.floor(Math.abs(pnl) / 9) + 8,
    winRate: pnl >= 0 ? 0.6 + rnd() * 0.12 : 0.41 + rnd() * 0.08,
  }));

  const byBot = demoPerformance.map((p) => ({
    licenseId: p.licenseId,
    productName: p.productName,
    currency: p.currency,
    equity: p.equity,
    totalPnl: p.totalPnl,
    dailyPnl: p.dailyPnl,
    trades: p.trades,
    winRate: p.winRate,
    online: p.online,
  }));

  return {
    kpis: {
      activeBots: 2,
      linkedAccounts: 2,
      currency: 'USD',
      totalEquity: '20705.50',
      totalBalance: '20630.55',
      totalPnl: '3630.55',
      dailyPnl: '74.95',
      dailyRoiPct: 0.36,
      openPositions: 3,
      totalTrades: 414,
      winRate: 0.628,
    },
    windowDays: WINDOW,
    dailySeries,
    bySymbol,
    byBot,
  };
})();

export const demoQuotes: QuoteRequest[] = [
  {
    id: 'q-demo-1',
    reference: 'TFX-4821',
    productSlug: 'heddge',
    serviceSlug: null,
    broker: 'Exness',
    accountSize: '$5,000 – $25,000',
    message: 'Interested in running Heddge alongside Scalper on a second account.',
    status: 'QUOTED',
    quotedNote: 'Quote sent by email on 18 Sep. Valid for 14 days.',
    quotedAt: ago(2 * day),
    createdAt: ago(4 * day),
  },
  {
    id: 'q-demo-2',
    reference: 'TFX-4655',
    productSlug: null,
    serviceSlug: 'trading-vps',
    broker: null,
    accountSize: null,
    message: 'Need a VPS close to the London data centre for two terminals.',
    status: 'NEW',
    quotedNote: null,
    quotedAt: null,
    createdAt: ago(1 * day),
  },
];

export const demoBrokers: BrokerOffer[] = [
  {
    id: 'brk-1',
    name: 'Partner Broker',
    logo: null,
    blurb:
      'Our default partner for new accounts. MT4 and MT5, hedging enabled, and we can support the account directly because we see it on our side.',
    signupUrl: 'https://example.com/partner-signup?ref=tradefx',
    highlights: [
      'MT4 and MT5, hedging enabled',
      'Accounts usually approved same day',
      'Works with every TradeFx Expert Advisor',
      'We can assist with setup directly',
    ],
  },
];
