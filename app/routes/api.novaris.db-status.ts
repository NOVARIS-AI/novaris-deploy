import type { LoaderFunctionArgs } from 'react-router';

export async function loader({ context }: LoaderFunctionArgs) {
  const env = (context as any)?.cloudflare?.env;
  const db = env?.NOVARIS_DB;

  if (!db) {
    return Response.json({ configured: false, ready: false });
  }

  try {
    await db.prepare('SELECT 1').first();
    return Response.json({ configured: true, ready: true });
  } catch {
    return Response.json({ configured: true, ready: false });
  }
}
