import React from 'react';
import { toPublicUser } from '@/lib/auth';
import { getBackendLanguage } from '@/lib/languages';
import { getServerSession } from '@/lib/session-server';
import type { PanelKey } from '@/lib/types';
import {
  parseBackendLanguageParam,
  parseEditorsParam,
  parseLayoutParam,
  parsePenTypeParam,
} from '@/lib/validation';
import { NewPenChooserPage } from '@/components/editor/NewPenChooser';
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
  const publicUser = session ? toPublicUser(session) : null;

  const initialLayout = parseLayoutParam(params.layout);
  const initialEditors = parseEditorsParam(params.editors);
  const initialTab = parseTabParam(params.tab);
  const penType = parsePenTypeParam(params.type);
  const backendLang = parseBackendLanguageParam(params.lang);

  if (backendLang || penType === 'backend') {
    const resolvedLang = backendLang ?? 'python';
    const spec = getBackendLanguage(resolvedLang);
    return (
      <WorkspaceShell
        key={`backend-${resolvedLang}`}
        initialKind="backend"
        initialLanguage={resolvedLang}
        initialHtml=""
        initialCss=""
        initialJs=""
        initialCode={spec.starterCode}
        initialUser={publicUser}
        initialLayout={initialLayout}
        initialEditors={initialEditors}
      />
    );
  }

  const hasFrontendShortcut =
    penType === 'frontend' ||
    params.tab !== undefined ||
    params.editors !== undefined ||
    params.layout !== undefined;

  if (hasFrontendShortcut) {
    return (
      <WorkspaceShell
        key="frontend-new"
        initialKind="frontend"
        initialHtml=""
        initialCss=""
        initialJs=""
        initialUser={publicUser}
        initialLayout={initialLayout}
        initialEditors={initialEditors}
        initialTab={initialTab}
      />
    );
  }

  return <NewPenChooserPage user={publicUser} />;
}
