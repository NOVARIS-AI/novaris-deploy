const SESSION_COOKIE = '__Host-novaris_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const PASSWORD_ITERATIONS = 120_000;

export interface NovarisAuthEnv {
  NOVARIS_DB?: D1Database;
}

export interface NovarisUser {
  id: string;
  email: string;
  displayName: string;
  role: string;
  emailVerified: number;
  createdAt: string;
}

function json(data: unknown, status = 200, headers?: HeadersInit) {
  const responseHeaders = new Headers(headers);
  responseHeaders.set('Content-Type', 'application/json; charset=utf-8');
  responseHeaders.set('Cache-Control', 'no-store');
  responseHeaders.set('X-Content-Type-Options', 'nosniff');

  return Response.json(data, { status, headers: responseHeaders });
}

export function authJson(data: unknown, status = 200, headers?: HeadersInit) {
  return json(data, status, headers);
}

export function getAuthDb(context: unknown): D1Database | null {
  return (context as { cloudflare?: { env?: NovarisAuthEnv } })?.cloudflare?.env?.NOVARIS_DB ?? null;
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const value = await request.json();
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function base64Url(bytes: Uint8Array): string {
  let binary = '';

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function randomToken(bytes = 32): string {
  const data = new Uint8Array(bytes);
  crypto.getRandomValues(data);

  return base64Url(data);
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return base64Url(new Uint8Array(digest));
}

async function derivePassword(password: string, salt: string, iterations: number): Promise<string> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: Uint8Array.from(
        atob(salt.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((salt.length + 3) % 4)),
        (c) => c.charCodeAt(0),
      ),
      iterations,
    },
    material,
    256,
  );

  return base64Url(new Uint8Array(bits));
}

function cookieValue(request: Request): string | null {
  const cookie = request.headers.get('Cookie') ?? '';
  const match = cookie.match(new RegExp('(?:^|;\\s*)' + SESSION_COOKIE + '=([^;]+)'));

  return match ? decodeURIComponent(match[1]) : null;
}

function sessionCookie(token: string, maxAge: number): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export function clearSessionCookie(): string {
  return sessionCookie('', 0);
}

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const email = value.trim().toLowerCase();

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return null;
  }

  return email;
}

export async function hashPassword(password: string): Promise<{ hash: string; salt: string; iterations: number }> {
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);

  const salt = base64Url(saltBytes);

  return { hash: await derivePassword(password, salt, PASSWORD_ITERATIONS), salt, iterations: PASSWORD_ITERATIONS };
}

export async function verifyPassword(
  password: string,
  salt: string,
  hash: string,
  iterations: number,
): Promise<boolean> {
  const actual = await derivePassword(password, salt, iterations);
  const a = new TextEncoder().encode(actual);
  const b = new TextEncoder().encode(hash);

  if (a.length !== b.length) {
    return false;
  }

  let mismatch = 0;

  for (let i = 0; i < a.length; i++) {
    mismatch |= a[i] ^ b[i];
  }

  return mismatch === 0;
}

export async function createSession(db: D1Database, userId: string): Promise<{ token: string; cookie: string }> {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
  await db
    .prepare('INSERT INTO novaris_sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)')
    .bind(crypto.randomUUID(), userId, await sha256(token), expiresAt)
    .run();

  return { token, cookie: sessionCookie(token, SESSION_TTL_SECONDS) };
}

export async function getSessionUser(db: D1Database, request: Request): Promise<NovarisUser | null> {
  const token = cookieValue(request);

  if (!token) {
    return null;
  }

  const row = await db
    .prepare(
      `
    SELECT u.id, u.email, u.display_name AS displayName, u.role,
      u.email_verified AS emailVerified, u.created_at AS createdAt, s.id AS sessionId
    FROM novaris_sessions s JOIN novaris_users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ? LIMIT 1
  `,
    )
    .bind(await sha256(token), new Date().toISOString())
    .first<NovarisUser & { sessionId: string }>();

  if (!row) {
    return null;
  }

  await db
    .prepare('UPDATE novaris_sessions SET last_seen_at = CURRENT_TIMESTAMP WHERE id = ?')
    .bind(row.sessionId)
    .run();

  const { sessionId: _sessionId, ...user } = row;

  return user;
}

export async function revokeSession(db: D1Database, request: Request): Promise<void> {
  const token = cookieValue(request);

  if (token) {
    await db
      .prepare('DELETE FROM novaris_sessions WHERE token_hash = ?')
      .bind(await sha256(token))
      .run();
  }
}

export function clientAddress(request: Request): string {
  return request.headers.get('CF-Connecting-IP') ?? 'unknown';
}

export async function rateLimitKey(email: string, address: string): Promise<string> {
  return sha256(`${email}| ${address}`);
}

export async function checkAuthRateLimit(db: D1Database, key: string): Promise<boolean> {
  const now = Date.now();

  const row = await db
    .prepare(
      'SELECT attempts, window_started_at AS windowStartedAt, blocked_until AS blockedUntil FROM novaris_auth_attempts WHERE attempt_key = ?',
    )
    .bind(key)
    .first<{ attempts: number; windowStartedAt: string; blockedUntil: string | null }>();

  if (row?.blockedUntil && new Date(row.blockedUntil).getTime() > now) {
    return false;
  }

  if (!row || now - new Date(row.windowStartedAt).getTime() > 15 * 60 * 1000) {
    await db
      .prepare(
        'INSERT INTO novaris_auth_attempts (attempt_key, attempts, window_started_at, blocked_until) VALUES (?, 0, ?, NULL) ON CONFLICT(attempt_key) DO UPDATE SET attempts = 0, window_started_at = excluded.window_started_at, blocked_until = NULL',
      )
      .bind(key, new Date(now).toISOString())
      .run();
  }

  return true;
}

export async function recordAuthFailure(db: D1Database, key: string): Promise<void> {
  const row = await db
    .prepare('SELECT attempts FROM novaris_auth_attempts WHERE attempt_key = ?')
    .bind(key)
    .first<{ attempts: number }>();

  const attempts = (row?.attempts ?? 0) + 1;
  const blockedUntil = attempts >= 8 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
  await db
    .prepare(
      'INSERT INTO novaris_auth_attempts (attempt_key, attempts, window_started_at, blocked_until) VALUES (?, ?, ?, ?) ON CONFLICT(attempt_key) DO UPDATE SET attempts = excluded.attempts, blocked_until = excluded.blocked_until',
    )
    .bind(key, attempts, new Date().toISOString(), blockedUntil)
    .run();
}

export async function clearAuthFailures(db: D1Database, key: string): Promise<void> {
  await db.prepare('DELETE FROM novaris_auth_attempts WHERE attempt_key = ?').bind(key).run();
}

export function authUnavailable() {
  return json({ error: 'NOVARIS ID is not configured yet. Apply the latest D1 migration first.' }, 503);
}

export function methodNotAllowed() {
  return json({ error: 'Method not allowed' }, 405, { Allow: 'POST' });
}
