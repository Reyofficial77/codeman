import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  buildSessionCookieHeader,
  createSessionToken,
  exchangeOAuthCodeForProfile,
  getOAuthCredentials,
  isOAuthProvider,
  safeEqual,
} from '@/lib/auth';
import { upsertOAuthUser } from '@/lib/db';
import { getTrustedAppOrigin } from '@/lib/session-server';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const origin = getTrustedAppOrigin(request);

  if (!isOAuthProvider(provider)) {
    return NextResponse.redirect(`${origin}/login?error=unsupported_provider`);
  }

  const oauthError = request.nextUrl.searchParams.get('error');
  if (oauthError) {
    console.error('[oauth-callback]', provider, 'provider_error', oauthError);
    return NextResponse.redirect(`${origin}/login?error=oauth_failed&provider=${provider}`);
  }

  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const expectedState = request.cookies.get('codeman_oauth_state')?.value;

  if (!code || !state || !expectedState || !safeEqual(state, expectedState)) {
    const reason = !code
      ? 'missing_code'
      : !expectedState
        ? 'missing_state_cookie'
        : 'state_mismatch';
    console.error('[oauth-callback]', provider, 'state_check', reason);
    return NextResponse.redirect(`${origin}/login?error=oauth_state&provider=${provider}`);
  }

  const creds = getOAuthCredentials(provider);
  if (!creds) {
    return NextResponse.redirect(
      `${origin}/login?error=oauth_unconfigured&provider=${provider}`
    );
  }

  let profile;
  try {
    const redirectUri = `${origin}/api/auth/oauth/${provider}/callback`;
    profile = await exchangeOAuthCodeForProfile(provider, code, redirectUri, creds);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'exchange_failed';
    console.error('[oauth-callback]', provider, 'exchange', msg);
    const errorCode = msg.toLowerCase().includes('verified email')
      ? 'oauth_email_unverified'
      : 'oauth_token_failed';
    return NextResponse.redirect(`${origin}/login?error=${errorCode}&provider=${provider}`);
  }

  let user;
  try {
    user = await upsertOAuthUser(profile);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'db_failed';
    console.error('[oauth-callback]', provider, 'db', msg);
    const errorCode = msg.includes('DATABASE_URL_MISSING')
      ? 'oauth_db_unconfigured'
      : 'oauth_db_error';
    return NextResponse.redirect(`${origin}/login?error=${errorCode}&provider=${provider}`);
  }

  let token: string;
  try {
    token = createSessionToken(user);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'session_failed';
    console.error('[oauth-callback]', provider, 'session', msg);
    return NextResponse.redirect(`${origin}/login?error=oauth_secret_missing&provider=${provider}`);
  }

  const response = NextResponse.redirect(`${origin}/dashboard`);
  response.cookies.set(buildSessionCookieHeader(token));
  response.cookies.set({
    name: 'codeman_oauth_state',
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    secure: process.env.NODE_ENV === 'production',
  });
  return response;
}
