import React from 'react';
import { notFound } from 'next/navigation';
import { getPenById } from '@/lib/db';
import { getServerSession } from '@/lib/session-server';
import { EmbedClient } from '@/components/editor/EmbedClient';

export const dynamic = 'force-dynamic';

export default async function EmbedPage({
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
        className="flex h-dvh items-center justify-center p-4 text-center"
        style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-secondary)' }}
      >
        <p className="text-[14px]">Private pen</p>
      </div>
    );
  }

  const rawTab = Array.isArray(query['default-tab'])
    ? query['default-tab'][0]
    : query['default-tab'];
  const initialTab =
    pen.kind === 'backend'
      ? 'code'
      : rawTab === 'html' || rawTab === 'css' || rawTab === 'js' || rawTab === 'result'
        ? rawTab
        : 'result';

  return (
    <EmbedClient
      penId={pen.id}
      title={pen.title}
      kind={pen.kind}
      language={pen.language}
      html={pen.html}
      css={pen.css}
      js={pen.js}
      code={pen.code}
      files={pen.files}
      initialTab={initialTab}
    />
  );
}
