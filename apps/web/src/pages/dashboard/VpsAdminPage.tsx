import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Server } from 'lucide-react';
import { Card, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/form';
import { useToast } from '@/components/ui/toast';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/lib/usePageTitle';
import { adminVpsApi, type AdminVps, type VpsStatus } from '@/lib/api';
import { cn } from '@/lib/utils';

const FILTERS: { label: string; value?: string }[] = [
  { label: 'To provision', value: 'PENDING_SETUP' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'All' },
];

const STATUS_CLS: Record<VpsStatus, string> = {
  PENDING_SETUP: 'bg-amber-50 text-amber-700',
  ACTIVE: 'bg-emerald-50 text-emerald-700',
  SUSPENDED: 'bg-orange-50 text-orange-700',
  CANCELLED: 'bg-gray-100 text-gray-500',
  EXPIRED: 'bg-gray-100 text-gray-500',
};

function ProvisionDialog({
  vps,
  onClose,
  onDone,
}: {
  vps: AdminVps | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const [host, setHost] = useState('');
  const [port, setPort] = useState('3389');
  const [username, setUsername] = useState('Administrator');
  const [password, setPassword] = useState('');
  const [notes, setNotes] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!vps) return;
    setHost(vps.host ?? '');
    setPort(vps.port != null ? String(vps.port) : '3389');
    setUsername(vps.username ?? 'Administrator');
    setPassword(vps.password ?? '');
    setNotes(vps.notes ?? '');
    setExpiresAt(vps.expiresAt ? vps.expiresAt.slice(0, 10) : '');
  }, [vps]);

  async function save() {
    if (!vps) return;
    if (!host.trim() || !username.trim() || !password.trim()) {
      toast('Host, username and password are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminVpsApi.provision(vps.id, {
        host: host.trim(),
        port: Number(port) || 3389,
        username: username.trim(),
        password,
        notes: notes.trim() || undefined,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined,
      });
      toast('VPS credentials delivered — the customer has been notified and emailed.', 'success');
      onDone();
      onClose();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save credentials.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={vps !== null} onClose={onClose} title="Deliver VPS credentials">
      {vps && (
        <div className="space-y-4">
          <div className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600">
            <span className="font-semibold text-gray-900">{vps.planName}</span> · {vps.cycle} · for{' '}
            {vps.customer?.email ?? '—'}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Host / IP">
              <Input value={host} onChange={(e) => setHost(e.target.value)} placeholder="203.0.113.10" />
            </Field>
            <Field label="Port">
              <Input value={port} onChange={(e) => setPort(e.target.value.replace(/[^0-9]/g, ''))} />
            </Field>
            <Field label="Username">
              <Input value={username} onChange={(e) => setUsername(e.target.value)} />
            </Field>
            <Field label="Password">
              <Input value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
          </div>
          <Field label="Expiry (optional)" hint="Defaults to the subscription period if left blank.">
            <Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
          </Field>
          <Field label="Notes to the customer (optional)">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={save} loading={saving}>
              <Check className="h-4 w-4" /> Deliver credentials
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}

export default function VpsAdminPage() {
  usePageTitle('Forex VPS');
  const toast = useToast();
  const [filter, setFilter] = useState<string | undefined>('PENDING_SETUP');
  const { data, loading, error, reload } = useAsync(() => adminVpsApi.list(filter), [filter]);
  const [provision, setProvision] = useState<AdminVps | null>(null);
  const rows = data ?? [];

  const pendingCount = useMemo(() => rows.filter((r) => r.status === 'PENDING_SETUP').length, [rows]);

  async function changeStatus(v: AdminVps, status: VpsStatus) {
    try {
      await adminVpsApi.setStatus(v.id, status);
      toast(`VPS marked ${status.toLowerCase()}.`, 'success');
      reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not change status.', 'error');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Forex VPS</h1>
          <p className="text-sm text-gray-500">
            Deliver credentials for paid VPS orders within the 1-hour SLA.
            {filter === 'PENDING_SETUP' && pendingCount > 0 ? ` ${pendingCount} waiting.` : ''}
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-gray-200 bg-white p-1">
          {FILTERS.map((f) => (
            <button
              key={f.label}
              onClick={() => setFilter(f.value)}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors',
                filter === f.value ? 'bg-brand-600 text-white' : 'text-gray-600 hover:text-gray-900',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingBlock label="Loading VPS orders…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Server className="h-6 w-6" />}
          title="Nothing here"
          description="No VPS orders match this filter."
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">SLA</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((v) => (
                <tr key={v.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/60">
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{v.customer?.email ?? '—'}</div>
                    <div className="font-mono text-xs text-gray-400">{v.reference}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {v.planName}
                    <span className="ml-1 text-xs text-gray-400">· {v.cycle}</span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-900">
                    {v.amount ? `$${v.amount}` : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold',
                        STATUS_CLS[v.status],
                      )}
                    >
                      {v.status.toLowerCase().replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {v.status === 'PENDING_SETUP' ? (
                      v.overdue ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-red-600">
                          <AlertTriangle className="h-3.5 w-3.5" /> Overdue
                        </span>
                      ) : (
                        <span className="text-amber-600">
                          by {new Date(v.dueBy).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )
                    ) : v.provisionedAt ? (
                      <span className="text-gray-400">
                        {new Date(v.provisionedAt).toLocaleDateString()}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      {v.status === 'ACTIVE' && (
                        <button
                          onClick={() => changeStatus(v, 'SUSPENDED')}
                          className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                        >
                          Suspend
                        </button>
                      )}
                      {v.status === 'SUSPENDED' && (
                        <button
                          onClick={() => changeStatus(v, 'ACTIVE')}
                          className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                        >
                          Reactivate
                        </button>
                      )}
                      <Button size="sm" onClick={() => setProvision(v)}>
                        {v.provisioned ? 'Edit login' : 'Provision'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <ProvisionDialog vps={provision} onClose={() => setProvision(null)} onDone={reload} />
    </div>
  );
}
