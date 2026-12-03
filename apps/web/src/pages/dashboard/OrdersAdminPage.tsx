import { useMemo, useState } from 'react';
import { Receipt, Server, Bot } from 'lucide-react';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { Card, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/misc';
import { useAsync } from '@/hooks/useAsync';
import { adminOrdersApi, formatMoney, type AdminOrder, type OrderStatus } from '@/lib/api';
import { cn } from '@/lib/utils';

const FILTERS: { key: OrderStatus | 'ALL'; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PAID', label: 'Paid' },
  { key: 'FULFILLED', label: 'Fulfilled' },
  { key: 'AWAITING_PAYMENT', label: 'Awaiting payment' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'EXPIRED', label: 'Expired' },
  { key: 'FAILED', label: 'Failed' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

const STATUS_BADGE: Record<OrderStatus, string> = {
  PENDING: 'bg-gray-100 text-gray-600',
  AWAITING_PAYMENT: 'bg-amber-50 text-amber-700',
  PAID: 'bg-emerald-50 text-emerald-700',
  FULFILLED: 'bg-emerald-50 text-emerald-700',
  EXPIRED: 'bg-gray-100 text-gray-500',
  CANCELLED: 'bg-gray-100 text-gray-500',
  FAILED: 'bg-red-50 text-red-700',
};

function fmtDate(iso: string | null): string {
  return iso ? new Date(iso).toLocaleString() : '—';
}

function Row({ o }: { o: AdminOrder }) {
  const isVps = o.kind === 'VPS';
  return (
    <tr className="border-b border-gray-50 align-top hover:bg-gray-50">
      <td className="px-4 py-3">
        <div className="font-mono text-xs font-semibold text-gray-900">{o.reference}</div>
        <div className="mt-0.5 text-xs text-gray-400">{fmtDate(o.createdAt)}</div>
      </td>
      <td className="px-4 py-3">
        <div className="text-sm text-gray-900">{o.buyerEmail ?? '—'}</div>
        {o.buyerName && <div className="text-xs text-gray-400">{o.buyerName}</div>}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1.5 text-sm text-gray-900">
          {isVps ? <Server className="h-3.5 w-3.5 text-gray-400" /> : <Bot className="h-3.5 w-3.5 text-gray-400" />}
          {o.productName}
        </div>
        <div className="mt-0.5 text-xs text-gray-400">
          {isVps
            ? `VPS · ${o.billingCycle ?? 'subscription'}`
            : `${o.accounts} account${o.accounts === 1 ? '' : 's'}${o.couponCode ? ` · ${o.couponCode}` : ''}`}
        </div>
      </td>
      <td className="px-4 py-3 text-right">
        <div className="text-sm font-semibold tabular-nums text-gray-900">
          {formatMoney(o.total, o.currency)}
        </div>
        {o.discount !== '0.00' && (
          <div className="text-xs text-gray-400 line-through">{formatMoney(o.subtotal, o.currency)}</div>
        )}
      </td>
      <td className="px-4 py-3">
        <span className={cn('rounded px-2 py-0.5 text-xs font-semibold', STATUS_BADGE[o.status])}>
          {o.status.replace(/_/g, ' ')}
        </span>
        <div className="mt-1 text-xs text-gray-400">
          {isVps
            ? o.vpsStatus
              ? `VPS ${o.vpsStatus.replace(/_/g, ' ').toLowerCase()}`
              : '—'
            : o.licenseCount > 0
              ? `${o.licenseCount} licence${o.licenseCount === 1 ? '' : 's'}`
              : '—'}
        </div>
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">{fmtDate(o.paidAt)}</td>
    </tr>
  );
}

export default function OrdersAdminPage() {
  const [filter, setFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const { data, loading, error, reload } = useAsync(() => adminOrdersApi.list(), []);
  const all = useMemo(() => data ?? [], [data]);
  const list = filter === 'ALL' ? all : all.filter((o) => o.status === filter);

  const revenue = useMemo(() => {
    const paid = all.filter((o) => o.status === 'PAID' || o.status === 'FULFILLED');
    const byCcy = new Map<string, number>();
    for (const o of paid) byCcy.set(o.currency, (byCcy.get(o.currency) ?? 0) + Number(o.total));
    return [...byCcy.entries()];
  }, [all]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders"
        subtitle="Every self-serve purchase — bots, extra accounts and Forex VPS — across all customers."
      />

      {revenue.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {revenue.map(([ccy, amt]) => (
            <Card key={ccy} className="px-5 py-3">
              <div className="text-xs text-gray-500">Collected ({ccy})</div>
              <div className="text-lg font-semibold tabular-nums text-gray-900">
                {formatMoney(amt.toFixed(2), ccy)}
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const count = f.key === 'ALL' ? all.length : all.filter((o) => o.status === f.key).length;
          return (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                filter === f.key ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
              )}
            >
              {f.label}
              {count > 0 && <span className="ml-1.5 opacity-70">{count}</span>}
            </button>
          );
        })}
      </div>

      {loading ? (
        <LoadingBlock label="Loading orders…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-6 w-6" />}
          title="No orders"
          description={filter === 'ALL' ? 'No purchases yet.' : 'No orders with this status.'}
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Paid</th>
              </tr>
            </thead>
            <tbody>
              {list.map((o) => (
                <Row key={o.id} o={o} />
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
