import type { ActionFunctionArgs } from 'react-router';
import { authJson, getAuthDb, normalizeEmail, readJson } from '~/lib/server/novaris-auth.server';

type MailEnv = { RESEND_API_KEY?: string; NOVARIS_FROM_EMAIL?: string };
type AuthContext = { cloudflare?: { env?: MailEnv & { NOVARIS_DB?: D1Database } } };

function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);

  let binary = '';

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function digest(token: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));

  let binary = '';

  for (const byte of new Uint8Array(bytes)) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function sendMail(env: MailEnv, to: string, subject: string, html: string) {
  if (!env.RESEND_API_KEY || !env.NOVARIS_FROM_EMAIL) {
    return false;
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.NOVARIS_FROM_EMAIL, to: [to], subject, html }),
  });

  return response.ok;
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
    .prepare('SELECT id, email, email_verified AS emailVerified FROM novaris_users WHERE email = ?')
    .bind(email)
    .first<{ id: string; email: string; emailVerified: number }>();

  // Keep the response identical whether or not the account exists.
  if (user && !user.emailVerified) {
    const token = randomToken();
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    await db
      .prepare(
        "UPDATE novaris_auth_tokens SET consumed_at = CURRENT_TIMESTAMP WHERE user_id = ? AND purpose = 'verify_email' AND consumed_at IS NULL",
      )
      .bind(user.id)
      .run();
    await db
      .prepare(
        "INSERT INTO novaris_auth_tokens (id, user_id, token_hash, purpose, expires_at) VALUES (?, ?, ?, 'verify_email', ?)",
      )
      .bind(crypto.randomUUID(), user.id, await digest(token), expires)
      .run();

    const origin = new URL(request.url).origin;
    const link = origin + '/account?verify=' + encodeURIComponent(token);
    const env = (context as AuthContext).cloudflare?.env ?? {};

    const sent = await sendMail(
      env,
      email,
      'Verify your Novaris ID',
      '<p>Confirm your email address to finish setting up Novaris ID.</p><p><a href="' +
        link +
        '">Verify email address</a></p><p>This link expires in 24 hours. If you did not request this, ignore this message.</p>',
    );

    if (!sent) {
      return authJson(
        {
          error:
            'Email delivery is not configured. Add RESEND_API_KEY and NOVARIS_FROM_EMAIL to your Worker secrets/variables.',
        },
        503,
      );
    }
  }

  return authJson({ message: 'If this account needs verification, a verification email has been sent.' });
}
