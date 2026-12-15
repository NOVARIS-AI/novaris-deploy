-- Persist generated project source files in the owner's NOVARIS ID workspace.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS project_files (
  project_id TEXT NOT NULL,
  file_path TEXT NOT NULL,
  content TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'text/plain',
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (project_id, file_path),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_project_files_updated ON project_files(project_id, updated_at);
