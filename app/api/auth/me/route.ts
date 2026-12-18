import { NextResponse } from 'next/server';
import { toPublicUser } from '@/lib/auth';
import { getServerSession } from '@/lib/session-server';

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({ user: toPublicUser(session) });
}
