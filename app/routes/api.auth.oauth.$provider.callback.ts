import type { LoaderFunctionArgs } from 'react-router';
import { createSession, getAuthDb, hashPassword } from '~/lib/server/novaris-auth.server';

type Provider = 'google' | 'github';
type OAuthEnv = {
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
};
type Profile = { id: string; email: string; name: string; verified: boolean };

function redirect(url: string, cookies?: string | string[]) {
  const headers = new Headers({ Location: url, 'Cache-Control': 'no-store' });

  for (const cookie of Array.isArray(cookies) ? cookies : cookies ? [cookies] : []) {
    headers.append('Set-Cookie', cookie);
  }

  return new Response(null, { status: 302, headers });
}

function readCookie(request: Request, name: string) {
  const value = request.headers.get('Cookie') ?? '';
  const match = value.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));

  return match ? decodeURIComponent(match[1]) : null;
}

function clearState() {
  return '__Host-novaris_oauth_state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
}

async function getGoogleProfile(accessToken: string): Promise<Profile> {
  const response = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    throw new Error('Google profile lookup failed');
  }

  const data = (await response.json()) as { sub?: string; email?: string; email_verified?: boolean; name?: string };

  if (!data.sub || !data.email) {
    throw new Error('Google did not return a usable email address');
  }

  return {
    id: data.sub,
    email: data.email.toLowerCase(),
    name: data.name ?? '',
    verified: data.email_verified === true,
  };
}

async function getGithubProfile(accessToken: string): Promise<Profile> {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  const [userResponse, emailsResponse] = await Promise.all([
    fetch('https://api.github.com/user', { headers }),
    fetch('https://api.github.com/user/emails', { headers }),
  ]);

  if (!userResponse.ok || !emailsResponse.ok) {
    throw new Error('GitHub profile lookup failed');
  }

  const user = (await userResponse.json()) as { id?: number; name?: string; login?: string };
  const emails = (await emailsResponse.json()) as Array<{ email: string; primary: boolean; verified: boolean }>;
  const email = emails.find((item) => item.primary && item.verified) ?? emails.find((item) => item.verified);

  if (!user.id || !email) {
    throw new Error('GitHub must provide a verified email address to use NOVARIS ID');
  }

  return { id: String(user.id), email: email.email.toLowerCase(), name: user.name ?? user.login ?? '', verified: true };
}

export async function loader({ request, params, context }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const provider = params.provider as Provider;
  const state = url.searchParams.get('state');
  const savedState = readCookie(request, '__Host-novaris_oauth_state');
  const clearCookie = clearState();

  const fail = (reason: string) =>
    redirect(new URL(`/account?oauth_error=${encodeURIComponent(reason)}`, request.url).toString(), clearCookie);

  if (provider !== 'google' && provider !== 'github') {
    return new Response('Unsupported identity provider.', { status: 404 });
  }

  if (!state || !savedState || state !== savedState) {
    return fail('state_mismatch');
  }

  const code = url.searchParams.get('code');

  if (!code) {
    return fail('authorization_denied');
  }

  const db = getAuthDb(context);

  if (!db) {
    return fail('database_unavailable');
  }

  const env = (context as { cloudflare?: { env?: OAuthEnv } }).cloudflare?.env ?? {};
  const clientId = provider === 'google' ? env.GOOGLE_CLIENT_ID : env.GITHUB_CLIENT_ID;
  const clientSecret = provider === 'google' ? env.GOOGLE_CLIENT_SECRET : env.GITHUB_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return fail('provider_not_configured');
  }

  try {
    const callback = new URL(`/api/auth/oauth/${provider}/callback`, request.url).toString();

    const tokenUrl =
      provider === 'google' ? 'https://oauth2.googleapis.com/token' : 'https://github.com/login/oauth/access_token';

    const tokenResponse = await fetch(tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: callback,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = (await tokenResponse.json()) as { access_token?: string; error?: string };

    if (!tokenResponse.ok || !tokenData.access_token) {
      return fail('token_exchange_failed');
    }

    const profile =
      provider === 'google'
        ? await getGoogleProfile(tokenData.access_token)
        : await getGithubProfile(tokenData.access_token);

    if (!profile.verified) {
      return fail('verified_email_required');
    }

    const identity = await db
      .prepare('SELECT user_id AS userId FROM novaris_identities WHERE provider = ? AND provider_user_id = ?')
      .bind(provider, profile.id)
      .first<{ userId: string }>();

    let userId = identity?.userId;

    if (!userId) {
      const existing = await db
        .prepare('SELECT id FROM novaris_users WHERE email = ?')
        .bind(profile.email)
        .first<{ id: string }>();
      userId = existing?.id;

      if (!userId) {
        const placeholder = await hashPassword(`${crypto.randomUUID()}-${crypto.randomUUID()}`);
        userId = crypto.randomUUID();
        await db
          .prepare(
            `INSERT INTO novaris_users (id, email, password_hash, password_salt, password_iterations, display_name, email_verified)
          VALUES (?, ?, ?, ?, ?, ?, 1)`,
          )
          .bind(userId, profile.email, placeholder.hash, placeholder.salt, placeholder.iterations, profile.name)
          .run();
      } else {
        await db
          .prepare('UPDATE novaris_users SET email_verified = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
          .bind(userId)
          .run();
      }

      await db
        .prepare(
          `INSERT INTO novaris_identities (id, user_id, provider, provider_user_id, provider_email, provider_email_verified)
        VALUES (?, ?, ?, ?, ?, 1)`,
        )
        .bind(crypto.randomUUID(), userId, provider, profile.id, profile.email)
        .run();
    }

    const session = await createSession(db, userId);
    await db.prepare('UPDATE novaris_users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?').bind(userId).run();

    return redirect(new URL('/', request.url).toString(), [clearCookie, session.cookie]);
  } catch {
    return fail('oauth_failed');
  }
}
