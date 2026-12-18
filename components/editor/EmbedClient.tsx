'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { buildPreviewDocument } from '@/lib/preview-builder';
import { BrandMark } from '../ui/BrandMark';

type EmbedTab = 'result' | 'html' | 'css' | 'js';

interface EmbedClientProps {
  penId: string;
  title: string;
  html: string;
  css: string;
  js: string;
  initialTab: EmbedTab;
}

export function EmbedClient({
  penId,
  title,
  html,
  css,
  js,
  initialTab,
}: EmbedClientProps) {
  const [activeTab, setActiveTab] = useState<EmbedTab>(initialTab);
  const srcDoc = useMemo(() => buildPreviewDocument({ html, css, js }), [html, css, js]);

  const codeByTab: Record<'html' | 'css' | 'js', string> = { html, css, js };
  const activeCodeTab: 'html' | 'css' | 'js' =
    activeTab === 'result' ? 'html' : activeTab;

  return (
    <div
      className="flex h-dvh w-full flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <header
        className="flex h-9 shrink-0 items-center justify-between gap-2 px-3"
        style={{
          backgroundColor: 'var(--bg-surface-2)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-1">
          {(['html', 'css', 'js', 'result'] as const).map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`ui-transition h-6 rounded-[4px] px-2 text-[12px] font-medium uppercase ${
                  tab === 'result' ? 'min-[600px]:hidden' : ''
                }`}
                style={{
                  backgroundColor: active ? 'var(--accent-subtle)' : 'transparent',
                  color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                {tab === 'result' ? 'Result' : tab.toUpperCase()}
              </button>
            );
          })}
        </div>

        <Link
          href={`/s/${penId}`}
          target="_blank"
          rel="noreferrer"
          title={`Edit ${title} on CodeMan`}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium hover:underline"
          style={{ color: 'var(--accent-text)' }}
        >
          <BrandMark compact />
          <span>Edit on CodeMan</span>
        </Link>
      </header>

      <main className="flex min-h-0 flex-1 flex-col min-[600px]:flex-row">
        <div
          className={`min-h-0 min-w-0 flex-1 overflow-auto p-3 font-mono text-[13px] leading-[1.6] ${
            activeTab === 'result' ? 'hidden min-[600px]:block' : 'block'
          }`}
          style={{
            backgroundColor: 'var(--bg-surface-1)',
            color: 'var(--text-primary)',
            borderRight: '1px solid var(--border-subtle)',
          }}
        >
          <pre className="m-0 whitespace-pre-wrap break-words">{codeByTab[activeCodeTab]}</pre>
        </div>

        <div
          className={`min-h-0 min-w-0 flex-1 ${
            activeTab === 'result' ? 'block' : 'hidden min-[600px]:block'
          }`}
          style={{ backgroundColor: 'var(--preview-bg)' }}
        >
          <iframe
            title={`${title} preview`}
            sandbox="allow-scripts"
            srcDoc={srcDoc}
            className="block h-full w-full border-0"
          />
        </div>
      </main>
    </div>
  );
}
