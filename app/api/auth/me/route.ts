import { NextResponse } from 'next/server';
import { toPublicUser } from '@/lib/auth';
import { getServerSession } from '@/lib/session-server';

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ user: null }, { headers: { 'Cache-Control': 'no-store' } });
  }
  return NextResponse.json(
    { user: toPublicUser(session) },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
