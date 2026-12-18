import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  getOAuthAuthorizeUrl,
  getOAuthCredentials,
  isOAuthProvider,
} from '@/lib/auth';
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

  // Ensure the state cookie is set on the exact canonical origin that receives the callback.
  if (request.nextUrl.origin !== origin) {
    return NextResponse.redirect(`${origin}/api/auth/oauth/${provider}`);
  }

  const creds = getOAuthCredentials(provider);
  if (!creds) {
    return NextResponse.redirect(
      `${origin}/login?error=oauth_unconfigured&provider=${provider}`
    );
  }

  const state = crypto.randomBytes(16).toString('hex');
  const redirectUri = `${origin}/api/auth/oauth/${provider}/callback`;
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
