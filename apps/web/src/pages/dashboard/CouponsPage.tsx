import { useState } from 'react';
import { Ticket, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { Card, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { Field, Input, Switch } from '@/components/ui/form';
import { useToast } from '@/components/ui/toast';
import { useAsync } from '@/hooks/useAsync';
import { couponsApi, formatMoney, type CouponView } from '@/lib/api';
import { products } from '@/lib/catalog';

const MONEY_RE = /^\d{1,9}(\.\d{1,2})?$/;

function CreateCoupon({ onCreated }: { onCreated: () => void }) {
  const toast = useToast();
  const [form, setForm] = useState({
    code: '',
    productSlug: '',
    priceOverride: '',
    currency: 'USD',
    expiresAt: '',
    maxUses: '',
    note: '',
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    setErr(null);
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{2,31}$/.test(form.code.trim())) {
      setErr('Code must be 3–32 letters, digits, hyphen or underscore.');
      return;
    }
    if (!MONEY_RE.test(form.priceOverride)) {
      setErr('Price must be a positive amount with up to 2 decimals.');
      return;
    }
    setBusy(true);
    try {
      await couponsApi.create({
        code: form.code.trim(),
        productSlug: form.productSlug || null,
        priceOverride: form.priceOverride,
        currency: form.currency.trim().toUpperCase(),
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
        maxUses: form.maxUses ? Number(form.maxUses) : null,
        note: form.note || undefined,
      });
      toast(`Coupon ${form.code.toUpperCase()} created`, 'success');
      setForm({ code: '', productSlug: '', priceOverride: '', currency: 'USD', expiresAt: '', maxUses: '', note: '' });
      onCreated();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not create coupon.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-5">
      <h3 className="text-base font-semibold text-gray-900">New coupon</h3>
      <p className="mt-1 text-sm text-gray-500">
        Set the base price a buyer pays when they enter this code. Extra accounts still add the
        normal per-account price.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Code">
          <Input
            placeholder="SAVE100"
            value={form.code}
            onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
          />
        </Field>
        <Field label="Product">
          <select
            className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm"
            value={form.productSlug}
            onChange={(e) => setForm((f) => ({ ...f, productSlug: e.target.value }))}
          >
            <option value="">Any product</option>
            {products.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Price with this code">
          <Input
            inputMode="decimal"
            placeholder="1500"
            value={form.priceOverride}
            onChange={(e) => setForm((f) => ({ ...f, priceOverride: e.target.value }))}
          />
        </Field>
        <Field label="Currency">
          <Input
            maxLength={3}
            value={form.currency}
            onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value.toUpperCase() }))}
          />
        </Field>
        <Field label="Expires (optional)">
          <Input
            type="date"
            value={form.expiresAt}
            onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
          />
        </Field>
        <Field label="Max uses (optional)">
          <Input
            inputMode="numeric"
            placeholder="unlimited"
            value={form.maxUses}
            onChange={(e) => setForm((f) => ({ ...f, maxUses: e.target.value.replace(/\D/g, '') }))}
          />
        </Field>
      </div>
      <div className="mt-3">
        <Field label="Note (optional, internal)">
          <Input value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} />
        </Field>
      </div>
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
      <div className="mt-4 flex justify-end">
        <Button onClick={save} disabled={busy}>
          {busy ? 'Creating…' : 'Create coupon'}
        </Button>
      </div>
    </Card>
  );
}

function Row({ c, onChanged }: { c: CouponView; onChanged: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const toggle = async (active: boolean) => {
    setBusy(true);
    try {
      await couponsApi.update(c.id, { active });
      onChanged();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not update coupon', 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirm(`Delete coupon ${c.code}? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await couponsApi.remove(c.id);
      toast(`Coupon ${c.code} deleted`, 'success');
      onChanged();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not delete coupon', 'error');
    } finally {
      setBusy(false);
    }
  };

  const expired = c.expiresAt ? new Date(c.expiresAt).getTime() <= Date.now() : false;
  const usedUp = c.maxUses != null && c.usedCount >= c.maxUses;

  return (
    <tr className="border-b border-gray-50 hover:bg-gray-50">
      <td className="px-4 py-3 font-mono text-sm font-semibold text-gray-900">{c.code}</td>
      <td className="px-4 py-3 text-sm text-gray-600">{c.productSlug ?? 'Any product'}</td>
      <td className="px-4 py-3 text-right text-sm tabular-nums text-gray-900">
        {formatMoney(c.priceOverride, c.currency)}
      </td>
      <td className="px-4 py-3 text-right text-sm tabular-nums text-gray-600">
        {c.usedCount}
        {c.maxUses != null ? ` / ${c.maxUses}` : ''}
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">
        {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : '—'}
      </td>
      <td className="px-4 py-3">
        {expired ? (
          <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">Expired</span>
        ) : usedUp ? (
          <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">Used up</span>
        ) : (
          <Switch checked={c.active} onChange={toggle} />
        )}
      </td>
      <td className="px-4 py-3 text-right">
        <button
          onClick={remove}
          disabled={busy}
          className="text-gray-400 transition-colors hover:text-red-600 disabled:opacity-50"
          title="Delete"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </td>
    </tr>
  );
}

export default function CouponsPage() {
  const { data, loading, error, reload } = useAsync(() => couponsApi.list(), []);
  const list = data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Coupons"
        subtitle="Create discount codes. A buyer who enters a valid code pays the price you set here instead of the product's list price."
      />

      <CreateCoupon onCreated={reload} />

      {loading ? (
        <LoadingBlock label="Loading coupons…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title="No coupons yet"
          description="Create your first discount code above."
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Used</th>
                <th className="px-4 py-3">Expires</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <Row key={c.id} c={c} onChanged={reload} />
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
