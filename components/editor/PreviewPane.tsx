'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { RuntimeErrorItem } from '@/lib/types';

interface PreviewPaneProps {
  srcDoc: string;
  errors: RuntimeErrorItem[];
  onRuntimeError: (error: { message: string; line: number }) => void;
  onDismissErrors: () => void;
}

export function PreviewPane({
  srcDoc,
  errors,
  onRuntimeError,
  onDismissErrors,
}: PreviewPaneProps) {
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      const payload = event.data as {
        source?: unknown;
        type?: unknown;
        message?: unknown;
        line?: unknown;
      } | null;
      if (!payload || payload.source !== 'codeman-preview' || payload.type !== 'error') {
        return;
      }
      onRuntimeError({
        message: typeof payload.message === 'string' ? payload.message : 'Runtime error',
        line: typeof payload.line === 'number' ? payload.line : 0,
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
      <div className="relative flex-1 min-h-0" style={{ backgroundColor: 'var(--preview-bg)' }}>
        <iframe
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
