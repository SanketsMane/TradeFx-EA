import { useState, type FormEvent } from 'react';
import Logo from '@/components/marketing/Logo';
import { useSeo } from '@/lib/useSeo';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { resetPassword } from '@/lib/api';

export default function ResetPasswordPage() {
  useSeo({ title: 'Choose a new password', path: '/reset-password', noindex: true });

  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') ?? '';
  const email = params.get('email') ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const missing = !token || !email;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password !== confirm) return setError('Passwords do not match.');
    setLoading(true);
    try {
      await resetPassword(email, token, password);
      setDone(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset your password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="site flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-md rounded-2xl border border-line bg-panel p-8">
        <div className="mb-6 flex items-center gap-2.5">
          <Logo />
        </div>

        {done ? (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-raise text-soft">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="display text-2xl">Password updated</h1>
            <p className="mt-2 text-sm text-faint">
              You can now sign in with your new password. Redirecting&hellip;
            </p>
            <Link to="/login" className="mt-6 inline-block text-sm font-medium text-action-text hover:text-fg">
              Go to sign in
            </Link>
          </div>
        ) : missing ? (
          <div className="text-center">
            <h1 className="display text-2xl">Invalid reset link</h1>
            <p className="mt-2 text-sm text-faint">
              This link is missing information or has expired. Please request a new one.
            </p>
            <Link
              to="/forgot-password"
              className="mt-6 inline-block text-sm font-medium text-action-text hover:text-fg"
            >
              Request a new link
            </Link>
          </div>
        ) : (
          <>
            <h1 className="display text-2xl">Choose a new password</h1>
            <p className="mt-1.5 text-sm text-faint">
              Resetting the password for <span className="font-medium text-soft">{email}</span>.
            </p>
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-soft">New password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-soft">Confirm password</label>
                <input
                  type="password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter password"
                  className="field"
                />
              </div>
              {error && <p className="text-sm text-bad">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="btn btn-brand w-full disabled:opacity-60"
              >
                {loading ? 'Updating…' : 'Update password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
