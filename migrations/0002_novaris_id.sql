-- NOVARIS ID: first-party email/password authentication for Novaris Deploy.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS novaris_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_iterations INTEGER NOT NULL DEFAULT 120000,
  display_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'user',
  email_verified INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_novaris_users_email ON novaris_users(email);

CREATE TABLE IF NOT EXISTS novaris_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES novaris_users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_novaris_sessions_user ON novaris_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_novaris_sessions_expiry ON novaris_sessions(expires_at);

CREATE TABLE IF NOT EXISTS novaris_auth_attempts (
  attempt_key TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  window_started_at TEXT NOT NULL,
  blocked_until TEXT
);
