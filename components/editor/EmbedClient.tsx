'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { getBackendLanguage } from '@/lib/languages';
import { buildPreviewDocument } from '@/lib/preview-builder';
import { tokenizeCode } from '@/lib/syntax-highlight';
import type { BackendLanguage, PenKind } from '@/lib/types';
import { BrandMark } from '../ui/BrandMark';
import { LanguageIcon } from '../ui/LanguageIcons';

type EmbedTab = 'result' | 'html' | 'css' | 'js' | 'code';

interface EmbedClientProps {
  penId: string;
  title: string;
  kind?: PenKind;
  language?: BackendLanguage | null;
  html: string;
  css: string;
  js: string;
  code?: string;
  initialTab: EmbedTab;
}

export function EmbedClient({
  penId,
  title,
  kind = 'frontend',
  language = null,
  html,
  css,
  js,
  code = '',
  initialTab,
}: EmbedClientProps) {
  const [activeTab, setActiveTab] = useState<EmbedTab>(initialTab);
  const srcDoc = useMemo(() => buildPreviewDocument({ html, css, js }), [html, css, js]);
  const backendSpec = kind === 'backend' && language ? getBackendLanguage(language) : null;
  const backendTokens = useMemo(
    () => (kind === 'backend' && language ? tokenizeCode(language, code) : []),
    [kind, language, code]
  );

  if (kind === 'backend' && backendSpec) {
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
          <div className="flex items-center gap-2 text-[12px] font-medium">
            <LanguageIcon panel={backendSpec.id} size={15} />
            <span>{backendSpec.filename}</span>
            <span style={{ color: 'var(--text-muted)' }}>{backendSpec.runtimeLabel}</span>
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

        <main
          className="min-h-0 flex-1 overflow-auto p-3 font-mono text-[13px] leading-[1.6]"
          style={{ backgroundColor: 'var(--bg-surface-1)', color: 'var(--text-primary)' }}
        >
          <pre className="m-0 whitespace-pre">
            {backendTokens.map((segment, index) =>
              segment.className ? (
                <span key={index} className={segment.className}>
                  {segment.text}
                </span>
              ) : (
                <React.Fragment key={index}>{segment.text}</React.Fragment>
              )
            )}
          </pre>
        </main>
      </div>
    );
  }

  const codeByTab: Record<'html' | 'css' | 'js', string> = { html, css, js };
  const activeCodeTab: 'html' | 'css' | 'js' =
    activeTab === 'html' || activeTab === 'css' || activeTab === 'js' ? activeTab : 'html';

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
