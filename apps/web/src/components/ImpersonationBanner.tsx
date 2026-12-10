import { useState } from 'react';
import { Eye, LogOut } from 'lucide-react';
import { getImpersonator, getUser, stopImpersonation } from '@/lib/api';

/**
 * App-wide bar shown only while an admin is viewing a customer account. Makes
 * the read-only impersonation impossible to miss and offers a one-click exit
 * that restores the admin's own session (no re-login).
 */
export default function ImpersonationBanner() {
  const impersonator = getImpersonator();
  const viewing = getUser();
  const [busy, setBusy] = useState(false);

  if (!impersonator) return null;

  const exit = async () => {
    setBusy(true);
    try {
      await stopImpersonation();
    } catch {
      // Even if the server call fails, fall back to a clean sign-out so the
      // admin is never stuck inside a customer session.
    } finally {
      // Full reload so the whole app re-reads the restored admin session.
      window.location.assign('/dashboard/users');
    }
  };

  return (
    <div className="sticky top-0 z-[100] flex items-center gap-3 bg-amber-500 px-4 py-2 text-sm text-amber-950 shadow-sm">
      <Eye className="h-4 w-4 shrink-0" />
      <span className="min-w-0 flex-1 truncate">
        Viewing <strong>{viewing?.email ?? 'a customer'}</strong>&apos;s account — read-only. No
        changes you make here are saved.
      </span>
      <button
        type="button"
        onClick={exit}
        disabled={busy}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-amber-950/90 px-3 py-1 font-semibold text-amber-50 hover:bg-amber-950 disabled:opacity-60"
      >
        <LogOut className="h-3.5 w-3.5" />
        {busy ? 'Exiting…' : 'Exit view'}
      </button>
    </div>
  );
}
