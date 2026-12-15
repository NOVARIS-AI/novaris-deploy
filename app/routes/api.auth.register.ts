import type { ActionFunctionArgs } from 'react-router';
import {
  authJson,
  authUnavailable,
  checkAuthRateLimit,
  clientAddress,
  createSession,
  getAuthDb,
  hashPassword,
  normalizeEmail,
  rateLimitKey,
  readJson,
} from '~/lib/server/novaris-auth.server';

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== 'POST') {
    return authJson({ error: 'Method not allowed' }, 405, { Allow: 'POST' });
  }

  const db = getAuthDb(context);

  if (!db) {
    return authUnavailable();
  }

  const body = await readJson(request);
  const email = normalizeEmail(body?.email);
  const password = typeof body?.password === 'string' ? body.password : '';
  const displayName = typeof body?.displayName === 'string' ? body.displayName.trim().slice(0, 80) : '';

  if (!email) {
    return authJson({ error: 'Enter a valid email address.' }, 400);
  }

  if (password.length < 10 || password.length > 128) {
    return authJson({ error: 'Password must be between 10 and 128 characters.' }, 400);
  }

  const key = await rateLimitKey(email, clientAddress(request));

  if (!(await checkAuthRateLimit(db, key))) {
    return authJson({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
  }

  const existing = await db.prepare('SELECT id FROM novaris_users WHERE email = ?').bind(email).first();

  if (existing) {
    return authJson({ error: 'An account with this email already exists. Sign in instead.' }, 409);
  }

  const credentials = await hashPassword(password);
  const userId = crypto.randomUUID();

  try {
    await db
      .prepare(
        'INSERT INTO novaris_users (id, email, password_hash, password_salt, password_iterations, display_name) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .bind(userId, email, credentials.hash, credentials.salt, credentials.iterations, displayName)
      .run();

    const session = await createSession(db, userId);

    return authJson(
      {
        user: { id: userId, email, displayName, role: 'user', emailVerified: false },
        message: 'Your Novaris ID has been created.',
      },
      201,
      { 'Set-Cookie': session.cookie },
    );
  } catch {
    return authJson({ error: 'Could not create the account. Please try again.' }, 500);
  }
}
