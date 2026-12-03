/**
 * Sanket's Gold (current release) backtest — the full 13-strategy system.
 *
 * Source: docs/Monthly_Report.md. MetaTrader 5 Strategy Tester, Vantage
 * XAUUSD+, 1-minute OHLC modelling, Jan 2023 → Nov 2026, $1,000 start,
 * news filter on, tighten-stop rule, current release defaults.
 *
 * Two money-management tracks from the same trade stream:
 *   - "fixed": every trade is a fixed 0.01 lot (SanketsGold_1000_Standard.set)
 *   - "auto":  each trade risks 1% of the balance, so profit compounds
 *              (SanketsGold_1000_Compound.set)
 *
 * This is a generated snapshot: replace it wholesale rather than editing a
 * number by hand. Percentages are the month's profit over its opening balance.
 */

export const BACKTEST_DEPOSIT = 1000;
export const BACKTEST_PERIOD = 'Jan 2023 – Nov 2026';

export type Track = 'fixed' | 'auto';

export interface TrackSummary {
  /** Final balance at the end of the period. */
  final: number;
  /** Net profit over the whole period. */
  net: number;
  maxDrawdownPct: number;
  winRate: number;
}

export const summary: Record<Track, TrackSummary> = {
  fixed: { final: 12162, net: 11162, maxDrawdownPct: 18.5, winRate: 72 },
  auto: { final: 21253, net: 20253, maxDrawdownPct: 19.6, winRate: 72 },
};

export interface YearRow {
  year: string;
  fixedNet: number;
  fixedPct: number;
  fixedMonths: string; // "+/−", e.g. "7/5"
  autoNet: number;
  autoPct: number;
  autoMonths: string;
}

export const years: YearRow[] = [
  { year: '2023', fixedNet: 896, fixedPct: 90, fixedMonths: '7/5', autoNet: 1087, autoPct: 109, autoMonths: '8/4' },
  { year: '2024', fixedNet: 1661, fixedPct: 88, fixedMonths: '8/4', autoNet: 1912, autoPct: 92, autoMonths: '8/4' },
  { year: '2025', fixedNet: 3412, fixedPct: 96, fixedMonths: '11/1', autoNet: 5280, autoPct: 132, autoMonths: '11/1' },
  { year: '2026', fixedNet: 5193, fixedPct: 75, fixedMonths: '10/1', autoNet: 11974, autoPct: 129, autoMonths: '10/1' },
];

export interface MonthRow {
  m: string; // "YYYY-MM"
  trades: number;
  winPct: number;
  fixedNet: number;
  fixedPct: number;
  autoNet: number;
  autoPct: number;
}

