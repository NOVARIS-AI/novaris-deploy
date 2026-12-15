import type { ActionFunctionArgs } from 'react-router';
import { authJson, clearSessionCookie, getAuthDb, revokeSession } from '~/lib/server/novaris-auth.server';

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== 'POST') {
    return authJson({ error: 'Method not allowed' }, 405, { Allow: 'POST' });
  }

  const db = getAuthDb(context);

  if (db) {
    await revokeSession(db, request);
  }

  return authJson({ success: true }, 200, { 'Set-Cookie': clearSessionCookie() });
}
