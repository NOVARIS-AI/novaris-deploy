import type { LoaderFunctionArgs } from 'react-router';
import { getAuthDb } from '~/lib/server/novaris-auth.server';

type Provider = 'google' | 'github';
type OAuthEnv = {
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
};

function redirect(url: string, cookie?: string) {
  const headers = new Headers({ Location: url, 'Cache-Control': 'no-store' });

  if (cookie) {
    headers.append('Set-Cookie', cookie);
  }

  return new Response(null, { status: 302, headers });
}

function randomState() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);

  let binary = '';

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export async function loader({ request, params, context }: LoaderFunctionArgs) {
  if (!getAuthDb(context)) {
    return new Response('NOVARIS ID database is not configured.', { status: 503 });
  }

  const provider = params.provider as Provider;

  if (provider !== 'google' && provider !== 'github') {
    return new Response('Unsupported identity provider.', { status: 404 });
  }

  const env = (context as { cloudflare?: { env?: OAuthEnv } }).cloudflare?.env ?? {};
  const clientId = provider === 'google' ? env.GOOGLE_CLIENT_ID : env.GITHUB_CLIENT_ID;
  const clientSecret = provider === 'google' ? env.GOOGLE_CLIENT_SECRET : env.GITHUB_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return redirect(new URL('/account?oauth_error=provider_not_configured', request.url).toString());
  }

  const state = randomState();
  const callback = new URL(`/api/auth/oauth/${provider}/callback`, request.url).toString();

  const authorize = new URL(
    provider === 'google' ? 'https://accounts.google.com/o/oauth2/v2/auth' : 'https://github.com/login/oauth/authorize',
  );
  authorize.searchParams.set('client_id', clientId);
  authorize.searchParams.set('redirect_uri', callback);
  authorize.searchParams.set('response_type', 'code');
  authorize.searchParams.set('scope', provider === 'google' ? 'openid email profile' : 'read:user user:email');
  authorize.searchParams.set('state', state);

  if (provider === 'google') {
    authorize.searchParams.set('prompt', 'select_account');
  }

  return redirect(
    authorize.toString(),
    `__Host-novaris_oauth_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
  );
}
