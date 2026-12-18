import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  buildSessionCookieHeader,
  createSessionToken,
  exchangeOAuthCodeForProfile,
  getOAuthCredentials,
  isOAuthProvider,
} from '@/lib/auth';
import { upsertOAuthUser } from '@/lib/db';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  if (!isOAuthProvider(provider)) {
    return NextResponse.redirect(new URL('/login?error=unsupported_provider', request.url));
  }

  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const expectedState = request.cookies.get('codeman_oauth_state')?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(
      new URL(`/login?error=oauth_failed&provider=${provider}`, request.url)
    );
  }

  const creds = getOAuthCredentials(provider);
  if (!creds) {
    return NextResponse.redirect(
      new URL(`/login?error=oauth_unconfigured&provider=${provider}`, request.url)
    );
  }

  try {
    const origin = process.env.APP_URL || request.nextUrl.origin;
    const redirectUri = `${origin.replace(/\/$/, '')}/api/auth/oauth/${provider}/callback`;
    const profile = await exchangeOAuthCodeForProfile(provider, code, redirectUri, creds);
    const user = await upsertOAuthUser(profile);
    const token = createSessionToken(user);

    const response = NextResponse.redirect(new URL('/dashboard', request.url));
    response.cookies.set(buildSessionCookieHeader(token));
    response.cookies.delete('codeman_oauth_state');
    return response;
  } catch {
    return NextResponse.redirect(
      new URL(`/login?error=oauth_failed&provider=${provider}`, request.url)
    );
  }
}
