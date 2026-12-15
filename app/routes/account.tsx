import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Header } from '~/components/header/Header';

type AuthUser = { id: string; email: string; displayName: string; role: string; emailVerified: boolean };

export default function Account() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get('oauth_error');

    if (!oauthError) {
      return;
    }

    const messages: Record<string, string> = {
      provider_not_configured: 'This sign-in provider is not configured yet. Add its OAuth credentials in Cloudflare.',
      verified_email_required: 'Your provider must supply a verified email address.',
      state_mismatch: 'The sign-in request expired or could not be verified. Please try again.',
      authorization_denied: 'Sign-in was cancelled.',
      database_unavailable: 'NOVARIS ID is temporarily unavailable.',
      token_exchange_failed: 'The provider could not complete sign-in. Please try again.',
      oauth_failed: 'Social sign-in failed. Please try again.',
    };
    setMessage(messages[oauthError] || 'Social sign-in could not be completed.');
    window.history.replaceState({}, '', '/account');
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then((response) => (response.ok ? (response.json() as Promise<{ user?: AuthUser | null }>) : { user: null }))
      .then((data) => {
        if (active && data.user) {
          setUser(data.user);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');

    try {
      const response = await fetch(mode === 'login' ? '/api/auth/login' : '/api/auth/register', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, displayName }),
      });

      const responseText = await response.text();

      let data: { user?: AuthUser; message?: string; error?: string };

      try {
        data = JSON.parse(responseText) as { user?: AuthUser; message?: string; error?: string };
      } catch {
        const detail = responseText.trim().slice(0, 240);
        throw new Error(detail || `Server returned a non-JSON response (HTTP ${response.status}).`);
      }

      if (!response.ok) {
        throw new Error(data.error || `Authentication failed (HTTP ${response.status}).`);
      }

      setUser(data.user ?? null);
      setMessage(data.message || 'You are signed in to Novaris ID.');
      setPassword('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    setUser(null);
    setMessage('You have signed out.');
  }

  return (
    <>
      <Header />
      <main className="min-h-[calc(100vh-3.5rem)] bg-[#09090b] px-4 py-12 text-zinc-100 sm:py-16">
        <section className="mx-auto w-full max-w-md rounded-2xl border border-white/10 bg-[#111114] p-6 shadow-2xl shadow-black/30 sm:p-8">
          <div className="mb-7 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-xl font-bold">
              N
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[.22em] text-violet-300">
              One identity. Novaris.
            </p>
            <h1 className="mt-2 text-2xl font-semibold">
              {user ? 'Your Novaris ID' : mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              {user
                ? 'Your account is connected to this browser session.'
                : 'Sign in or create an account to use Novaris Deploy.'}
            </p>
            {!user && (
              <Link to="/account/recovery" className="mt-3 inline-block text-sm text-violet-300 hover:text-violet-200">
                Forgot password or verify email?
              </Link>
            )}
          </div>
          {user ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/10 bg-white/[.03] p-4">
                <p className="font-medium">{user.displayName || user.email}</p>
                <p className="mt-1 text-sm text-zinc-400">{user.email}</p>
                <p className="mt-3 text-xs text-amber-300">
                  Email verification will be enabled when a mail delivery service is connected.
                </p>
              </div>
              <button
                onClick={signOut}
                className="w-full rounded-lg border border-white/15 px-4 py-3 text-sm font-semibold hover:bg-white/[.06]"
              >
                Sign out
              </button>
              <Link to="/" className="block text-center text-sm text-violet-300 hover:text-violet-200">
                Return to workspace
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-5 grid grid-cols-2 rounded-lg bg-black/30 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setMessage('');
                  }}
                  className={`rounded-md px-3 py-2 text-sm font-medium ${mode === 'login' ? 'bg-white/10 text-white' : 'text-zinc-400'}`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setMessage('');
                  }}
                  className={`rounded-md px-3 py-2 text-sm font-medium ${mode === 'register' ? 'bg-white/10 text-white' : 'text-zinc-400'}`}
                >
                  Create account
                </button>
              </div>
              <div className="mb-5 space-y-2">
                <a
                  href="/api/auth/oauth/google"
                  className="flex w-full items-center justify-center gap-3 rounded-lg border border-white/15 bg-white/[.04] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/[.08]"
                >
                  <img src="/icons/Google.svg" alt="" className="h-5 w-5" /> Continue with Google
                </a>
                <a
                  href="/api/auth/oauth/github"
                  className="flex w-full items-center justify-center gap-3 rounded-lg border border-white/15 bg-white/[.04] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/[.08]"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-5 w-5 items-center justify-center rounded bg-white text-[10px] font-bold text-black"
                  >
                    GH
                  </span>{' '}
                  Continue with GitHub
                </a>
                <div className="flex items-center gap-3 py-1 text-[11px] uppercase tracking-wider text-zinc-500">
                  <span className="h-px flex-1 bg-white/10" />
                  or use email
                  <span className="h-px flex-1 bg-white/10" />
                </div>
              </div>
              <form onSubmit={submit} className="space-y-4">
                {mode === 'register' && (
                  <label className="block text-sm text-zinc-300">
                    Display name
                    <input
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      maxLength={80}
                      autoComplete="name"
                      className="mt-1.5 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-3 text-white outline-none focus:border-violet-400"
                      placeholder="Your name"
                    />
                  </label>
                )}
                <label className="block text-sm text-zinc-300">
                  Email address
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-3 text-white outline-none focus:border-violet-400"
                    placeholder="you@example.com"
                  />
                </label>
                <label className="block text-sm text-zinc-300">
                  Password
                  <input
                    type="password"
                    required
                    minLength={mode === 'register' ? 10 : 1}
                    maxLength={128}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-3 text-white outline-none focus:border-violet-400"
                    placeholder={mode === 'register' ? 'At least 10 characters' : 'Your password'}
                  />
                </label>
                <button
                  disabled={busy}
                  className="w-full rounded-lg bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-wait disabled:opacity-60"
                >
                  {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create Novaris ID'}
                </button>
              </form>
              {message && (
                <p
                  role="status"
                  className="mt-4 rounded-lg border border-white/10 bg-white/[.04] p-3 text-sm text-zinc-300"
                >
                  {message}
                </p>
              )}
              <p className="mt-5 text-center text-xs leading-5 text-zinc-500">
                Your password is hashed before storage. Sessions use secure, HTTP-only cookies.
              </p>
            </>
          )}
        </section>
      </main>
    </>
  );
}
