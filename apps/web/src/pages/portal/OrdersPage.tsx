import { ExternalLink, Receipt, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PortalHeader } from '@/components/layout/PortalLayout';
import { Card, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/misc';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/lib/usePageTitle';
import { checkoutApi, formatMoney, type OrderStatus, type OrderView } from '@/lib/api';
import { cn } from '@/lib/utils';

const STATUS_STYLE: Record<OrderStatus, { label: string; cls: string }> = {
  PENDING: { label: 'Awaiting payment', cls: 'bg-amber-50 text-amber-700' },
  AWAITING_PAYMENT: { label: 'Awaiting payment', cls: 'bg-amber-50 text-amber-700' },
  PAID: { label: 'Paid', cls: 'bg-emerald-50 text-emerald-700' },
  FULFILLED: { label: 'Completed', cls: 'bg-emerald-50 text-emerald-700' },
  EXPIRED: { label: 'Expired', cls: 'bg-gray-100 text-gray-500' },
  CANCELLED: { label: 'Cancelled', cls: 'bg-gray-100 text-gray-500' },
  FAILED: { label: 'Failed', cls: 'bg-red-50 text-red-700' },
};

function StatusBadge({ status }: { status: OrderStatus }) {
  const s = STATUS_STYLE[status] ?? { label: status, cls: 'bg-gray-100 text-gray-500' };
  return (
    <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold', s.cls)}>
      {s.label}
    </span>
  );
}

function OrderRow({ o }: { o: OrderView }) {
  const payable =
    (o.status === 'PENDING' || o.status === 'AWAITING_PAYMENT') && Boolean(o.paymentUrl);
  return (
    <tr className="border-b border-gray-50 last:border-0 hover:bg-gray-50/60">
      <td className="px-4 py-3">
        <div className="font-mono text-xs text-gray-500">{o.reference}</div>
        <div className="font-medium text-gray-900">{o.productName}</div>
      </td>
      <td className="px-4 py-3 text-center text-sm tabular-nums text-gray-600">{o.accounts}</td>
      <td className="px-4 py-3 text-right">
        <div className="font-semibold text-gray-900 tabular-nums">
          {formatMoney(o.total, o.currency)}
        </div>
        {Number(o.discount) > 0 && (
          <div className="text-xs text-emerald-600 tabular-nums">
            −{formatMoney(o.discount, o.currency)}
            {o.couponCode ? ` · ${o.couponCode}` : ''}
          </div>
        )}
      </td>
      <td className="px-4 py-3">
        <StatusBadge status={o.status} />
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">
        {new Date(o.createdAt).toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })}
      </td>
      <td className="px-4 py-3 text-right">
        {payable && (
          <a
            href={o.paymentUrl!}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
          >
            Pay now <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </td>
    </tr>
  );
}

export default function OrdersPage() {
  usePageTitle('Orders & Invoices');
  const { data, loading, error, reload } = useAsync(() => checkoutApi.orders(), []);
  const orders = data ?? [];

  return (
    <>
      <PortalHeader
        title="Orders & Invoices"
        subtitle="Your bot purchases and their payment status. Finish any pending payment to have your licence codes issued automatically."
        actions={
          <Link
            to="/app/buy"
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            <ShoppingBag className="h-4 w-4" /> Buy a Bot
          </Link>
        }
      />

      {loading ? (
        <LoadingBlock label="Loading your orders…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-6 w-6" />}
          title="No orders yet"
          description="When you buy an Expert Advisor, your order and invoice will appear here."
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3 text-center">Accounts</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <OrderRow key={o.id} o={o} />
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}
