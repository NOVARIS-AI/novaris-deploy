import type { ActionFunctionArgs } from 'react-router';
import {
  authJson,
  authUnavailable,
  checkAuthRateLimit,
  clientAddress,
  clearAuthFailures,
  createSession,
  getAuthDb,
  normalizeEmail,
  rateLimitKey,
  readJson,
  recordAuthFailure,
  verifyPassword,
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

  if (!email || !password || password.length > 128) {
    return authJson({ error: 'Email or password is incorrect.' }, 401);
  }

  const key = await rateLimitKey(email, clientAddress(request));

  if (!(await checkAuthRateLimit(db, key))) {
    return authJson({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
  }

  const user = await db
    .prepare(
      'SELECT id, email, password_hash AS passwordHash, password_salt AS passwordSalt, password_iterations AS passwordIterations, display_name AS displayName, role, email_verified AS emailVerified FROM novaris_users WHERE email = ?',
    )
    .bind(email)
    .first<{
      id: string;
      email: string;
      passwordHash: string;
      passwordSalt: string;
      passwordIterations: number;
      displayName: string;
      role: string;
      emailVerified: number;
    }>();

  if (!user || !(await verifyPassword(password, user.passwordSalt, user.passwordHash, user.passwordIterations))) {
    await recordAuthFailure(db, key);
    return authJson({ error: 'Email or password is incorrect.' }, 401);
  }

  const session = await createSession(db, user.id);
  await clearAuthFailures(db, key);
  await db.prepare('UPDATE novaris_users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?').bind(user.id).run();

  return authJson(
    {
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
        emailVerified: Boolean(user.emailVerified),
      },
    },
    200,
    { 'Set-Cookie': session.cookie },
  );
}
