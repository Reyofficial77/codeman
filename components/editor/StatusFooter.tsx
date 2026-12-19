'use client';

import React from 'react';
import type { PenKind } from '@/lib/types';
import { MAX_TOTAL_CHARS } from '@/lib/validation';

interface StatusFooterProps {
  activity: string;
  disableJs: boolean;
  totalChars: number;
  onOpenSettings: () => void;
  kind?: PenKind;
}

export function StatusFooter({
  activity,
  disableJs,
  totalChars,
  onOpenSettings,
  kind = 'frontend',
}: StatusFooterProps) {
  const showCharCounter = totalChars >= 750_000;
  const overLimit = totalChars > MAX_TOTAL_CHARS;

  return (
    <footer
      className="flex h-7 shrink-0 items-center justify-between gap-4 px-3 text-[12px]"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderTop: '1px solid var(--border-subtle)',
        color: 'var(--text-muted)',
      }}
    >
      <div aria-live="polite" className="min-w-0 truncate tabular-nums">
        {activity}
      </div>

      <div className="flex shrink-0 items-center gap-3">
        {kind === 'frontend' && disableJs && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium"
            style={{
              color: 'var(--status-warning)',
              border: '1px solid var(--status-warning)',
            }}
          >
            JS Off
          </button>
        )}

        {showCharCounter && (
          <span
            className="tabular-nums font-medium"
            style={{
              color: overLimit ? 'var(--status-error)' : 'var(--status-warning)',
            }}
          >
            {totalChars.toLocaleString('en-US')} / {MAX_TOTAL_CHARS.toLocaleString('en-US')} chars
          </span>
        )}

        {kind === 'frontend' && <span className="hidden lg:inline">Alt+1/2/3 Tabs</span>}
        <span className="hidden md:inline">Ctrl+S Save</span>
        <span className="hidden md:inline">Ctrl+Enter Run</span>
      </div>
    </footer>
  );
}
