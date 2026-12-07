import { useEffect, useMemo, useState } from 'react';
import { Download, FileSignature } from 'lucide-react';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/form';
import { Badge, Card, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/misc';
import { adminAgreementsApi, type AgreementRecord } from '@/lib/api';

export default function AgreementsPage() {
  const [items, setItems] = useState<AgreementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await adminAgreementsApi.list());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load agreements');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return items;
    return items.filter(
      (r) =>
        r.user.email.toLowerCase().includes(needle) ||
        (r.user.fullName ?? '').toLowerCase().includes(needle),
    );
  }, [items, q]);

  const exportCsv = () => {
    const header = ['email', 'name', 'version', 'signed_at', 'ip'];
    const data = rows.map((r) => [
      r.user.email,
      r.user.fullName ?? '',
      r.version,
      new Date(r.acceptedAt).toISOString(),
      r.ip ?? '',
    ]);
    const csv = [header, ...data]
      .map((line) => line.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `agreements-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader
        title="Agreements"
        subtitle="Every member who accepted the EA User Agreement & Risk Disclosure before downloading."
        actions={
          <Button variant="secondary" onClick={exportCsv} disabled={rows.length === 0}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <Card className="mb-6 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Search member">
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or email" />
          </Field>
        </div>
      </Card>

      <Card>
        {loading ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<FileSignature className="h-10 w-10" />}
            title="No signed agreements yet"
            description="Members appear here once they accept the agreement before downloading."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs font-medium uppercase tracking-wide text-gray-400">
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Version</th>
                  <th className="px-4 py-3">Signed</th>
                  <th className="px-4 py-3">IP address</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-gray-50 align-top hover:bg-gray-50/60">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-800">{r.user.fullName ?? '—'}</div>
                      <div className="text-xs text-gray-500">{r.user.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="gray">v{r.version}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {new Date(r.acceptedAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{r.ip ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t border-gray-100 px-4 py-3 text-sm text-gray-500">
              {rows.length} signed agreement{rows.length === 1 ? '' : 's'}
            </div>
          </div>
        )}
      </Card>
    </>
  );
}
