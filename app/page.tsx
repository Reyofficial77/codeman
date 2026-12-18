import React from 'react';
import { toPublicUser } from '@/lib/auth';
import { STARTER_CSS, STARTER_HTML, STARTER_JS } from '@/lib/defaults';
import { getServerSession } from '@/lib/session-server';
import { parseEditorsParam, parseLayoutParam } from '@/lib/validation';
import { WorkspaceShell } from '@/components/editor/WorkspaceShell';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const session = await getServerSession();
  const initialLayout = parseLayoutParam(params.layout);
  const initialEditors = parseEditorsParam(params.editors);

  return (
    <WorkspaceShell
      initialHtml={STARTER_HTML}
      initialCss={STARTER_CSS}
      initialJs={STARTER_JS}
      initialUser={session ? toPublicUser(session) : null}
      initialLayout={initialLayout}
      initialEditors={initialEditors}
    />
  );
}
