import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { authJson, getAuthDb, getSessionUser, readJson } from '~/lib/server/novaris-auth.server';

export async function loader({ request, context }: LoaderFunctionArgs) {
  const db = getAuthDb(context);

  if (!db) {
    return authJson({ error: 'NOVARIS ID database is not configured.' }, 503);
  }

  const user = await getSessionUser(db, request);

  if (!user) {
    return authJson({ error: 'Sign in to view your projects.' }, 401);
  }

  const result = await db
    .prepare(
      'SELECT id, name, description, framework, repository_url AS repositoryUrl, created_at AS createdAt, updated_at AS updatedAt FROM projects WHERE owner_id = ? ORDER BY updated_at DESC',
    )
    .bind(user.id)
    .all();

  return authJson({ projects: result.results });
}

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== 'POST') {
    return authJson({ error: 'Method not allowed' }, 405, { Allow: 'POST' });
  }

  const db = getAuthDb(context);

  if (!db) {
    return authJson({ error: 'NOVARIS ID database is not configured.' }, 503);
  }

  const user = await getSessionUser(db, request);

  if (!user) {
    return authJson({ error: 'Sign in to create a project.' }, 401);
  }

  const body = await readJson(request);
  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 120) : '';
  const description = typeof body?.description === 'string' ? body.description.trim().slice(0, 2000) : '';
  const framework = typeof body?.framework === 'string' ? body.framework.trim().slice(0, 80) : null;

  if (!name) {
    return authJson({ error: 'Project name is required.' }, 400);
  }

  const id = crypto.randomUUID();
  await db
    .prepare('INSERT INTO projects (id, owner_id, name, description, framework) VALUES (?, ?, ?, ?, ?)')
    .bind(id, user.id, name, description, framework)
    .run();

  return authJson({ project: { id, ownerId: user.id, name, description, framework } }, 201);
}
