import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { claimPensForUser } from '@/lib/db';
import { getServerSession } from '@/lib/session-server';

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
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
        typeof (item as { ownerKey?: unknown }).ownerKey === 'string'
    )
    .slice(0, 100);

  const claimedIds = await claimPensForUser(session.sub, claims);
  return NextResponse.json({ claimedIds, count: claimedIds.length });
}
