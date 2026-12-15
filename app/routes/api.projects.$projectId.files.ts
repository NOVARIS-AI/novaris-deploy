import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { authJson, getAuthDb, getSessionUser, readJson } from '~/lib/server/novaris-auth.server';

const MAX_FILES = 500;
const MAX_FILE_BYTES = 256 * 1024;
const MAX_TOTAL_BYTES = 2 * 1024 * 1024;
const MAX_PATH_LENGTH = 500;

function validPath(path: string): boolean {
  return (
    path.length > 0 &&
    path.length <= MAX_PATH_LENGTH &&
    !path.startsWith('/') &&
    !path.includes('\\') &&
    !path.split('/').some((segment) => !segment || segment === '.' || segment === '..') &&
    !path.includes('\0')
  );
}

async function ownedProject(db: D1Database, projectId: string, ownerId: string): Promise<boolean> {
  const row = await db
    .prepare('SELECT id FROM projects WHERE id = ? AND owner_id = ? LIMIT 1')
    .bind(projectId, ownerId)
    .first<{ id: string }>();

  return Boolean(row);
}

export async function loader({ request, context, params }: LoaderFunctionArgs) {
  const db = getAuthDb(context);

  if (!db) {
    return authJson({ error: 'NOVARIS ID database is not configured.' }, 503);
  }

  const user = await getSessionUser(db, request);

  if (!user) {
    return authJson({ error: 'Sign in to access project files.' }, 401);
  }

  const projectId = params.projectId;

  if (!projectId || !(await ownedProject(db, projectId, user.id))) {
    return authJson({ error: 'Project not found.' }, 404);
  }

  const result = await db
    .prepare(
      'SELECT file_path AS path, content, content_type AS contentType, updated_at AS updatedAt FROM project_files WHERE project_id = ? ORDER BY file_path',
    )
    .bind(projectId)
    .all();

  return authJson({ files: result.results });
}

export async function action({ request, context, params }: ActionFunctionArgs) {
  if (request.method !== 'PUT') {
    return authJson({ error: 'Method not allowed.' }, 405, { Allow: 'PUT' });
  }

  const db = getAuthDb(context);

  if (!db) {
    return authJson({ error: 'NOVARIS ID database is not configured.' }, 503);
  }

  const user = await getSessionUser(db, request);

  if (!user) {
    return authJson({ error: 'Sign in to save project files.' }, 401);
  }

  const projectId = params.projectId;

  if (!projectId || !(await ownedProject(db, projectId, user.id))) {
    return authJson({ error: 'Project not found.' }, 404);
  }

  const body = await readJson(request);
  const files = body?.files;

  if (!files || typeof files !== 'object' || Array.isArray(files)) {
    return authJson({ error: 'Provide a files object.' }, 400);
  }

  const entries = Object.entries(files as Record<string, unknown>);

  if (entries.length > MAX_FILES) {
    return authJson({ error: `A project can contain at most ${MAX_FILES} files per save.` }, 413);
  }

  let totalBytes = 0;

  const statements: D1PreparedStatement[] = [];
  const normalized: Array<{ path: string; content: string }> = [];

  for (const [path, value] of entries) {
    if (!validPath(path) || typeof value !== 'string') {
      return authJson({ error: `Invalid project file: ${path.slice(0, 120)}` }, 400);
    }

    const bytes = new TextEncoder().encode(value).byteLength;

    if (bytes > MAX_FILE_BYTES) {
      return authJson({ error: `File exceeds the 256 KiB save limit: ${path}` }, 413);
    }

    totalBytes += bytes;

    if (totalBytes > MAX_TOTAL_BYTES) {
      return authJson({ error: 'Project save exceeds the 2 MiB request limit.' }, 413);
    }

    normalized.push({ path, content: value });
  }

  statements.push(db.prepare('DELETE FROM project_files WHERE project_id = ?').bind(projectId));

  for (const file of normalized) {
    statements.push(
      db
        .prepare(
          'INSERT INTO project_files (project_id, file_path, content, content_type, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)',
        )
        .bind(projectId, file.path, file.content, file.path.endsWith('.json') ? 'application/json' : 'text/plain'),
    );
  }

  statements.push(
    db
      .prepare('UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = ? AND owner_id = ?')
      .bind(projectId, user.id),
  );

  await db.batch(statements);

  return authJson({
    success: true,
    projectId,
    savedFiles: normalized.length,
    totalBytes,
    savedAt: new Date().toISOString(),
  });
}
