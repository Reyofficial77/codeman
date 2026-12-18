import React from 'react';
import { toPublicUser } from '@/lib/auth';
import { getServerSession } from '@/lib/session-server';
import type { PanelKey } from '@/lib/types';
import { parseEditorsParam, parseLayoutParam } from '@/lib/validation';
import { WorkspaceShell } from '@/components/editor/WorkspaceShell';

export const dynamic = 'force-dynamic';

function parseTabParam(value: string | string[] | undefined): PanelKey | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === 'html' || raw === 'css' || raw === 'js') {
    return raw;
  }
  return undefined;
}

export default async function EditorPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const session = await getServerSession();
  const initialLayout = parseLayoutParam(params.layout);
  const initialEditors = parseEditorsParam(params.editors);
  const initialTab = parseTabParam(params.tab);

  return (
    <WorkspaceShell
      initialHtml=""
      initialCss=""
      initialJs=""
      initialUser={session ? toPublicUser(session) : null}
      initialLayout={initialLayout}
      initialEditors={initialEditors}
      initialTab={initialTab}
    />
  );
}
