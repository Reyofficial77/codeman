import React from 'react';
import { toPublicUser } from '@/lib/auth';
import { getServerSession } from '@/lib/session-server';
import { LandingPage } from '@/components/landing/LandingPage';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const session = await getServerSession();
  return <LandingPage user={session ? toPublicUser(session) : null} />;
}
