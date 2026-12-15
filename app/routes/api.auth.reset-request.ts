import type { ActionFunctionArgs } from 'react-router';
import { authJson, getAuthDb, normalizeEmail, readJson } from '~/lib/server/novaris-auth.server';

type MailEnv = { RESEND_API_KEY?: string; NOVARIS_FROM_EMAIL?: string };
type AuthContext = { cloudflare?: { env?: MailEnv & { NOVARIS_DB?: D1Database } } };

async function digest(token: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));

  let binary = '';

  for (const byte of new Uint8Array(bytes)) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);

  let binary = '';

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== 'POST') {
    return authJson({ error: 'Method not allowed' }, 405);
  }

  const db = getAuthDb(context);

  if (!db) {
    return authJson({ error: 'NOVARIS ID database is not configured.' }, 503);
  }

  const body = await readJson(request);
  const email = normalizeEmail(body?.email);

  if (!email) {
    return authJson({ error: 'Enter a valid email address.' }, 400);
  }

  const user = await db
    .prepare('SELECT id, email FROM novaris_users WHERE email = ?')
    .bind(email)
    .first<{ id: string; email: string }>();

  if (user) {
    const token = randomToken();
    const expires = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    await db
      .prepare(
        "UPDATE novaris_auth_tokens SET consumed_at = CURRENT_TIMESTAMP WHERE user_id = ? AND purpose = 'reset_password' AND consumed_at IS NULL",
      )
      .bind(user.id)
      .run();
    await db
      .prepare(
        "INSERT INTO novaris_auth_tokens (id, user_id, token_hash, purpose, expires_at) VALUES (?, ?, ?, 'reset_password', ?)",
      )
      .bind(crypto.randomUUID(), user.id, await digest(token), expires)
      .run();

    const env = (context as AuthContext).cloudflare?.env ?? {};

    if (!env.RESEND_API_KEY || !env.NOVARIS_FROM_EMAIL) {
      return authJson(
        {
          error:
            'Password recovery email is not configured. Add RESEND_API_KEY and NOVARIS_FROM_EMAIL to Worker settings.',
        },
        503,
      );
    }

    const link = new URL('/account?reset=' + encodeURIComponent(token), new URL(request.url).origin).toString();

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.NOVARIS_FROM_EMAIL,
        to: [email],
        subject: 'Reset your Novaris ID password',
        html:
          '<p>A password reset was requested for your Novaris ID.</p><p><a href="' +
          link +
          '">Reset password</a></p><p>This link expires in 30 minutes. Ignore this message if you did not request it.</p>',
      }),
    });

    if (!response.ok) {
      return authJson({ error: 'Could not send the recovery email. Check your email provider configuration.' }, 502);
    }
  }

  return authJson({ message: 'If an account exists for that address, a password recovery email has been sent.' });
}
