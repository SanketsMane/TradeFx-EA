import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { portalApi, type AgreementStatus } from '@/lib/api';

/**
 * The EA User Agreement & Risk Disclosure. Shown before any download when the
 * customer has not yet accepted the current version. Accepting records the
 * signature server-side; downloads are also enforced on the server.
 */
export default function AgreementDialog({
  open,
  onClose,
  agreement,
  onAccepted,
}: {
  open: boolean;
  onClose: () => void;
  agreement: AgreementStatus;
  onAccepted: () => void;
}) {
  const toast = useToast();
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);

  const accept = async () => {
    if (!checked) return;
    setBusy(true);
    try {
      await portalApi.acceptAgreement();
      onAccepted();
    } catch (e) {
      toast(
        e instanceof Error ? e.message : 'Could not record your agreement. Please try again.',
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={agreement.title}
      description="Please read and accept this agreement before downloading. Required for all members."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={accept} disabled={!checked || busy}>
            {busy ? 'Saving…' : 'Agree & continue'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-gray-400">
          <ShieldCheck className="h-4 w-4 text-brand-600" /> Version {agreement.version}
        </div>

        <ol className="space-y-3">
          {agreement.clauses.map((clause, i) => (
            <li key={i} className="flex gap-3 text-sm leading-relaxed text-gray-700">
              <span className="grid h-6 w-6 shrink-0 place-content-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                {i + 1}
              </span>
              <span>{clause}</span>
            </li>
          ))}
        </ol>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
          />
          <span className="text-sm font-medium text-gray-800">
            I agree to the terms and conditions
          </span>
        </label>
      </div>
    </Dialog>
  );
}
