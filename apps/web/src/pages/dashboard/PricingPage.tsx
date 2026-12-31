import { useEffect, useState } from 'react';
import { Tag } from 'lucide-react';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { Card, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { Field, Input, Switch } from '@/components/ui/form';
import { useToast } from '@/components/ui/toast';
import { useAsync } from '@/hooks/useAsync';
import { pricingApi, formatMoney, type ProductPriceView } from '@/lib/api';

const MONEY_RE = /^\d{1,9}(\.\d{1,2})?$/;

interface RowState {
  basePrice: string;
  salePrice: string; // '' = no sale
  extraAccountPrice: string;
  currency: string;
  active: boolean;
}

function PriceRow({ row, onSaved }: { row: ProductPriceView; onSaved: () => void }) {
  const toast = useToast();
  const [form, setForm] = useState<RowState>({
    basePrice: row.basePrice,
    salePrice: row.salePrice ?? '',
    extraAccountPrice: row.extraAccountPrice,
    currency: row.currency,
    active: row.active,
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const dirty =
    form.basePrice !== row.basePrice ||
    form.salePrice !== (row.salePrice ?? '') ||
    form.extraAccountPrice !== row.extraAccountPrice ||
    form.currency !== row.currency ||
    form.active !== row.active;

  const preview = (() => {
    const base = Number(form.basePrice);
    const extra = Number(form.extraAccountPrice);
    if (!Number.isFinite(base) || !Number.isFinite(extra)) return null;
    const saleNum = Number(form.salePrice);
    const hasSale =
      form.salePrice.trim() !== '' && Number.isFinite(saleNum) && saleNum > 0 && saleNum < base;
    const effBase = hasSale ? saleNum : base;
    return {
      hasSale,
      listOne: formatMoney(form.basePrice, form.currency),
      one: formatMoney(String(effBase), form.currency),
      three: formatMoney(String(effBase + extra * 2), form.currency),
    };
  })();

  const save = async () => {
    setErr(null);
    if (!MONEY_RE.test(form.basePrice) || !MONEY_RE.test(form.extraAccountPrice)) {
      setErr('Prices must be a positive amount with up to 2 decimals (e.g. 1600 or 1600.50).');
      return;
    }
    const sale = form.salePrice.trim();
    if (sale !== '') {
      if (!MONEY_RE.test(sale)) {
        setErr('Sale price must be a positive amount with up to 2 decimals, or empty for no sale.');
        return;
      }
      if (Number(sale) >= Number(form.basePrice)) {
        setErr('Sale price must be below the base price.');
        return;
      }
    }
    if (form.currency.trim().length !== 3) {
      setErr('Currency must be a 3-letter code, e.g. USD.');
      return;
    }
    setBusy(true);
    try {
      await pricingApi.set(row.productSlug, {
        basePrice: form.basePrice,
        salePrice: sale, // '' clears the sale
        extraAccountPrice: form.extraAccountPrice,
        currency: form.currency.trim().toUpperCase(),
        active: form.active,
      });
      toast(`${row.productName} pricing updated`, 'success');
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save pricing.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-gray-900">{row.productName}</h3>
          <p className="text-xs text-gray-400">
            {row.productSlug} · updated {new Date(row.updatedAt).toLocaleDateString()}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-600">
          <Switch
            checked={form.active}
            onChange={(value) => setForm((f) => ({ ...f, active: value }))}
          />
          {form.active ? 'Buyable online' : 'Quote only'}
        </label>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Base price (1 account)">
          <Input
            inputMode="decimal"
            value={form.basePrice}
            onChange={(e) => setForm((f) => ({ ...f, basePrice: e.target.value }))}
          />
        </Field>
        <Field label="Sale price (optional)" hint="Charged to everyone; base shows struck through. Blank = no sale.">
          <Input
            inputMode="decimal"
            placeholder="— none —"
            value={form.salePrice}
            onChange={(e) => setForm((f) => ({ ...f, salePrice: e.target.value }))}
          />
        </Field>
        <Field label="Per extra account">
          <Input
            inputMode="decimal"
            value={form.extraAccountPrice}
            onChange={(e) => setForm((f) => ({ ...f, extraAccountPrice: e.target.value }))}
          />
        </Field>
        <Field label="Currency">
          <Input
            maxLength={3}
            value={form.currency}
            onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value.toUpperCase() }))}
          />
        </Field>
      </div>

      {preview && (
        <p className="mt-3 text-xs text-gray-500">
          1 account ={' '}
          {preview.hasSale && (
            <span className="text-gray-400 line-through">{preview.listOne} </span>
          )}
          <span className="font-medium text-gray-700">{preview.one}</span>
          {preview.hasSale && <span className="ml-1 font-medium text-green-600">(on sale)</span>} · 3
          accounts = <span className="font-medium text-gray-700">{preview.three}</span>
        </p>
      )}
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}

      <div className="mt-4 flex justify-end">
        <Button onClick={save} disabled={!dirty || busy}>
          {busy ? 'Saving…' : 'Save'}
        </Button>
      </div>
    </Card>
  );
}

export default function PricingPage() {
  const { data, loading, error, reload } = useAsync(() => pricingApi.listAll(), []);
  // Remount rows after a save so their defaults reflect the saved values.
  const [version, setVersion] = useState(0);
  useEffect(() => setVersion((v) => v + 1), [data]);

  return (
    <div>
      <PageHeader
        title="Pricing"
        subtitle="Set the price customers pay to buy each bot. Base price covers one trading account; each additional account adds the extra-account price."
      />
      {loading ? (
        <LoadingBlock label="Loading pricing…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={<Tag className="h-6 w-6" />}
          title="No products"
          description="No catalogue products to price yet."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {data.map((row) => (
            <PriceRow key={`${row.productSlug}-${version}`} row={row} onSaved={reload} />
          ))}
        </div>
      )}
    </div>
  );
}
