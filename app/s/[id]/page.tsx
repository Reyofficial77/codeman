import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { toPublicUser } from '@/lib/auth';
import { getPenById } from '@/lib/db';
import { getServerSession } from '@/lib/session-server';
import type { PanelKey } from '@/lib/types';
import { parseEditorsParam, parseLayoutParam } from '@/lib/validation';
import { BrandMark } from '@/components/ui/BrandMark';
import { WorkspaceShell } from '@/components/editor/WorkspaceShell';

export const dynamic = 'force-dynamic';

export default async function SavedPenPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, query, session] = await Promise.all([
    params,
    searchParams,
    getServerSession(),
  ]);

  const pen = await getPenById(id);
  if (!pen) {
    notFound();
  }

  if (pen.visibility === 'private' && (!session || session.sub !== pen.userId)) {
    return (
      <div
        className="min-h-dvh flex items-center justify-center px-6 py-12"
        style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
      >
        <main
          className="w-full max-w-[480px] rounded-[10px] p-6"
          style={{
            backgroundColor: 'var(--bg-surface-1)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="mb-4">
            <BrandMark />
          </div>
          <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] mb-2">
            Private pen
          </h1>
          <p className="text-[14px] leading-[1.5] mb-6" style={{ color: 'var(--text-secondary)' }}>
            This pen is private. Sign in with the owner account to view or edit it.
          </p>
          <Link
            href="/editor"
            className="ui-transition inline-flex h-10 items-center justify-center rounded-[6px] px-4 text-[13px] font-medium"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-on-solid)',
            }}
          >
            Open New Editor
          </Link>
        </main>
      </div>
    );
  }

  const initialLayout = parseLayoutParam(query.layout);
  const initialEditors = parseEditorsParam(query.editors);
  const rawTab = Array.isArray(query.tab) ? query.tab[0] : query.tab;
  const initialTab: PanelKey | undefined =
    rawTab === 'html' || rawTab === 'css' || rawTab === 'js' ? rawTab : undefined;

  return (
    <WorkspaceShell
      key={pen.id}
      initialPenId={pen.id}
      initialTitle={pen.title}
      initialKind={pen.kind}
      initialLanguage={pen.language}
      initialHtml={pen.html}
      initialCss={pen.css}
      initialJs={pen.js}
      initialCode={pen.code}
      initialFiles={pen.files}
      initialFolders={pen.folders}
      initialUser={session ? toPublicUser(session) : null}
      initialOwnerUserId={pen.userId}
      initialLayout={pen.kind === 'backend' && query.layout === undefined ? 'top' : initialLayout}
      initialEditors={initialEditors}
      initialTab={initialTab}
    />
  );
}
