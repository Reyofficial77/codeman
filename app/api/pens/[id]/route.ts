import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { safeEqual } from '@/lib/auth';
import { deletePen, getPenById, toPublicPen, updatePen } from '@/lib/db';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  getClientIp,
  getServerSession,
  isBodyWithinLimit,
  isValidPenId,
  verifySameOrigin,
} from '@/lib/session-server';
import { validatePenPayload } from '@/lib/validation';

function canModifyPen(
  pen: { ownerKey: string; userId: string | null },
  headerOwnerKey: string | null,
  sessionUserId: string | null
): boolean {
  if (headerOwnerKey && safeEqual(headerOwnerKey, pen.ownerKey)) return true;
  if (sessionUserId && pen.userId && safeEqual(sessionUserId, pen.userId)) return true;
  return false;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isValidPenId(id)) {
    return NextResponse.json({ error: 'Pen not found.' }, { status: 404 });
  }

  const pen = await getPenById(id);
  if (!pen) {
    return NextResponse.json({ error: 'Pen not found.' }, { status: 404 });
  }

  const session = await getServerSession();
  const ownerKey = request.headers.get('x-owner-key');
  const isOwner = canModifyPen(pen, ownerKey, session?.sub ?? null);

  if (pen.visibility === 'private' && !isOwner) {
    return NextResponse.json(
      { error: 'Private pen.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    { pen: toPublicPen(pen) },
    {
      headers: {
        'Cache-Control': pen.visibility === 'public' ? 'public, max-age=30' : 'private, no-store',
      },
    }
  );
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 });
  }
  if (!isBodyWithinLimit(request, 2_500_000)) {
    return NextResponse.json({ error: 'Request payload too large.' }, { status: 413 });
  }

  const { id } = await context.params;
  if (!isValidPenId(id)) {
    return NextResponse.json({ error: 'Pen not found.' }, { status: 404 });
  }

  const ip = getClientIp(request);
  const rate = checkRateLimit(`mutate:${ip}`, 120, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many update requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil(rate.resetAfterMs / 1000)) } }
    );
  }

  const pen = await getPenById(id);
  if (!pen) {
    return NextResponse.json({ error: 'Pen not found.' }, { status: 404 });
  }

  const session = await getServerSession();
  const ownerKey = request.headers.get('x-owner-key');
  if (!canModifyPen(pen, ownerKey, session?.sub ?? null)) {
    return NextResponse.json(
      { error: 'Forbidden: valid X-Owner-Key or pen owner session required.' },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const raw = (body ?? {}) as Record<string, unknown>;
  const parsed = validatePenPayload({
    title: raw.title ?? pen.title,
    kind: raw.kind ?? pen.kind,
    language: raw.language !== undefined ? raw.language : pen.language,
    html: raw.html ?? pen.html,
    css: raw.css ?? pen.css,
    js: raw.js ?? pen.js,
    code: raw.code ?? pen.code,
    files: raw.files !== undefined ? raw.files : pen.files,
    folders: raw.folders !== undefined ? raw.folders : pen.folders,
    visibility: raw.visibility ?? pen.visibility,
  });

  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error, code: parsed.code }, { status: 400 });
  }

  const updated = await updatePen(id, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: 'Pen not found.' }, { status: 404 });
  }

  return NextResponse.json(
    { pen: toPublicPen(updated) },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 });
  }

  const { id } = await context.params;
  if (!isValidPenId(id)) {
    return NextResponse.json({ error: 'Pen not found.' }, { status: 404 });
  }

  const ip = getClientIp(request);
  const rate = checkRateLimit(`mutate:${ip}`, 120, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil(rate.resetAfterMs / 1000)) } }
    );
  }

  const pen = await getPenById(id);
  if (!pen) {
    return NextResponse.json({ error: 'Pen not found.' }, { status: 404 });
  }

  const session = await getServerSession();
  const ownerKey = request.headers.get('x-owner-key');
  if (!canModifyPen(pen, ownerKey, session?.sub ?? null)) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  await deletePen(id);
  return NextResponse.json({ deleted: true, id }, { headers: { 'Cache-Control': 'no-store' } });
}
