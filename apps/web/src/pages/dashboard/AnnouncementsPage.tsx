import { useState } from 'react';
import { Megaphone, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { Card, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Switch, Textarea } from '@/components/ui/form';
import { useToast } from '@/components/ui/toast';
import { useAsync } from '@/hooks/useAsync';
import {
  adminAnnouncementsApi,
  type AdminAnnouncement,
  type AnnouncementLevel,
} from '@/lib/api';

const LEVELS: { value: AnnouncementLevel; label: string }[] = [
  { value: 'INFO', label: 'Info (blue)' },
  { value: 'SUCCESS', label: 'Success (green)' },
  { value: 'WARNING', label: 'Warning (amber)' },
  { value: 'CRITICAL', label: 'Critical (red)' },
];

const LEVEL_BADGE: Record<AnnouncementLevel, string> = {
  INFO: 'bg-brand-50 text-brand-700',
  SUCCESS: 'bg-emerald-50 text-emerald-700',
  WARNING: 'bg-amber-50 text-amber-700',
  CRITICAL: 'bg-red-50 text-red-700',
};

/** Convert a `datetime-local` value to ISO, or null when empty. */
const toIso = (v: string): string | null => (v ? new Date(v).toISOString() : null);

function CreateAnnouncement({ onCreated }: { onCreated: () => void }) {
  const toast = useToast();
  const empty = {
    title: '',
    body: '',
    level: 'INFO' as AnnouncementLevel,
    active: true,
    startsAt: '',
    endsAt: '',
  };
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    setErr(null);
    const title = form.title.trim();
    if (title.length < 2) {
      setErr('Title must be at least 2 characters.');
      return;
    }
    const startsAt = toIso(form.startsAt);
    const endsAt = toIso(form.endsAt);
    if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) {
      setErr('The end time must be after the start time.');
      return;
    }
    setBusy(true);
    try {
      await adminAnnouncementsApi.create({
        title,
        body: form.body.trim() || undefined,
        level: form.level,
        active: form.active,
        startsAt,
        endsAt,
      });
      toast('Announcement published', 'success');
      setForm(empty);
      onCreated();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not create announcement.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-5">
      <h3 className="text-base font-semibold text-gray-900">New announcement</h3>
      <p className="mt-1 text-sm text-gray-500">
        Active announcements show as a banner at the top of every customer&rsquo;s dashboard. Each
        visitor can dismiss them.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Title">
          <Input
            placeholder="Scheduled maintenance this Sunday"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
        </Field>
        <Field label="Level">
          <Select
            value={form.level}
            onChange={(e) => setForm((f) => ({ ...f, level: e.target.value as AnnouncementLevel }))}
          >
            {LEVELS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="mt-3">
        <Field label="Message (optional)">
          <Textarea
            rows={3}
            placeholder="Add any detail customers should read."
            value={form.body}
            onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
          />
        </Field>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Show from (optional)">
          <Input
            type="datetime-local"
            value={form.startsAt}
            onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
          />
        </Field>
        <Field label="Hide after (optional)">
          <Input
            type="datetime-local"
            value={form.endsAt}
            onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))}
          />
        </Field>
      </div>
      <label className="mt-4 flex items-center gap-2.5 text-sm text-gray-700">
        <Switch checked={form.active} onChange={(active) => setForm((f) => ({ ...f, active }))} />
        Show this announcement now
      </label>
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
      <div className="mt-4 flex justify-end">
        <Button onClick={save} disabled={busy}>
          {busy ? 'Publishing…' : 'Publish announcement'}
        </Button>
      </div>
    </Card>
  );
}

function windowLabel(a: AdminAnnouncement): string {
  const start = a.startsAt ? new Date(a.startsAt).toLocaleString() : null;
  const end = a.endsAt ? new Date(a.endsAt).toLocaleString() : null;
  if (start && end) return `${start} → ${end}`;
  if (start) return `From ${start}`;
  if (end) return `Until ${end}`;
  return 'Always';
}

function Row({ a, onChanged }: { a: AdminAnnouncement; onChanged: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const toggle = async (active: boolean) => {
    setBusy(true);
    try {
      await adminAnnouncementsApi.update(a.id, { active });
      onChanged();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not update announcement', 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirm(`Delete “${a.title}”? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await adminAnnouncementsApi.remove(a.id);
      toast('Announcement deleted', 'success');
      onChanged();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not delete announcement', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <tr className="border-b border-gray-50 align-top hover:bg-gray-50">
      <td className="px-4 py-3">
        <div className="font-semibold text-gray-900">{a.title}</div>
        {a.body && <div className="mt-0.5 max-w-md text-sm text-gray-500">{a.body}</div>}
      </td>
      <td className="px-4 py-3">
        <span
          className={`rounded px-2 py-0.5 text-xs font-semibold ${LEVEL_BADGE[a.level]}`}
        >
          {a.level}
        </span>
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">{windowLabel(a)}</td>
      <td className="px-4 py-3 text-sm text-gray-500">
        {a.createdBy?.fullName || a.createdBy?.email || '—'}
      </td>
      <td className="px-4 py-3">
        <Switch checked={a.active} onChange={toggle} />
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

export default function AnnouncementsPage() {
  const { data, loading, error, reload } = useAsync(() => adminAnnouncementsApi.list(), []);
  const list = data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements"
        subtitle="Post a banner to every customer's dashboard — maintenance windows, new features, or important notices."
      />

      <CreateAnnouncement onCreated={reload} />

      {loading ? (
        <LoadingBlock label="Loading announcements…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-6 w-6" />}
          title="No announcements yet"
          description="Publish your first banner above."
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">Announcement</th>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3">Window</th>
                <th className="px-4 py-3">Created by</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {list.map((a) => (
                <Row key={a.id} a={a} onChanged={reload} />
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
