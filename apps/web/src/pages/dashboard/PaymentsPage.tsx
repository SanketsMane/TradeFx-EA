import { useEffect, useState } from 'react';
import { Wallet } from 'lucide-react';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { Card, ErrorState, LoadingBlock } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { Field, Input, Switch } from '@/components/ui/form';
import { useToast } from '@/components/ui/toast';
import { useAsync } from '@/hooks/useAsync';
import { settingsApi, type OxapayStatus } from '@/lib/api';

interface FormState {
  enabled: boolean;
  sandbox: boolean;
  merchantKey: string; // blank unless changing
  payoutKey: string;
  underpaidCoverage: string;
  lifetimeMinutes: string;
  feePaidByPayer: boolean;
  callbackUrl: string;
  returnUrl: string;
  description: string;
  thanksMessage: string;
  logoLightUrl: string;
  logoDarkUrl: string;
  themeMode: string;
  orgColor: string;
}

function fromStatus(s: OxapayStatus): FormState {
  return {
    enabled: s.enabled,
    sandbox: s.sandbox,
    merchantKey: '',
    payoutKey: '',
    underpaidCoverage: s.underpaidCoverage ?? '',
    lifetimeMinutes: s.lifetimeMinutes != null ? String(s.lifetimeMinutes) : '',
    feePaidByPayer: s.feePaidByPayer,
    callbackUrl: s.callbackUrl ?? '',
    returnUrl: s.returnUrl ?? '',
    description: s.description ?? '',
    thanksMessage: s.thanksMessage ?? '',
    logoLightUrl: s.logoLightUrl ?? '',
    logoDarkUrl: s.logoDarkUrl ?? '',
    themeMode: s.themeMode ?? 'light',
    orgColor: s.orgColor ?? '',
  };
}

