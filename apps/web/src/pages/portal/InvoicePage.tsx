import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { ErrorState, LoadingBlock } from '@/components/ui/misc';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/lib/usePageTitle';
import { formatMoney, portalApi, type OrderStatus } from '@/lib/api';
import { SUPPORT_EMAIL } from '@/lib/contact';
import { cn } from '@/lib/utils';

const STATUS: Partial<Record<OrderStatus, { label: string; cls: string }>> = {
  FULFILLED: { label: 'Paid', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  PAID: { label: 'Paid', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export default function InvoicePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => portalApi.invoice(id), [id]);
  usePageTitle(data ? `Invoice ${data.number}` : 'Invoice');

  if (loading) return <LoadingBlock label="Loading invoice…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const { order } = data;
  const issued = new Date(data.issuedAt);
  const status = STATUS[data.status] ?? {
    label: data.status,
    cls: 'bg-gray-100 text-gray-600 border-gray-200',
  };
  const hasDiscount = Number(order.discount) > 0;

  return (
    <div className="min-h-screen bg-sunk py-8 print:bg-white print:py-0">
      <style>{`@media print { @page { margin: 16mm; } body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }`}</style>

      {/* Toolbar — hidden when printing */}
      <div className="mx-auto mb-4 flex max-w-3xl items-center justify-between px-4 print:hidden">
        <button
          onClick={() => navigate(-1)}
          className="focus-ring inline-flex items-center gap-2 rounded-lg border border-line bg-panel px-3 py-1.5 text-sm font-semibold text-soft hover:bg-sunk"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <button
          onClick={() => window.print()}
          className="focus-ring inline-flex items-center gap-2 rounded-lg bg-action px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          <Printer className="h-4 w-4" /> Print / Save as PDF
        </button>
      </div>

      {/* Invoice sheet */}
      <div className="mx-auto max-w-3xl bg-white p-8 shadow-sm ring-1 ring-gray-200 print:max-w-none print:p-0 print:shadow-none print:ring-0 sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-6">
          <div>
            <div className="text-2xl font-bold tracking-tight text-gray-900">
              Trade<span className="text-brand-600">Fx</span>
            </div>
            <p className="mt-1 text-sm text-gray-500">Automated trading systems</p>
            <p className="mt-2 text-xs text-gray-500">tradefx.in · {SUPPORT_EMAIL}</p>
          </div>
          <div className="text-right">
            <div className="text-lg font-semibold uppercase tracking-wide text-gray-400">Invoice</div>
            <div className="mt-1 font-mono text-sm font-semibold text-gray-900">{data.number}</div>
            <span
              className={cn(
                'mt-2 inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                status.cls,
              )}
            >
              {status.label}
            </span>
          </div>
        </div>

        <div className="grid gap-6 py-6 sm:grid-cols-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-gray-400">Billed to</div>
            <div className="mt-1 text-sm font-medium text-gray-900">
              {data.buyer.name ?? data.buyer.email ?? 'Customer'}
            </div>
            {data.buyer.name && data.buyer.email && (
              <div className="text-sm text-gray-500">{data.buyer.email}</div>
            )}
          </div>
          <div className="sm:text-right">
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between gap-6 sm:justify-end">
                <dt className="text-gray-500">Issued</dt>
                <dd className="font-medium text-gray-900">{issued.toLocaleDateString()}</dd>
              </div>
              <div className="flex justify-between gap-6 sm:justify-end">
                <dt className="text-gray-500">Order</dt>
                <dd className="font-mono text-gray-900">{order.reference}</dd>
              </div>
              {order.paidAt && (
                <div className="flex justify-between gap-6 sm:justify-end">
                  <dt className="text-gray-500">Paid</dt>
                  <dd className="font-medium text-gray-900">
                    {new Date(order.paidAt).toLocaleDateString()}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
              <th className="py-2">Description</th>
              <th className="py-2 text-center">Qty</th>
              <th className="py-2 text-right">Unit</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((li, i) => (
              <tr key={i} className="border-b border-gray-50">
                <td className="py-3 text-gray-800">{li.label}</td>
                <td className="py-3 text-center tabular-nums text-gray-600">{li.quantity}</td>
                <td className="py-3 text-right tabular-nums text-gray-600">
                  {formatMoney(li.unitAmount, data.currency)}
                </td>
                <td className="py-3 text-right tabular-nums text-gray-900">
                  {formatMoney(li.amount, data.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 flex justify-end">
          <dl className="w-full max-w-xs space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-500">Subtotal</dt>
              <dd className="tabular-nums text-gray-900">{formatMoney(order.subtotal, data.currency)}</dd>
            </div>
            {hasDiscount && (
              <div className="flex justify-between text-emerald-600">
                <dt>Discount{order.couponCode ? ` · ${order.couponCode}` : ''}</dt>
                <dd className="tabular-nums">−{formatMoney(order.discount, data.currency)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-gray-100 pt-2 text-base font-bold text-gray-900">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatMoney(order.total, data.currency)}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-8 border-t border-gray-100 pt-4 text-xs text-gray-400">
          Paid in cryptocurrency via Oxapay. This invoice is generated electronically and is valid
          without a signature. For any billing question, contact {SUPPORT_EMAIL}.
        </div>
      </div>
    </div>
  );
}
