import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, Eye, Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/form';
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  LoadingBlock,
  StatCard,
} from '@/components/ui/misc';
import { useToast } from '@/components/ui/toast';
import { CreateCopierDialog } from '@/components/copiers/CreateCopierDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useAsync } from '@/hooks/useAsync';
import { copierApi, type CopierConfig } from '@/lib/api';
import { products } from '@/lib/catalog';

const productName = (slug: string) => products.find((p) => p.slug === slug)?.name ?? slug;

export default function CopiersPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { data: copiers, loading, error, reload } = useAsync(() => copierApi.list(), []);
  const { data: limits } = useAsync(() => copierApi.limits(), []);
  const [addOpen, setAddOpen] = useState(false);
  const [toDelete, setToDelete] = useState<CopierConfig | null>(null);
  const [deleting, setDeleting] = useState(false);

  const list = copiers ?? [];
  const enabled = list.filter((c) => c.enabled).length;
  const receivers = list.reduce((n, c) => n + c._count.subscriptions, 0);
  const max = limits?.maxCopiers;
  const atCap = max !== undefined && list.length >= max;
  const unserved = products.filter((p) => !list.some((c) => c.productSlug === p.slug));

  const toggleEnabled = async (c: CopierConfig) => {
    try {
      await copierApi.update(c.id, { enabled: !c.enabled });
      reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Action failed', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await copierApi.remove(toDelete.id);
      toast('EA master deleted', 'success');
      setToDelete(null);
      reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Delete failed', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="EA Masters"
        subtitle="Each master runs an Expert Advisor and mirrors its trades to client accounts."
        actions={
          <Button onClick={() => setAddOpen(true)} disabled={atCap}>
            <Plus className="h-4 w-4" /> Create EA Master
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="EA Masters" value={list.length} sub={max ? `of ${max} allowed` : '\u00a0'} />
        <StatCard label="Active" value={enabled} sub="masters running" />
        <StatCard label="Receivers" value={receivers} sub="across all masters" />
        <StatCard
          label="Unserved products"
          value={unserved.length}
          sub={unserved.length ? 'no master attached' : 'every EA has a master'}
        />
      </div>

      <Card>
        <div className="flex items-center gap-2 border-b border-line/70 p-4 text-sm font-semibold text-fg">
          <Copy className="h-4 w-4 text-action" /> EA Masters
        </div>

        {loading ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={<Copy className="h-10 w-10" />}
            title="No EA masters yet"
            description="Create a master and pick the account the Expert Advisor runs on."
            action={
              <Button onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4" /> Create EA Master
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line/70 text-left text-xs font-medium uppercase tracking-wide text-faint">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Expert Advisor</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Receivers</th>
                  <th className="px-4 py-3">Enabled</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c.id} className="border-b border-line/50 hover:bg-sunk/60">
                    <td className="px-4 py-3">
                      <button
                        onClick={() => navigate(`/dashboard/copiers/${c.id}`)}
                        className="rounded font-medium text-fg hover:text-action focus-ring"
                      >
                        {c.name}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      {c.productSlug ? (
                        <Badge tone="blue">{productName(c.productSlug)}</Badge>
                      ) : (
                        <span className="text-faint">Internal</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-soft">
                      {c.sourceAccount.label}
                      <span className="ml-1 text-faint tabular-nums">· {c.sourceAccount.login}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="gray">{c._count.subscriptions}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Switch checked={c.enabled} onChange={() => toggleEnabled(c)} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => navigate(`/dashboard/copiers/${c.id}`)}
                          className="rounded-md p-1.5 text-faint hover:bg-raise hover:text-soft focus-ring"
                          title="View"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setToDelete(c)}
                          className="rounded-md p-1.5 text-faint hover:bg-bad/10 hover:text-bad focus-ring"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <CreateCopierDialog open={addOpen} onClose={() => setAddOpen(false)} onCreated={reload} />
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        danger
        title="Delete EA master?"
        confirmLabel="Delete"
        message={
          <>
            Delete <span className="font-medium">{toDelete?.name}</span> and all its receiver
            subscriptions? The accounts themselves stay. This cannot be undone.
          </>
        }
      />
    </>
  );
}
