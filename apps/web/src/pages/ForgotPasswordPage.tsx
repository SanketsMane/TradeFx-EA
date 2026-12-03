import { useState, type FormEvent } from 'react';
import Logo from '@/components/marketing/Logo';
import { useSeo } from '@/lib/useSeo';
import { Link } from 'react-router-dom';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { forgotPassword } from '@/lib/api';

export default function ForgotPasswordPage() {
  useSeo({ title: 'Reset your password', path: '/forgot-password', noindex: true });

  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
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

        {sent ? (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-raise text-soft">
              <MailCheck className="h-6 w-6" />
            </div>
            <h1 className="display text-2xl">Check your email</h1>
            <p className="mt-2 text-sm text-faint">
              If an account exists for <span className="font-medium text-soft">{email}</span>, we&rsquo;ve
              sent a link to reset your password. It expires in 30 minutes.
            </p>
            <Link
              to="/login"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-action-text hover:text-fg"
            >
              <ArrowLeft className="h-4 w-4" /> Back to sign in
            </Link>
          </div>
        ) : (
          <>
            <h1 className="display text-2xl">Forgot your password?</h1>
            <p className="mt-1.5 text-sm text-faint">
              Enter your account email and we&rsquo;ll send you a link to reset it.
            </p>
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-soft">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="field"
                />
              </div>
              {error && <p className="text-sm text-bad">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="btn btn-brand w-full disabled:opacity-60"
              >
                {loading ? 'Sending…' : 'Send reset link'}
              </button>
            </form>
            <Link
              to="/login"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-faint hover:text-soft"
            >
              <ArrowLeft className="h-4 w-4" /> Back to sign in
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
