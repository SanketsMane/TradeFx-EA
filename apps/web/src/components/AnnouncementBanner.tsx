import { useEffect, useState } from 'react';
import { AlertTriangle, Info, Megaphone, X } from 'lucide-react';
import { announcementsApi, type ActiveAnnouncement, type AnnouncementLevel } from '@/lib/api';
import { cn } from '@/lib/utils';

const KEY = 'dismissed_announcements';

const STYLE: Record<AnnouncementLevel, { bar: string; icon: typeof Info }> = {
  INFO: { bar: 'bg-brand-50 text-brand-900 border-brand-200', icon: Info },
  SUCCESS: { bar: 'bg-emerald-50 text-emerald-900 border-emerald-200', icon: Megaphone },
  WARNING: { bar: 'bg-amber-50 text-amber-900 border-amber-200', icon: AlertTriangle },
  CRITICAL: { bar: 'bg-red-50 text-red-900 border-red-200', icon: AlertTriangle },
};

function readDismissed(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function AnnouncementBanner() {
  const [items, setItems] = useState<ActiveAnnouncement[]>([]);
  const [dismissed, setDismissed] = useState<string[]>(readDismissed);

  useEffect(() => {
    announcementsApi
      .active()
      .then(setItems)
      .catch(() => undefined);
  }, []);

  const dismiss = (id: string) => {
    const next = [...new Set([...dismissed, id])];
    setDismissed(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const visible = items.filter((a) => !dismissed.includes(a.id));
  if (visible.length === 0) return null;

  return (
    <div className="space-y-2">
      {visible.map((a) => {
        const s = STYLE[a.level] ?? STYLE.INFO;
        const Icon = s.icon;
        return (
          <div
            key={a.id}
            className={cn('flex items-start gap-3 rounded-xl border px-4 py-3', s.bar)}
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">{a.title}</div>
              {a.body && <div className="mt-0.5 text-sm opacity-90">{a.body}</div>}
            </div>
            <button
              onClick={() => dismiss(a.id)}
              className="shrink-0 rounded-md p-1 opacity-60 transition-opacity hover:opacity-100"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
