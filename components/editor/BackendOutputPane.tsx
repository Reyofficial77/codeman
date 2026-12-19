'use client';

import React from 'react';
import { Play, Trash2 } from 'lucide-react';
import type { BackendRunResult } from '@/lib/types';

interface BackendOutputPaneProps {
  filename: string;
  runtimeLabel: string;
  running: boolean;
  result: BackendRunResult | null;
  errorMessage: string | null;
  stdin: string;
  onStdinChange: (value: string) => void;
  onRun: () => void;
  onClear: () => void;
}

function formatMemory(memoryKb: number | null): string | null {
  if (memoryKb === null || !Number.isFinite(memoryKb)) return null;
  if (memoryKb >= 1024) {
    return `${(memoryKb / 1024).toFixed(1)} MB`;
  }
  return `${Math.round(memoryKb)} KB`;
}

export function BackendOutputPane({
  filename,
  runtimeLabel,
  running,
  result,
  errorMessage,
  stdin,
  onStdinChange,
  onRun,
  onClear,
}: BackendOutputPaneProps) {
  const hasOutput = Boolean(
    result && (result.stdout || result.stderr || result.compileOutput)
  );
  const memoryText = result ? formatMemory(result.memoryKb) : null;

  let badgeText = 'Idle';
  let badgeColor = 'var(--text-muted)';
  let badgeBorder = 'transparent';
  if (running) {
    badgeText = 'Running...';
    badgeColor = 'var(--accent-text)';
  } else if (errorMessage) {
    badgeText = 'Error';
    badgeColor = 'var(--status-error)';
    badgeBorder = 'var(--status-error)';
  } else if (result) {
    badgeText = result.statusDescription;
    if (result.ok) {
      badgeColor = 'var(--status-success)';
      badgeBorder = 'var(--status-success)';
    } else if (result.statusId === 5) {
      badgeColor = 'var(--status-warning)';
      badgeBorder = 'var(--status-warning)';
    } else {
      badgeColor = 'var(--status-error)';
      badgeBorder = 'var(--status-error)';
    }
  }

  return (
    <section
      aria-label="Program output"
      className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-surface-1)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      <div
        className="flex h-10 shrink-0 items-center justify-between gap-2 px-3 select-none"
        style={{
          backgroundColor: 'var(--bg-surface-2)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="text-[12px] font-medium tracking-[0.02em]"
            style={{ color: 'var(--text-secondary)' }}
          >
            Output
          </span>
          <span
            className="truncate rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium"
            style={{
              backgroundColor: 'var(--bg-surface-3)',
              color: badgeColor,
              border: `1px solid ${badgeBorder}`,
            }}
          >
            {badgeText}
          </span>
          {result?.timeSec && (
            <span className="hidden sm:inline text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {result.timeSec}s
            </span>
          )}
          {memoryText && (
            <span className="hidden sm:inline text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {memoryText}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onClear}
            disabled={running || (!result && !errorMessage)}
            title="Clear output"
            aria-label="Clear output"
            className="ui-transition inline-flex h-7 items-center gap-1 rounded-[4px] px-2 text-[12px] font-medium hover:bg-[var(--bg-surface-3)] disabled:opacity-45 disabled:cursor-not-allowed"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Trash2 width={13} height={13} />
            <span className="hidden sm:inline">Clear</span>
          </button>
          <button
            type="button"
            onClick={onRun}
            disabled={running}
            title="Run code (Ctrl+Enter)"
            aria-label="Run code"
            className="ui-transition inline-flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)] disabled:opacity-45 disabled:cursor-not-allowed"
            style={{ color: 'var(--accent-text)' }}
          >
            <Play width={14} height={14} />
          </button>
        </div>
      </div>

      <div
        className="flex-1 min-h-0 overflow-auto p-4 font-mono text-[13px] leading-[1.6]"
        aria-live="polite"
      >
        {running ? (
          <p style={{ color: 'var(--text-muted)' }}>Executing on {runtimeLabel} sandbox...</p>
        ) : errorMessage ? (
          <pre
            className="m-0 whitespace-pre-wrap break-words rounded-[6px] p-3"
            style={{
              backgroundColor: 'var(--status-error-bg)',
              border: '1px solid var(--status-error)',
              color: 'var(--status-error)',
            }}
          >
            {errorMessage}
          </pre>
        ) : result ? (
          <div className="space-y-3">
            {result.compileOutput && (
              <div>
                <div
                  className="mb-1 text-[11px] font-semibold uppercase tracking-[0.04em]"
                  style={{ color: 'var(--status-error)' }}
                >
                  Compiler Output
                </div>
                <pre
                  className="m-0 whitespace-pre-wrap break-words rounded-[6px] p-3"
                  style={{
                    backgroundColor: 'var(--status-error-bg)',
                    border: '1px solid var(--status-error)',
                    color: 'var(--status-error)',
                  }}
                >
                  {result.compileOutput}
                </pre>
              </div>
            )}

            {result.stdout && (
              <pre
                className="m-0 whitespace-pre-wrap break-words"
                style={{ color: 'var(--text-primary)' }}
              >
                {result.stdout}
              </pre>
            )}

            {result.stderr && (
              <div>
                <div
                  className="mb-1 text-[11px] font-semibold uppercase tracking-[0.04em]"
                  style={{ color: 'var(--status-error)' }}
                >
                  Standard Error
                </div>
                <pre
                  className="m-0 whitespace-pre-wrap break-words"
                  style={{ color: 'var(--status-error)' }}
                >
                  {result.stderr}
                </pre>
              </div>
            )}

            {!hasOutput && (
              <p style={{ color: 'var(--text-muted)' }}>
                {result.ok
                  ? 'Program exited with no output.'
                  : `Finished with status: ${result.statusDescription}.`}
              </p>
            )}
          </div>
        ) : (
          <p style={{ color: 'var(--text-muted)' }}>
            Click Run or press Ctrl+Enter to execute <span style={{ color: 'var(--text-secondary)' }}>{filename}</span> ({runtimeLabel}).
          </p>
        )}
      </div>

      <div
        className="shrink-0 p-3"
        style={{
          backgroundColor: 'var(--bg-surface-2)',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <label
          htmlFor="backend-stdin"
          className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.04em]"
          style={{ color: 'var(--text-muted)' }}
        >
          Input (stdin)
        </label>
        <textarea
          id="backend-stdin"
          rows={3}
          value={stdin}
          onChange={(e) => onStdinChange(e.target.value)}
          placeholder="Optional program input (stdin)..."
          className="w-full resize-none rounded-[6px] p-2.5 font-mono text-[12.5px] leading-[1.5]"
          style={{
            backgroundColor: 'var(--bg-surface-1)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
          }}
        />
      </div>
    </section>
  );
}
