import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createPen, listPensByUserId } from '@/lib/db';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  getClientIp,
  getServerSession,
  isBodyWithinLimit,
  verifySameOrigin,
} from '@/lib/session-server';
import { validatePenPayload } from '@/lib/validation';

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: 'Authentication required.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  const pens = await listPensByUserId(session.sub);
  return NextResponse.json({ pens }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 });
  }
  if (!isBodyWithinLimit(request, 2_500_000)) {
    return NextResponse.json({ error: 'Request payload too large.' }, { status: 413 });
  }

  const ip = getClientIp(request);
  const rate = checkRateLimit(`create:${ip}`, 30, 60 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: 'Save limit reached (30 pens/hour). Wait a moment and try again.',
        resetAfterMs: rate.resetAfterMs,
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.ceil(rate.resetAfterMs / 1000)),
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

  const parsed = validatePenPayload((body ?? {}) as Record<string, unknown>);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error, code: parsed.code }, { status: 400 });
  }

  const session = await getServerSession();
  const pen = await createPen({
    ...parsed.data,
    userId: session?.sub ?? null,
  });

  return NextResponse.json(
    {
      id: pen.id,
      slug: pen.id,
      title: pen.title,
      ownerKey: pen.ownerKey,
      visibility: pen.visibility,
      updatedAt: pen.updatedAt,
    },
    { status: 201, headers: { 'Cache-Control': 'no-store' } }
  );
}
