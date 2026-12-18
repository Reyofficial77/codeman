'use client';

import React, { useEffect, useRef } from 'react';
import { RotateCw, X } from 'lucide-react';
import type { RuntimeErrorItem } from '@/lib/types';

interface PreviewPaneProps {
  srcDoc: string;
  errors: RuntimeErrorItem[];
  onRuntimeError: (error: { message: string; line: number }) => void;
  onDismissErrors: () => void;
  onRefresh: () => void;
  autoUpdate: boolean;
  disableJs: boolean;
}

export function PreviewPane({
  srcDoc,
  errors,
  onRuntimeError,
  onDismissErrors,
  onRefresh,
  autoUpdate,
  disableJs,
}: PreviewPaneProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.origin !== 'null') return;
      if (iframeRef.current?.contentWindow && event.source !== iframeRef.current.contentWindow) {
        return;
      }
      const payload = event.data as {
        source?: unknown;
        type?: unknown;
        message?: unknown;
        line?: unknown;
      } | null;
      if (!payload || payload.source !== 'codeman-preview' || payload.type !== 'error') {
        return;
      }
      const safeMessage =
        typeof payload.message === 'string' ? payload.message.slice(0, 300) : 'Runtime error';
      onRuntimeError({
        message: safeMessage,
        line: typeof payload.line === 'number' && Number.isFinite(payload.line) ? payload.line : 0,
      });
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onRuntimeError]);

  const latestError = errors[errors.length - 1] ?? null;

  return (
    <section
      aria-label="Live preview"
      className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-surface-1)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      <div
        className="hidden md:flex h-10 shrink-0 items-center justify-between gap-2 px-3 select-none"
        style={{
          backgroundColor: 'var(--bg-surface-2)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-2">
          <span
            className="text-[12px] font-medium tracking-[0.02em]"
            style={{ color: 'var(--text-secondary)' }}
          >
            Preview
          </span>
          <span
            className="rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium"
            style={{
              backgroundColor: 'var(--bg-surface-3)',
              color: 'var(--text-muted)',
            }}
          >
            {autoUpdate ? 'Auto' : 'Manual'}
          </span>
          {disableJs && (
            <span
              className="rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium"
              style={{
                color: 'var(--status-warning)',
                border: '1px solid var(--status-warning)',
              }}
            >
              JS Off
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          title="Rebuild preview (Ctrl+Enter)"
          aria-label="Rebuild preview"
          className="ui-transition inline-flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <RotateCw width={14} height={14} />
        </button>
      </div>

      <div className="relative flex-1 min-h-0" style={{ backgroundColor: 'var(--preview-bg)' }}>
        <iframe
          ref={iframeRef}
          title="Live preview"
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          className="h-full w-full border-0 block"
        />
      </div>

      {latestError && (
        <div
          role="alert"
          aria-live="polite"
          className="flex items-center justify-between gap-3 px-3 py-2 text-[12px]"
          style={{
            backgroundColor: 'var(--status-error-bg)',
            borderTop: '1px solid var(--status-error)',
            color: 'var(--status-error)',
          }}
        >
          <div className="min-w-0 truncate">
            <span className="font-medium">
              {latestError.line > 0 ? `Line ${latestError.line}: ` : 'Runtime: '}
            </span>
            <span>{latestError.message}</span>
            {errors.length > 1 && (
              <span className="ml-2 opacity-80">({errors.length} errors)</span>
            )}
          </div>
          <button
            type="button"
            onClick={onDismissErrors}
            aria-label="Dismiss preview error"
            className="inline-flex h-6 shrink-0 items-center gap-1 rounded-[4px] px-2 font-medium hover:opacity-80"
          >
            <X width={13} height={13} />
            <span>Dismiss</span>
          </button>
        </div>
      )}
    </section>
  );
}
