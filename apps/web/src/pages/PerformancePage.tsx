import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Radio, ShieldCheck } from 'lucide-react';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import { Band } from '@/components/investor/primitives';
import { useAsync } from '@/hooks/useAsync';
import { useSeo } from '@/lib/useSeo';
import { breadcrumbSchema } from '@/lib/seo';
import { showcaseApi, type EaTradeRow } from '@/lib/api';
import { amount, num, pct, pnlColor } from '@/lib/format';
import { cn } from '@/lib/utils';

const REFRESH_MS = 15_000;

const whenShort = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

function StatTile({
  label,
  value,
  sub,
  valueClass,
}: {
  label: string;
  value: string;
  sub?: string;
  valueClass?: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-panel p-5">
      <div className="text-xs font-semibold uppercase tracking-wider text-faint">{label}</div>
      <div className={cn('mt-2 text-2xl font-bold tabular-nums text-fg', valueClass)}>{value}</div>
      {sub && <div className="mt-1 text-sm text-soft">{sub}</div>}
    </div>
  );
}

function SideBadge({ side }: { side: EaTradeRow['side'] }) {
  return (
    <span
      className={cn(
        'rounded px-1.5 py-0.5 text-xs font-semibold',
        side === 'BUY' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700',
      )}
    >
      {side}
    </span>
  );
}

