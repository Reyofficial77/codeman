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

  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const expectedState = request.cookies.get('codeman_oauth_state')?.value;

  if (!code || !state || !expectedState || !safeEqual(state, expectedState)) {
    return NextResponse.redirect(`${origin}/login?error=oauth_failed&provider=${provider}`);
  }

  const creds = getOAuthCredentials(provider);
  if (!creds) {
    return NextResponse.redirect(
      `${origin}/login?error=oauth_unconfigured&provider=${provider}`
    );
  }

  try {
    const redirectUri = `${origin}/api/auth/oauth/${provider}/callback`;
    const profile = await exchangeOAuthCodeForProfile(provider, code, redirectUri, creds);
    const user = await upsertOAuthUser(profile);
    const token = createSessionToken(user);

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
  } catch {
    return NextResponse.redirect(`${origin}/login?error=oauth_failed&provider=${provider}`);
  }
}
