import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  buildSessionCookieHeader,
  createSessionToken,
  toPublicUser,
  verifyPasswordConstantTime,
} from '@/lib/auth';
import { findUserByEmail } from '@/lib/db';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  getClientIp,
  isBodyWithinLimit,
  verifySameOrigin,
} from '@/lib/session-server';
import { validateEmail, validatePassword } from '@/lib/validation';

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 });
  }
  if (!isBodyWithinLimit(request, 16_384)) {
    return NextResponse.json({ error: 'Request payload too large.' }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const data = (body ?? {}) as { email?: unknown; password?: unknown };
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  const password = typeof data.password === 'string' ? data.password : '';

  if (!validateEmail(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.', field: 'email' }, { status: 400 });
  }
  if (!password || password.length > 128) {
    return NextResponse.json(
      { error: 'Password must be between 8 and 128 characters.', field: 'password' },
      { status: 400 }
    );
  }

  const ip = getClientIp(request);
  const ipRate = checkRateLimit(`login-ip:${ip}`, 20, 15 * 60 * 1000);
  const accountRate = checkRateLimit(`login-acct:${ip}:${email}`, 10, 15 * 60 * 1000);
  if (!ipRate.allowed || !accountRate.allowed) {
    const waitMs = Math.max(ipRate.resetAfterMs, accountRate.resetAfterMs);
    return NextResponse.json(
      { error: 'Too many sign-in attempts. Please wait and try again.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.ceil(waitMs / 1000)),
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  const user = await findUserByEmail(email);
  const passwordMatches = verifyPasswordConstantTime(password, user?.passwordHash ?? null);
  if (!user || !passwordMatches || !validatePassword(password)) {
    return NextResponse.json(
      { error: 'Invalid email or password.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const token = createSessionToken(user);
    const response = NextResponse.json(
      { user: toPublicUser(user) },
      { headers: { 'Cache-Control': 'no-store' } }
    );
    response.cookies.set(buildSessionCookieHeader(token));
    return response;
  } catch {
    return NextResponse.json(
      { error: 'Authentication service is not properly configured.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
