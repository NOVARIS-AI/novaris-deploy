import type { ActionFunctionArgs } from 'react-router';
import { authJson, getAuthDb, hashPassword, readJson } from '~/lib/server/novaris-auth.server';

async function digest(token: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));

  let binary = '';

  for (const byte of new Uint8Array(bytes)) {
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
  const token = typeof body?.token === 'string' ? body.token : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (token.length < 32 || token.length > 128) {
    return authJson({ error: 'This password reset link is invalid or expired.' }, 400);
  }

  if (password.length < 10 || password.length > 128) {
    return authJson({ error: 'Password must be between 10 and 128 characters.' }, 400);
  }

  const row = await db
    .prepare(
      "SELECT id, user_id AS userId FROM novaris_auth_tokens WHERE token_hash = ? AND purpose = 'reset_password' AND consumed_at IS NULL AND expires_at > ?",
    )
    .bind(await digest(token), new Date().toISOString())
    .first<{ id: string; userId: string }>();

  if (!row) {
    return authJson({ error: 'This password reset link is invalid or expired.' }, 400);
  }

  const credentials = await hashPassword(password);
  await db.batch([
    db
      .prepare(
        'UPDATE novaris_users SET password_hash = ?, password_salt = ?, password_iterations = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      )
      .bind(credentials.hash, credentials.salt, credentials.iterations, row.userId),
    db.prepare('UPDATE novaris_auth_tokens SET consumed_at = CURRENT_TIMESTAMP WHERE id = ?').bind(row.id),
    db.prepare('DELETE FROM novaris_sessions WHERE user_id = ?').bind(row.userId),
    db
      .prepare(
        "UPDATE novaris_auth_tokens SET consumed_at = CURRENT_TIMESTAMP WHERE user_id = ? AND purpose = 'reset_password' AND consumed_at IS NULL",
      )
      .bind(row.userId),
  ]);

  return authJson({ success: true, message: 'Your password has been updated. Please sign in again.' });
}
