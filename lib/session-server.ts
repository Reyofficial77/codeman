import { cookies } from 'next/headers';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken, type SessionPayload } from './auth';

const PEN_ID_PATTERN = /^[A-Za-z0-9_-]{6,32}$/;

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getClientIp(request: NextRequest): string {
  const vercelForwarded = request.headers.get('x-vercel-forwarded-for');
  if (vercelForwarded) {
    return vercelForwarded.split(',')[0].trim();
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return '127.0.0.1';
}

export function getTrustedAppOrigin(request: NextRequest): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      // Fallback to request origin if APP_URL is malformed.
    }
  }
  return request.nextUrl.origin;
}

export function verifySameOrigin(request: NextRequest): boolean {
  const originHeader = request.headers.get('origin');
  if (!originHeader) {
    // Non-browser API clients (curl, server-to-server) omit Origin.
    return true;
  }
  try {
    const reqUrl = new URL(originHeader);
    const reqOrigin = reqUrl.origin;
    if (reqOrigin === request.nextUrl.origin) return true;

    const configured = process.env.APP_URL?.trim();
    if (configured && reqOrigin === new URL(configured).origin) return true;

    const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0].trim();
    const forwardedProto =
      request.headers.get('x-forwarded-proto')?.split(',')[0].trim() || 'https';
    if (forwardedHost && reqOrigin === `${forwardedProto}://${forwardedHost}`) return true;

    const host = request.headers.get('host')?.trim();
    if (host && reqUrl.host === host) return true;

    return false;
  } catch {
    return false;
  }
}

export function isValidPenId(id: string): boolean {
  return PEN_ID_PATTERN.test(id);
}

export function isBodyWithinLimit(request: NextRequest, maxBytes: number): boolean {
  const rawLen = request.headers.get('content-length');
  if (!rawLen) return true;
  const parsed = Number(rawLen);
  if (!Number.isFinite(parsed) || parsed < 0) return false;
  return parsed <= maxBytes;
}
