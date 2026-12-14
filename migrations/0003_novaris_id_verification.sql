-- NOVARIS ID verification and recovery tokens.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS novaris_auth_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  purpose TEXT NOT NULL CHECK (purpose IN ('verify_email', 'reset_password')),
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES novaris_users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_novaris_auth_tokens_user_purpose ON novaris_auth_tokens(user_id, purpose);
CREATE INDEX IF NOT EXISTS idx_novaris_auth_tokens_expiry ON novaris_auth_tokens(expires_at);
