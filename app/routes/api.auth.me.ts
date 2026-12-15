import type { LoaderFunctionArgs } from 'react-router';
import { authJson, authUnavailable, getAuthDb, getSessionUser } from '~/lib/server/novaris-auth.server';

export async function loader({ request, context }: LoaderFunctionArgs) {
  const db = getAuthDb(context);

  if (!db) {
    return authUnavailable();
  }

  const user = await getSessionUser(db, request);

  if (!user) {
    return authJson({ user: null });
  }

  return authJson({ user: { ...user, emailVerified: Boolean(user.emailVerified) } });
}