export default function PerformancePage() {
  useSeo({
    title: 'Live Trading Results',
    path: '/performance',
    description:
      'Watch a TradeFx Expert Advisor trade live — real open positions, realised profit and loss, and the full trade history from a verified account.',
    jsonLd: [
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Live results', path: '/performance' },
      ]),
    ],
  });

  const summary = useAsync(() => showcaseApi.summary(), []);
  const statement = useAsync(() => showcaseApi.statement(60), []);

  // Keep the page live without a manual refresh.
  useEffect(() => {
    const t = setInterval(() => {
      void summary.reload();
      void statement.reload();
    }, REFRESH_MS);
    return () => clearInterval(t);
  }, [summary.reload, statement.reload]);

  const data = summary.data;
  const available = data?.available === true ? data : null;
  const currency = available?.currency ?? 'USD';
  const history = statement.data?.items ?? [];
  const realized = history.reduce((sum, r) => sum + num(r.profit), 0);

  return (
    <div className="site min-h-screen">
      <SiteHeader />

      <section className="border-b border-line">
        <div className="wrap py-16 sm:py-24">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-xs font-semibold text-soft">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Verified live account
          </div>
          <h1 className="mt-5 max-w-3xl display text-[2.5rem] sm:text-[3.75rem]">
            See the bot trade, live
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-soft">
            This is a real trading account running our latest Expert Advisor — its open positions,
            realised profit and loss, and every trade it has placed. No demo, no edited numbers.
          </p>
        </div>
      </section>

      {summary.loading && !data ? (
        <Band>
          <div className="text-soft">Loading live results…</div>
        </Band>
      ) : !available ? (
        <Band>
          <div className="rounded-2xl border border-line bg-panel p-8 text-center">
            <Activity className="mx-auto h-8 w-8 text-faint" />
            <h2 className="mt-4 text-xl font-bold text-fg">Live results are coming soon</h2>
            <p className="mx-auto mt-2 max-w-md text-soft">
              We are getting a verified account ready to show here. In the meantime, see the backtested
              results on each product page.
            </p>
            <Link to="/products" className="btn btn-brand btn-sm mt-6 inline-flex">
              View the Expert Advisors
            </Link>
          </div>
        </Band>
      ) : (
        <>
          <Band>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold uppercase tracking-wider text-faint">
                  {available.productName} · v{available.eaVersion ?? '—'} · {available.accountType}
                </div>
                <div className="mt-1 flex items-center gap-2 text-soft">
                  <Radio
                    className={cn('h-4 w-4', available.online ? 'text-emerald-500' : 'text-faint')}
                  />
                  {available.online ? 'Trading now' : 'Idle — waiting for the next setup'}
                  <span className="text-faint">
                    · live since {new Date(available.since).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatTile
                label="Total profit / loss"
                value={amount(available.totalPnl, currency, { sign: true })}
                valueClass={pnlColor(available.totalPnl)}
                sub="Realised, since the account went live"
              />
              <StatTile
                label="Profit / loss today"
                value={amount(available.dailyPnl, currency, { sign: true })}
                valueClass={pnlColor(available.dailyPnl)}
                sub={`${available.openPositions} open now`}
              />
              <StatTile
                label="Win rate"
                value={pct(available.winRate)}
                sub={`${available.closedTrades} closed trades`}
              />
              <StatTile
                label="Equity"
                value={available.equity ? amount(available.equity, currency) : '—'}
                sub={available.balance ? `Balance ${amount(available.balance, currency)}` : undefined}
              />
            </div>
          </Band>

          {/* Live open positions */}
          <Band sunk>
            <div className="mb-5 flex items-center gap-2">
              <Radio
                className={cn('h-4 w-4', available.online ? 'text-emerald-500' : 'text-faint')}
              />
              <h2 className="text-xl font-bold text-fg">Open positions right now</h2>
              <span className="text-sm text-faint">
                {available.openTrades.length > 0
                  ? `${available.openTrades.length} open`
                  : 'nothing open'}
              </span>
            </div>
            {available.openTrades.length === 0 ? (
              <div className="rounded-2xl border border-line bg-panel p-6 text-soft">
                The bot has no open positions at the moment. It opens trades only when its rules line up.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
                <table className="w-full text-sm">
                  <thead className="border-b border-line text-left">
                    <tr>
                      {['Opened', 'Symbol', 'Side', 'Lots', 'Entry', 'Strategy', 'Open P/L'].map((h, i) => (
                        <th
                          key={h}
                          className={cn(
                            'whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wider text-faint',
                            i === 6 && 'text-right',
                          )}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {available.openTrades.map((r) => (
                      <tr key={r.id}>
                        <td className="whitespace-nowrap px-4 py-3 text-soft">{whenShort(r.openTime)}</td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-fg">{r.symbol}</td>
                        <td className="px-4 py-3"><SideBadge side={r.side} /></td>
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums text-soft">{r.lots}</td>
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums text-soft">{r.openPrice}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-faint">{r.strategy ?? '—'}</td>
                        <td
                          className={cn(
                            'whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums',
                            pnlColor(r.profit),
                          )}
                        >
                          {amount(r.profit, currency, { sign: true })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Band>

          {/* Trade history */}
          <Band>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-fg">Trade history</h2>
                <p className="mt-1 text-soft">The most recent closed trades on this account.</p>
              </div>
            </div>
            {statement.loading && history.length === 0 ? (
              <div className="text-soft">Loading trades…</div>
            ) : history.length === 0 ? (
              <div className="rounded-2xl border border-line bg-panel p-6 text-soft">
                No closed trades yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-line bg-panel">
                <table className="w-full text-sm">
                  <thead className="border-b border-line text-left">
                    <tr>
                      {['Closed', 'Symbol', 'Side', 'Lots', 'Strategy', 'Profit / loss'].map((h, i) => (
                        <th
                          key={h}
                          className={cn(
                            'whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wider text-faint',
                            i === 5 && 'text-right',
                          )}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {history.map((r) => (
                      <tr key={r.id}>
                        <td className="whitespace-nowrap px-4 py-3 text-soft">
                          {whenShort(r.closeTime ?? r.openTime)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-fg">{r.symbol}</td>
                        <td className="px-4 py-3"><SideBadge side={r.side} /></td>
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums text-soft">{r.lots}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-faint">{r.strategy ?? '—'}</td>
                        <td
                          className={cn(
                            'whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums',
                            pnlColor(r.profit),
                          )}
                        >
                          {amount(r.profit, currency, { sign: true })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t border-line">
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-faint"
                      >
                        Shown on this page
                      </td>
                      <td className={cn('px-4 py-3 text-right font-bold tabular-nums', pnlColor(realized))}>
                        {amount(realized, currency, { sign: true })}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            <p className="mt-6 text-sm text-faint">
              Past performance does not guarantee future results. Trading carries risk; only trade
              with capital you can afford to lose.
            </p>
            <div className="mt-6">
              <Link to="/quote" className="btn btn-brand inline-flex">
                Request a quotation
              </Link>
            </div>
          </Band>
        </>
      )}

      <SiteFooter />
    </div>
  );
}
