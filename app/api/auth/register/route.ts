import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  buildSessionCookieHeader,
  createSessionToken,
  hashPassword,
  toPublicUser,
} from '@/lib/auth';
import { createUser, findUserByEmail } from '@/lib/db';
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

  const ip = getClientIp(request);
  const rate = checkRateLimit(`register:${ip}`, 5, 60 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many registration attempts. Please try again later.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.ceil(rate.resetAfterMs / 1000)),
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const data = (body ?? {}) as { email?: unknown; password?: unknown; name?: unknown };
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  const password = typeof data.password === 'string' ? data.password : '';
  const name = typeof data.name === 'string' ? data.name.trim().slice(0, 60) : null;

  if (!validateEmail(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.', field: 'email' }, { status: 400 });
  }
  if (!validatePassword(password)) {
    return NextResponse.json(
      { error: 'Password must be between 8 and 128 characters.', field: 'password' },
      { status: 400 }
    );
  }

  const existing = await findUserByEmail(email);
  if (existing) {
    return NextResponse.json(
      { error: 'An account with this email already exists. Sign in instead.' },
      { status: 409, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const user = await createUser({
      email,
      passwordHash: hashPassword(password),
      name,
    });

    const token = createSessionToken(user);
    const response = NextResponse.json(
      { user: toPublicUser(user) },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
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
