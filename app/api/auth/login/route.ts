import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  buildSessionCookieHeader,
  createSessionToken,
  toPublicUser,
  verifyPassword,
} from '@/lib/auth';
import { findUserByEmail } from '@/lib/db';
import { validateEmail } from '@/lib/validation';

export async function POST(request: NextRequest) {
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
  if (!password) {
    return NextResponse.json(
      { error: 'Password must be at least 8 characters.', field: 'password' },
      { status: 400 }
    );
  }

  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const token = createSessionToken(user);
  const response = NextResponse.json({ user: toPublicUser(user) });
  response.cookies.set(buildSessionCookieHeader(token));
  return response;
}
