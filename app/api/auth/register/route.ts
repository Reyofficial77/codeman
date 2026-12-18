import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  buildSessionCookieHeader,
  createSessionToken,
  hashPassword,
  toPublicUser,
} from '@/lib/auth';
import { createUser, findUserByEmail } from '@/lib/db';
import { validateEmail, validatePassword } from '@/lib/validation';

export async function POST(request: NextRequest) {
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
      { error: 'Password must be at least 8 characters.', field: 'password' },
      { status: 400 }
    );
  }

  const existing = await findUserByEmail(email);
  if (existing) {
    return NextResponse.json(
      { error: 'An account with this email already exists. Sign in instead.' },
      { status: 409 }
    );
  }

  const user = await createUser({
    email,
    passwordHash: hashPassword(password),
    name,
  });

  const token = createSessionToken(user);
  const response = NextResponse.json({ user: toPublicUser(user) }, { status: 201 });
  response.cookies.set(buildSessionCookieHeader(token));
  return response;
}
