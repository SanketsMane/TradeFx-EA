import { useEffect, useRef, useState } from 'react';
import { Download, FileCog, FileText, Loader2, Package } from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import AgreementDialog from '@/components/portal/AgreementDialog';
import { portalApi, type AgreementStatus, type LicenseFile, type LicenseFiles } from '@/lib/api';
import { cn } from '@/lib/utils';

function fmtBytes(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${Math.round(b / 1024)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * The downloadable files for a licence: the EA binary (prominent) and the
 * preset .set files. Each download goes through an authenticated request, so
 * the files stay gated to the owner.
 */
export default function LicenseDownloads({ licenseId }: { licenseId: string }) {
  const toast = useToast();
  const [data, setData] = useState<LicenseFiles | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [agreement, setAgreement] = useState<AgreementStatus | null>(null);
  const [showAgreement, setShowAgreement] = useState(false);
  const pending = useRef<LicenseFile | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    portalApi
      .licenseFiles(licenseId)
      .then((d) => alive && setData(d))
      .catch(() => alive && setData({ version: null, files: [] }))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [licenseId]);

  // Agreement must be accepted before any download (also enforced server-side).
  useEffect(() => {
    let alive = true;
    portalApi
      .agreement()
      .then((a) => alive && setAgreement(a))
      .catch(() => alive && setAgreement(null));
    return () => {
      alive = false;
    };
  }, []);

  const runDownload = async (f: LicenseFile) => {
    setBusy(f.key);
    try {
      await portalApi.downloadLicenseFile(licenseId, f.filename);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Download failed. Please try again.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const download = (f: LicenseFile) => {
    // Gate every download behind the signed agreement.
    if (agreement && !agreement.accepted) {
      pending.current = f;
      setShowAgreement(true);
      return;
    }
    void runDownload(f);
  };

  const onAccepted = () => {
    setAgreement((a) => (a ? { ...a, accepted: true } : a));
    setShowAgreement(false);
    const f = pending.current;
    pending.current = null;
    if (f) void runDownload(f);
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading your files…
      </div>
    );
  }

  const ea = data?.files.find((f) => f.kind === 'ea');
  const guide = data?.files.find((f) => f.kind === 'guide');
  const presets = data?.files.filter((f) => f.kind === 'preset') ?? [];

  if (!ea && !guide && presets.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-xs leading-relaxed text-gray-600">
        Your download files are being prepared and were sent with your welcome email. If you can’t
        find them, reach us from the <span className="font-medium">Support</span> page and we’ll
        resend them right away.
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
      {ea && (
        <button
          type="button"
          onClick={() => download(ea)}
          disabled={busy === ea.key}
          className="flex w-full items-center gap-3 rounded-xl border border-brand-200 bg-brand-50/50 px-4 py-3 text-left transition-colors hover:bg-brand-50 disabled:opacity-60"
        >
          <span className="grid h-10 w-10 shrink-0 place-content-center rounded-lg bg-brand-600 text-white">
            {busy === ea.key ? <Loader2 className="h-5 w-5 animate-spin" /> : <Package className="h-5 w-5" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-gray-900">
              {ea.label}
              {data?.version && (
                <span className="ml-2 rounded bg-white px-1.5 py-0.5 text-[11px] font-medium text-brand-700">
                  v{data.version}
                </span>
              )}
            </span>
            <span className="block truncate text-xs text-gray-500">
              {ea.filename} · {fmtBytes(ea.bytes)}
            </span>
          </span>
          <Download className="h-4 w-4 shrink-0 text-brand-700" />
        </button>
      )}

      {guide && (
        <button
          type="button"
          onClick={() => download(guide)}
          disabled={busy === guide.key}
          className="flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-left transition-colors hover:bg-gray-50 disabled:opacity-60"
        >
          <span className="grid h-10 w-10 shrink-0 place-content-center rounded-lg bg-gray-900 text-white">
            {busy === guide.key ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <FileText className="h-5 w-5" />
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-gray-900">{guide.label}</span>
            <span className="block truncate text-xs text-gray-500">
              Step-by-step: member login &amp; EA activation · {fmtBytes(guide.bytes)}
            </span>
          </span>
          <Download className="h-4 w-4 shrink-0 text-gray-500" />
        </button>
      )}

      {presets.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white">
          <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-gray-400">
            <FileCog className="h-3.5 w-3.5" /> Preset files (by account size)
          </div>
          <ul className="divide-y divide-gray-50">
            {presets.map((f) => (
              <li key={f.key} className="flex items-center gap-3 px-4 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-medium text-gray-800">
                    <span className="truncate">{f.label}</span>
                    {f.recommended && (
                      <span className="shrink-0 rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700">
                        Recommended · $1,000
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-xs text-gray-400">
                    {f.filename} · {fmtBytes(f.bytes)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => download(f)}
                  disabled={busy === f.key}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60',
                  )}
                >
                  {busy === f.key ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  Download
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      </div>

      {agreement && (
        <AgreementDialog
          open={showAgreement}
          onClose={() => setShowAgreement(false)}
          agreement={agreement}
          onAccepted={onAccepted}
        />
      )}
    </>
  );
}