export const months: MonthRow[] = [
  { m: '2023-01', trades: 125, winPct: 67, fixedNet: 83.05, fixedPct: 8.3, autoNet: 92.09, autoPct: 9.2 },
  { m: '2023-02', trades: 91, winPct: 65, fixedNet: -11.19, fixedPct: -1.0, autoNet: 4.11, autoPct: 0.4 },
  { m: '2023-03', trades: 110, winPct: 68, fixedNet: -4.62, fixedPct: -0.4, autoNet: 76.34, autoPct: 7.0 },
  { m: '2023-04', trades: 95, winPct: 62, fixedNet: -71.32, fixedPct: -6.7, autoNet: -63.37, autoPct: -5.4 },
  { m: '2023-05', trades: 95, winPct: 78, fixedNet: 144.86, fixedPct: 14.5, autoNet: 122.48, autoPct: 11.0 },
  { m: '2023-06', trades: 61, winPct: 52, fixedNet: -64.86, fixedPct: -5.7, autoNet: -27.54, autoPct: -2.2 },
  { m: '2023-07', trades: 78, winPct: 64, fixedNet: 2.02, fixedPct: 0.2, autoNet: -20.19, autoPct: -1.7 },
  { m: '2023-08', trades: 89, winPct: 69, fixedNet: -59.39, fixedPct: -5.5, autoNet: -58.77, autoPct: -5.0 },
  { m: '2023-09', trades: 71, winPct: 73, fixedNet: 139.94, fixedPct: 13.7, autoNet: 141.89, autoPct: 12.6 },
  { m: '2023-10', trades: 125, winPct: 83, fixedNet: 373.92, fixedPct: 32.3, autoNet: 372.68, autoPct: 29.4 },
  { m: '2023-11', trades: 95, winPct: 88, fixedNet: 210.97, fixedPct: 13.8, autoNet: 264.91, autoPct: 16.2 },
  { m: '2023-12', trades: 124, winPct: 81, fixedNet: 153.08, fixedPct: 8.8, autoNet: 182.62, autoPct: 9.6 },
  { m: '2024-01', trades: 117, winPct: 73, fixedNet: 110.69, fixedPct: 5.8, autoNet: 98.59, autoPct: 4.7 },
  { m: '2024-02', trades: 106, winPct: 65, fixedNet: -7.94, fixedPct: -0.4, autoNet: 46.74, autoPct: 2.1 },
  { m: '2024-03', trades: 111, winPct: 65, fixedNet: 40.11, fixedPct: 2.0, autoNet: 124.25, autoPct: 5.6 },
  { m: '2024-04', trades: 136, winPct: 80, fixedNet: 648.43, fixedPct: 31.8, autoNet: 666.57, autoPct: 28.3 },
  { m: '2024-05', trades: 158, winPct: 71, fixedNet: 94.93, fixedPct: 3.5, autoNet: 45.78, autoPct: 1.5 },
  { m: '2024-06', trades: 135, winPct: 67, fixedNet: -146.22, fixedPct: -5.3, autoNet: -174.22, autoPct: -5.7 },
  { m: '2024-07', trades: 151, winPct: 76, fixedNet: 487.51, fixedPct: 18.5, autoNet: 597.06, autoPct: 20.6 },
  { m: '2024-08', trades: 141, winPct: 63, fixedNet: -99.42, fixedPct: -3.2, autoNet: -38.87, autoPct: -1.1 },
  { m: '2024-09', trades: 137, winPct: 64, fixedNet: 27.45, fixedPct: 0.9, autoNet: -15.89, autoPct: -0.5 },
  { m: '2024-10', trades: 130, winPct: 70, fixedNet: 20.93, fixedPct: 0.7, autoNet: 24.90, autoPct: 0.7 },
  { m: '2024-11', trades: 139, winPct: 80, fixedNet: 618.12, fixedPct: 20.1, autoNet: 700.70, autoPct: 20.2 },
  { m: '2024-12', trades: 141, winPct: 67, fixedNet: -133.68, fixedPct: -3.6, autoNet: -163.70, autoPct: -3.9 },
  { m: '2025-01', trades: 147, winPct: 74, fixedNet: 255.46, fixedPct: 7.2, autoNet: 354.04, autoPct: 8.9 },
  { m: '2025-02', trades: 145, winPct: 76, fixedNet: 182.26, fixedPct: 4.8, autoNet: 121.93, autoPct: 2.8 },
  { m: '2025-03', trades: 146, winPct: 73, fixedNet: 87.45, fixedPct: 2.2, autoNet: 223.54, autoPct: 5.0 },
  { m: '2025-04', trades: 132, winPct: 74, fixedNet: 618.51, fixedPct: 15.2, autoNet: 610.59, autoPct: 13.0 },
  { m: '2025-05', trades: 159, winPct: 72, fixedNet: 574.33, fixedPct: 12.2, autoNet: 561.03, autoPct: 10.6 },
  { m: '2025-06', trades: 165, winPct: 77, fixedNet: 487.98, fixedPct: 9.3, autoNet: 642.20, autoPct: 10.9 },
  { m: '2025-07', trades: 162, winPct: 60, fixedNet: -552.29, fixedPct: -9.6, autoNet: -479.90, autoPct: -7.4 },
  { m: '2025-08', trades: 155, winPct: 75, fixedNet: 168.82, fixedPct: 3.2, autoNet: 180.54, autoPct: 3.0 },
  { m: '2025-09', trades: 150, winPct: 81, fixedNet: 629.55, fixedPct: 11.7, autoNet: 820.03, autoPct: 13.2 },
  { m: '2025-10', trades: 154, winPct: 67, fixedNet: 89.58, fixedPct: 1.5, autoNet: 427.88, autoPct: 6.1 },
  { m: '2025-11', trades: 135, winPct: 73, fixedNet: 440.82, fixedPct: 7.2, autoNet: 911.02, autoPct: 12.2 },
  { m: '2025-12', trades: 162, winPct: 73, fixedNet: 429.36, fixedPct: 6.6, autoNet: 907.30, autoPct: 10.8 },
  { m: '2026-01', trades: 144, winPct: 78, fixedNet: 1206.63, fixedPct: 17.3, autoNet: 2096.11, autoPct: 22.6 },
  { m: '2026-02', trades: 127, winPct: 69, fixedNet: 535.42, fixedPct: 6.5, autoNet: 578.42, autoPct: 5.1 },
  { m: '2026-03', trades: 134, winPct: 73, fixedNet: 917.68, fixedPct: 10.5, autoNet: 1820.74, autoPct: 15.2 },
  { m: '2026-04', trades: 140, winPct: 74, fixedNet: 407.06, fixedPct: 4.2, autoNet: 765.07, autoPct: 5.6 },
  { m: '2026-05', trades: 193, winPct: 73, fixedNet: 596.07, fixedPct: 5.9, autoNet: 1412.74, autoPct: 9.7 },
  { m: '2026-06', trades: 143, winPct: 78, fixedNet: 827.63, fixedPct: 7.8, autoNet: 3543.10, autoPct: 22.2 },
  { m: '2026-07', trades: 152, winPct: 73, fixedNet: 132.38, fixedPct: 1.2, autoNet: 106.75, autoPct: 0.5 },
  { m: '2026-08', trades: 152, winPct: 70, fixedNet: 505.19, fixedPct: 4.4, autoNet: 1425.49, autoPct: 7.3 },
  { m: '2026-09', trades: 158, winPct: 68, fixedNet: 61.16, fixedPct: 0.5, autoNet: 874.45, autoPct: 4.2 },
  { m: '2026-10', trades: 197, winPct: 66, fixedNet: -361.61, fixedPct: -3.0, autoNet: -1374.38, autoPct: -6.3 },
  { m: '2026-11', trades: 116, winPct: 72, fixedNet: 365.43, fixedPct: 3.1, autoNet: 725.42, autoPct: 3.5 },
];