function Editor({ status, onSaved }: { status: OxapayStatus; onSaved: () => void }) {
  const toast = useToast();
  const [form, setForm] = useState<FormState>(() => fromStatus(status));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => setForm(fromStatus(status)), [status]);

  const save = async () => {
    setErr(null);
    if (form.underpaidCoverage && (Number(form.underpaidCoverage) < 0 || Number(form.underpaidCoverage) > 60)) {
      setErr('Underpaid coverage must be between 0 and 60.');
      return;
    }
    if (form.orgColor && !/^#?[0-9a-fA-F]{6}$/.test(form.orgColor)) {
      setErr('Organization color must be a 6-digit hex value.');
      return;
    }
    setBusy(true);
    try {
      await settingsApi.oxapaySet({
        enabled: form.enabled,
        sandbox: form.sandbox,
        // Keys only sent when the admin typed a new value; blank keeps the stored key.
        ...(form.merchantKey ? { merchantKey: form.merchantKey } : {}),
        ...(form.payoutKey ? { payoutKey: form.payoutKey } : {}),
        underpaidCoverage: form.underpaidCoverage || null,
        ...(form.lifetimeMinutes ? { lifetimeMinutes: Number(form.lifetimeMinutes) } : {}),
        feePaidByPayer: form.feePaidByPayer,
        callbackUrl: form.callbackUrl,
        returnUrl: form.returnUrl,
        description: form.description,
        thanksMessage: form.thanksMessage,
        logoLightUrl: form.logoLightUrl,
        logoDarkUrl: form.logoDarkUrl,
        themeMode: form.themeMode,
        orgColor: form.orgColor,
      });
      toast('Oxapay settings saved', 'success');
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save settings.');
    } finally {
      setBusy(false);
    }
  };

  const webhookHint = `${window.location.origin.replace(/:\d+$/, '')}/api/v1/payments/oxapay/webhook`;

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-gray-900">Gateway</h3>
            <p className="text-sm text-gray-500">
              Turn on crypto payments and connect your Oxapay account.
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <Switch checked={form.enabled} onChange={(v) => set('enabled', v)} />
            {form.enabled ? 'Payments on' : 'Payments off'}
          </label>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={`Merchant (Payment) API key${status.configured ? ` — stored ${status.merchantKeyPreview}` : ''}`}>
            <Input
              type="password"
              autoComplete="off"
              placeholder={status.configured ? 'Leave blank to keep current key' : 'Enter merchant API key'}
              value={form.merchantKey}
              onChange={(e) => set('merchantKey', e.target.value)}
            />
          </Field>
          <Field label={`Payout (Account) API key${status.payoutKeyConfigured ? ' — stored' : ''}`}>
            <Input
              type="password"
              autoComplete="off"
              placeholder={status.payoutKeyConfigured ? 'Leave blank to keep current key' : 'Optional, for payouts'}
              value={form.payoutKey}
              onChange={(e) => set('payoutKey', e.target.value)}
            />
          </Field>
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm text-gray-600">
          <Switch checked={form.sandbox} onChange={(v) => set('sandbox', v)} />
          Sandbox / test mode
        </label>
        <p className="mt-4 rounded-lg bg-gray-50 p-3 text-xs text-gray-500">
          Set your Oxapay <span className="font-medium">Callback URL</span> to this endpoint so paid
          invoices are confirmed automatically:
          <br />
          <span className="font-mono text-gray-700">{webhookHint}</span>
        </p>
      </Card>

      <Card className="p-5">
        <h3 className="text-base font-semibold text-gray-900">Invoice options</h3>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Underpaid coverage (%)">
            <Input
              inputMode="decimal"
              placeholder="0"
              value={form.underpaidCoverage}
              onChange={(e) => set('underpaidCoverage', e.target.value)}
            />
          </Field>
          <Field label="Invoice lifetime (minutes)">
            <Input
              inputMode="numeric"
              placeholder="e.g. 60"
              value={form.lifetimeMinutes}
              onChange={(e) => set('lifetimeMinutes', e.target.value.replace(/\D/g, ''))}
            />
          </Field>
          <Field label="Default theme mode">
            <select
              className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm"
              value={form.themeMode}
              onChange={(e) => set('themeMode', e.target.value)}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </Field>
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm text-gray-600">
          <Switch checked={form.feePaidByPayer} onChange={(v) => set('feePaidByPayer', v)} />
          Payer covers the network/gateway fee
        </label>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Return URL (after payment)">
            <Input value={form.returnUrl} onChange={(e) => set('returnUrl', e.target.value)} placeholder="https://tradefx.in/app/orders" />
          </Field>
          <Field label="Callback URL (webhook)">
            <Input value={form.callbackUrl} onChange={(e) => set('callbackUrl', e.target.value)} placeholder={webhookHint} />
          </Field>
          <Field label="Description">
            <Input value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="TradeFx Expert Advisor" />
          </Field>
          <Field label="Thanks message">
            <Input value={form.thanksMessage} onChange={(e) => set('thanksMessage', e.target.value)} placeholder="Thank you for your purchase!" />
          </Field>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="text-base font-semibold text-gray-900">Branding</h3>
        <p className="mt-1 text-xs text-gray-500">
          Used on your invoices and, where supported, on the hosted payment page.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Logo URL (light mode)">
            <Input value={form.logoLightUrl} onChange={(e) => set('logoLightUrl', e.target.value)} />
          </Field>
          <Field label="Logo URL (dark mode)">
            <Input value={form.logoDarkUrl} onChange={(e) => set('logoDarkUrl', e.target.value)} />
          </Field>
          <Field label="Organization color (hex)">
            <div className="flex items-center gap-2">
              <Input value={form.orgColor} onChange={(e) => set('orgColor', e.target.value)} placeholder="1A34C2" />
              <span
                className="h-9 w-9 shrink-0 rounded-lg border border-gray-200"
                style={{ background: /^#?[0-9a-fA-F]{6}$/.test(form.orgColor) ? `#${form.orgColor.replace(/^#/, '')}` : '#eee' }}
              />
            </div>
          </Field>
        </div>
      </Card>

      {err && <p className="text-sm text-red-600">{err}</p>}
      <div className="flex justify-end">
        <Button onClick={save} disabled={busy}>
          {busy ? 'Saving…' : 'Save payment settings'}
        </Button>
      </div>
    </div>
  );
}

export default function PaymentsPage() {
  const { data, loading, error, reload } = useAsync(() => settingsApi.oxapayStatus(), []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        subtitle="Configure the Oxapay crypto payment gateway used for self-serve bot purchases."
      />
      {loading ? (
        <LoadingBlock label="Loading payment settings…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <Card className="p-6 text-sm text-gray-500">
          <Wallet className="mb-2 h-6 w-6 text-gray-300" />
          No settings available.
        </Card>
      ) : (
        <Editor status={data} onSaved={reload} />
      )}
    </div>
  );
}
