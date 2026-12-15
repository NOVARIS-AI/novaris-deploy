export interface NovarisProject {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  framework: string | null;
  repositoryUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NovarisDeployment {
  id: string;
  projectId: string;
  ownerId: string;
  provider: string;
  providerDeploymentId: string | null;
  status: string;
  deploymentUrl: string | null;
  commitSha: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export type NovarisDatabaseEnv = { NOVARIS_DB?: D1Database };

export function getNovarisDatabase(env: NovarisDatabaseEnv): D1Database | null {
  return env.NOVARIS_DB ?? null;
}

export async function listProjects(db: D1Database, ownerId: string): Promise<NovarisProject[]> {
  const result = await db
    .prepare(
      'SELECT id, owner_id AS ownerId, name, description, framework, repository_url AS repositoryUrl, created_at AS createdAt, updated_at AS updatedAt FROM projects WHERE owner_id = ? ORDER BY updated_at DESC',
    )
    .bind(ownerId)
    .all<NovarisProject>();
  return result.results;
}

export async function createProject(
  db: D1Database,
  project: {
    id: string;
    ownerId: string;
    name: string;
    description?: string;
    framework?: string;
    repositoryUrl?: string;
  },
): Promise<void> {
  await db
    .prepare(
      'INSERT INTO projects (id, owner_id, name, description, framework, repository_url) VALUES (?, ?, ?, ?, ?, ?)',
    )
    .bind(
      project.id,
      project.ownerId,
      project.name,
      project.description ?? '',
      project.framework ?? null,
      project.repositoryUrl ?? null,
    )
    .run();
}

export async function listDeployments(db: D1Database, ownerId: string, limit = 50): Promise<NovarisDeployment[]> {
  const safeLimit = Math.min(Math.max(Math.floor(limit), 1), 100);

  const result = await db
    .prepare(
      `SELECT id, project_id AS projectId, owner_id AS ownerId, provider, provider_deployment_id AS providerDeploymentId, status, deployment_url AS deploymentUrl, commit_sha AS commitSha, error_message AS errorMessage, created_at AS createdAt, updated_at AS updatedAt FROM deployments WHERE owner_id = ? ORDER BY created_at DESC LIMIT ${safeLimit}`,
    )
    .bind(ownerId)
    .all<NovarisDeployment>();

  return result.results;
}

export async function saveDeployment(
  db: D1Database,
  deployment: {
    id: string;
    projectId: string;
    ownerId: string;
    provider: string;
    providerDeploymentId?: string;
    status: string;
    deploymentUrl?: string;
    commitSha?: string;
    errorMessage?: string;
  },
): Promise<void> {
  await db
    .prepare(
      'INSERT INTO deployments (id, project_id, owner_id, provider, provider_deployment_id, status, deployment_url, commit_sha, error_message) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET provider_deployment_id = excluded.provider_deployment_id, status = excluded.status, deployment_url = excluded.deployment_url, commit_sha = excluded.commit_sha, error_message = excluded.error_message, updated_at = CURRENT_TIMESTAMP',
    )
    .bind(
      deployment.id,
      deployment.projectId,
      deployment.ownerId,
      deployment.provider,
      deployment.providerDeploymentId ?? null,
      deployment.status,
      deployment.deploymentUrl ?? null,
      deployment.commitSha ?? null,
      deployment.errorMessage ?? null,
    )
    .run();
}

export async function addDeploymentEvent(
  db: D1Database,
  event: {
    deploymentId: string;
    eventType: string;
    message: string;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  await db
    .prepare('INSERT INTO deployment_events (deployment_id, event_type, message, metadata_json) VALUES (?, ?, ?, ?)')
    .bind(event.deploymentId, event.eventType, event.message, JSON.stringify(event.metadata ?? {}))
    .run();
}
