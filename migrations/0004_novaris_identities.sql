-- NOVARIS ID social login identities (Google, GitHub, and future OIDC providers).
CREATE TABLE IF NOT EXISTS novaris_identities (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_user_id TEXT NOT NULL,
  provider_email TEXT,
  provider_email_verified INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(provider, provider_user_id),
  FOREIGN KEY(user_id) REFERENCES novaris_users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_novaris_identities_user ON novaris_identities(user_id);
CREATE INDEX IF NOT EXISTS idx_novaris_identities_provider_email ON novaris_identities(provider, provider_email);
