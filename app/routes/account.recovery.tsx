import { useState } from 'react';
import { useSearchParams, Link } from 'react-router';
import { Header } from '~/components/header/Header';

export default function AccountRecovery() {
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const resetToken = params.get('reset') || '';
  const verifyToken = params.get('verify') || '';

  async function send(path: string, body: Record<string, string>) {
    setBusy(true);
    setMessage('');

    try {
      const response = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = (await response.json()) as { message?: string; error?: string };
      setMessage(data.message || data.error || 'Request completed.');
    } catch {
      setMessage('Could not reach Novaris ID. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Header />
      <main className="min-h-[calc(100vh-3.5rem)] bg-[#09090b] px-4 py-12 text-zinc-100">
        <section className="mx-auto max-w-md rounded-2xl border border-white/10 bg-[#111114] p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">NOVARIS ID</p>
          <h1 className="mt-2 text-2xl font-semibold">
            {verifyToken ? 'Verify your email' : resetToken ? 'Choose a new password' : 'Account recovery'}
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            {verifyToken
              ? 'Confirm the email address connected to your account.'
              : resetToken
                ? 'Create a new password for your Novaris ID.'
                : 'Request a password reset or resend your verification email.'}
          </p>
          {verifyToken ? (
            <button
              disabled={busy}
              onClick={() => send('/api/auth/verify', { token: verifyToken })}
              className="mt-6 w-full rounded-lg bg-violet-600 px-4 py-3 text-sm font-semibold disabled:opacity-50"
            >
              {busy ? 'Verifying…' : 'Verify email address'}
            </button>
          ) : resetToken ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void send('/api/auth/reset', { token: resetToken, password });
              }}
              className="mt-6 space-y-4"
            >
              <label className="block text-sm">
                New password
                <input
                  type="password"
                  required
                  minLength={10}
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-3 outline-none focus:border-violet-400"
                />
              </label>
              <button
                disabled={busy}
                className="w-full rounded-lg bg-violet-600 px-4 py-3 text-sm font-semibold disabled:opacity-50"
              >
                {busy ? 'Updating…' : 'Update password'}
              </button>
            </form>
          ) : (
            <div className="mt-6 space-y-4">
              <label className="block text-sm">
                Email address
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-3 outline-none focus:border-violet-400"
                  placeholder="you@example.com"
                />
              </label>
              <button
                disabled={busy}
                onClick={() => send('/api/auth/reset-request', { email })}
                className="w-full rounded-lg bg-violet-600 px-4 py-3 text-sm font-semibold disabled:opacity-50"
              >
                Send password reset email
              </button>
              <button
                disabled={busy}
                onClick={() => send('/api/auth/verify-request', { email })}
                className="w-full rounded-lg border border-white/15 px-4 py-3 text-sm disabled:opacity-50"
              >
                Resend verification email
              </button>
            </div>
          )}
          {message && (
            <p
              role="status"
              className="mt-4 rounded-lg border border-white/10 bg-white/[.04] p-3 text-sm text-zinc-300"
            >
              {message}
            </p>
          )}
          <Link to="/account" className="mt-6 block text-center text-sm text-violet-300">
            Back to sign in
          </Link>
        </section>
      </main>
    </>
  );
}
