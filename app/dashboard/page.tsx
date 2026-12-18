import React from 'react';
import { redirect } from 'next/navigation';
import { toPublicUser } from '@/lib/auth';
import { listPensByUserId } from '@/lib/db';
import { getServerSession } from '@/lib/session-server';
import { DashboardClient } from '@/components/dashboard/DashboardClient';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await getServerSession();
  if (!session) {
    redirect('/login');
  }

  const pens = await listPensByUserId(session.sub);
  return <DashboardClient user={toPublicUser(session)} initialPens={pens} />;
}
