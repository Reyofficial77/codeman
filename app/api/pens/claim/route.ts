import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { claimPensForUser } from '@/lib/db';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  getClientIp,
  getServerSession,
  isBodyWithinLimit,
  isValidPenId,
  verifySameOrigin,
} from '@/lib/session-server';

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 });
  }
  if (!isBodyWithinLimit(request, 32_768)) {
    return NextResponse.json({ error: 'Request payload too large.' }, { status: 413 });
  }

  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const ip = getClientIp(request);
  const rate = checkRateLimit(`claim:${ip}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many claim attempts. Please wait and try again.' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil(rate.resetAfterMs / 1000)) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const rawClaims = (body as { claims?: unknown })?.claims;
  if (!Array.isArray(rawClaims)) {
    return NextResponse.json({ error: 'claims must be an array.' }, { status: 400 });
  }

  const claims = rawClaims
    .filter(
      (item): item is { id: string; ownerKey: string } =>
        Boolean(item) &&
        typeof (item as { id?: unknown }).id === 'string' &&
        isValidPenId((item as { id: string }).id) &&
        typeof (item as { ownerKey?: unknown }).ownerKey === 'string' &&
        (item as { ownerKey: string }).ownerKey.length <= 64
    )
    .slice(0, 100);

  const claimedIds = await claimPensForUser(session.sub, claims);
  return NextResponse.json(
    { claimedIds, count: claimedIds.length },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
