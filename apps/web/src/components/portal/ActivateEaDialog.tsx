import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { CheckCircle2, Clock, Download, ShieldCheck } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import LicenseCode from '@/components/portal/LicenseCode';
import LicenseDownloads from '@/components/portal/LicenseDownloads';
import ConnectedCelebration from '@/components/portal/ConnectedCelebration';
import { portalApi, type EaLicense } from '@/lib/api';
import { money } from '@/lib/format';
import { cn } from '@/lib/utils';

/** The EA must re-verify hourly; seen within ~3h counts as online. */
const ONLINE_WINDOW_MS = 3 * 60 * 60 * 1000;
/** How often to re-check whether the EA has checked in, while the guide is open. */
const POLL_MS = 5000;

const isActivated = (l: EaLicense | null) => Boolean(l?.eaActivation && l.status === 'ACTIVE');

function sinceLabel(iso: string | null): string {
  if (!iso) return 'never';
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60_000) return 'just now';
  const mins = Math.round(diff / 60_000);
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  return `${Math.round(hrs / 24)} d ago`;
}

const STEPS = [
  {
    title: 'Copy the EA into MetaTrader 5',
    body: 'In MT5 open File → Open Data Folder, then put SanketsGold.ex5 into MQL5/Experts and the .set files into MQL5/Presets. Restart MT5 (or right-click Navigator → Refresh).',
  },
  {
    title: 'Enable Algo Trading',
    body: 'Turn on the “Algo Trading” button in the MT5 toolbar so the EA is allowed to place orders.',
  },
  {
    title: 'Attach the EA to a Gold (XAUUSD) chart',
    body: 'Open an XAUUSD chart, drag the Expert Advisor onto it, and on the Inputs tab load the .set preset that matches your account size.',
  },
  {
    title: 'Paste your licence code and pick Demo or Real',
    body: 'In the EA’s inputs, paste the licence code below and choose the account type. Click OK — the EA verifies with our server and starts. This page turns to Active automatically.',
  },
] as const;

/**
 * Activation for a self-installed Expert Advisor. There is no credentials form
 * on purpose: the EA reads the account login, server and Demo/Real flag from the
 * terminal itself and binds the licence on its first `POST /ea/verify`, so the
 * customer never hands over a password. While this panel is open it polls for
 * that first check-in and plays a success animation the moment it lands.
 */
export default function ActivateEaDialog({
  open,
  onClose,
  license,
  onConnected,
}: {
  open: boolean;
  onClose: () => void;
  license: EaLicense | null;
  onConnected?: () => void;
}) {
  const navigate = useNavigate();
  const [live, setLive] = useState<EaLicense | null>(license);
  const [celebrate, setCelebrate] = useState(false);
  const wasActivated = useRef(isActivated(license));

  // Reset to the freshly-selected licence each time the guide opens.
  useEffect(() => {
    if (open) {
      setLive(license);
      setCelebrate(false);
      wasActivated.current = isActivated(license);
    }
  }, [open, license]);

  // Poll for the EA's first check-in while we're waiting. Network/404 errors in
  // demo mode are swallowed — the guide simply won't advance on its own there.
  useEffect(() => {
    if (!open || !license || celebrate || isActivated(live)) return;
    const id = license.id;
    const timer = setInterval(async () => {
      try {
        const fresh = await portalApi.license(id);
        setLive(fresh);
        if (isActivated(fresh) && !wasActivated.current) {
          wasActivated.current = true;
          setCelebrate(true);
          onConnected?.();
        }
      } catch {
        /* backend unreachable / not found — keep showing the steps */
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [open, license, live, celebrate, onConnected]);

  if (!license) return null;

  const shown = live ?? license;
  const act = shown.eaActivation;
  const online = Boolean(act?.lastSeenAt && Date.now() - new Date(act.lastSeenAt).getTime() < ONLINE_WINDOW_MS);
  const activated = isActivated(shown);

  const finish = () => {
    onClose();
    navigate('/app');
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Activate ${shown.productName}`}
      description="Install the Expert Advisor on your own MetaTrader terminal and enter this code — no password required."
      footer={
        <Button variant="secondary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="relative space-y-5">
        <AnimatePresence>
          {celebrate && act && (
            <ConnectedCelebration accountLogin={act.accountLogin} onDone={finish} />
          )}
        </AnimatePresence>

        {/* Live status */}
        {activated ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              Active — running on account {act!.accountLogin}
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold capitalize">
                {act!.accountType.toLowerCase()}
              </span>
            </div>
            <dl className="mt-2 grid grid-cols-3 gap-2 text-xs text-emerald-900/80">
              <div>
                <dt className="text-emerald-700/70">Status</dt>
                <dd className="font-medium">
                  <span className={cn('inline-block h-2 w-2 rounded-full', online ? 'bg-emerald-500' : 'bg-gray-400')} />{' '}
                  {online ? 'Online' : `Seen ${sinceLabel(act!.lastSeenAt)}`}
                </dd>
              </div>
              <div>
                <dt className="text-emerald-700/70">Balance</dt>
                <dd className="font-medium">{act!.balance ? money(act!.balance) : '—'}</dd>
              </div>
              <div>
                <dt className="text-emerald-700/70">Equity</dt>
                <dd className="font-medium">{act!.equity ? money(act!.equity) : '—'}</dd>
              </div>
            </dl>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 animate-pulse text-amber-600" />
            <p className="text-xs leading-relaxed text-amber-900">
              Waiting for the Expert Advisor to check in. Follow the steps below — the moment the EA
              verifies from your terminal, this turns to <span className="font-semibold">Active</span>{' '}
              and live trades appear on your dashboard.
            </p>
          </div>
        )}

        {/* Licence code */}
        <div className="rounded-xl border border-gray-200 bg-white px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wider text-gray-400">Your licence code</p>
          <div className="mt-2">
            <LicenseCode code={shown.code} />
          </div>
        </div>

        {/* Downloads */}
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-400">
            Download your files
          </p>
          <LicenseDownloads licenseId={shown.id} />
        </div>

        {/* Steps */}
        <p className="text-xs font-medium uppercase tracking-wider text-gray-400">Installation</p>

        <ol className="space-y-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <span className="grid h-6 w-6 shrink-0 place-content-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900">
                  {i === 0 && <Download className="mr-1 inline h-3.5 w-3.5 text-gray-400" />}
                  {step.title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-gray-600">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>

        {/* Security reassurance */}
        <div className="flex gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
          <p className="text-xs leading-relaxed text-blue-900">
            We never ask for your trading password or server. The Expert Advisor runs on your own
            terminal and reads those from MetaTrader itself. One licence binds to the first account
            it runs on; you can ask support to move it if you change accounts.
          </p>
        </div>
      </div>
    </Dialog>
  );
}
