import React from 'react';
import { toPublicUser } from '@/lib/auth';
import { listPensByUserId } from '@/lib/db';
import { getServerSession } from '@/lib/session-server';
import { DashboardClient } from '@/components/dashboard/DashboardClient';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await getServerSession();
  if (!session) {
    return <DashboardClient user={null} initialPens={[]} />;
  }

  const pens = await listPensByUserId(session.sub);
  return <DashboardClient user={toPublicUser(session)} initialPens={pens} />;
}
