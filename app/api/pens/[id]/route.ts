import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { deletePen, getPenById, toPublicPen, updatePen } from '@/lib/db';
import { getServerSession } from '@/lib/session-server';
import { validatePenPayload } from '@/lib/validation';

function canModifyPen(
  pen: { ownerKey: string; userId: string | null },
  headerOwnerKey: string | null,
  sessionUserId: string | null
): boolean {
  if (headerOwnerKey && headerOwnerKey === pen.ownerKey) return true;
  if (sessionUserId && pen.userId && sessionUserId === pen.userId) return true;
  return false;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const pen = await getPenById(id);
  if (!pen) {
    return NextResponse.json({ error: 'Pen not found.' }, { status: 404 });
  }

  const session = await getServerSession();
  const ownerKey = request.headers.get('x-owner-key');
  const isOwner = canModifyPen(pen, ownerKey, session?.sub ?? null);

  if (pen.visibility === 'private' && !isOwner) {
    return NextResponse.json({ error: 'Private pen.' }, { status: 403 });
  }

  return NextResponse.json({ pen: toPublicPen(pen) });
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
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
    html: raw.html ?? pen.html,
    css: raw.css ?? pen.css,
    js: raw.js ?? pen.js,
    visibility: raw.visibility ?? pen.visibility,
  });

  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error, code: parsed.code }, { status: 400 });
  }

  const updated = await updatePen(id, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: 'Pen not found.' }, { status: 404 });
  }

  return NextResponse.json({ pen: toPublicPen(updated) });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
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
  return NextResponse.json({ deleted: true, id });
}
