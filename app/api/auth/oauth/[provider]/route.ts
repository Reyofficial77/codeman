import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  getOAuthAuthorizeUrl,
  getOAuthCredentials,
  isOAuthProvider,
} from '@/lib/auth';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  if (!isOAuthProvider(provider)) {
    return NextResponse.redirect(new URL('/login?error=unsupported_provider', request.url));
  }

  const creds = getOAuthCredentials(provider);
  if (!creds) {
    return NextResponse.redirect(
      new URL(`/login?error=oauth_unconfigured&provider=${provider}`, request.url)
    );
  }

  const state = crypto.randomBytes(16).toString('hex');
  const origin = process.env.APP_URL || request.nextUrl.origin;
  const redirectUri = `${origin.replace(/\/$/, '')}/api/auth/oauth/${provider}/callback`;
  const authorizeUrl = getOAuthAuthorizeUrl(provider, creds.clientId, redirectUri, state);

  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set({
    name: 'codeman_oauth_state',
    value: state,
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
    secure: process.env.NODE_ENV === 'production',
  });
  return response;
}
