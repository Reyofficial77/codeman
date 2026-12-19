'use client';

import React, { useEffect, useState } from 'react';
import { CornerDownLeft, Play, Trash2 } from 'lucide-react';
import { isLikelyStdinError } from '@/lib/stdin-detect';
import type { BackendRunResult } from '@/lib/types';

interface BackendOutputPaneProps {
  filename: string;
  runtimeLabel: string;
  lastRanFilename?: string | null;
  running: boolean;
  awaitingInput: boolean;
  inputPrompts: string[];
  lastUsedStdin?: string | null;
  result: BackendRunResult | null;
  errorMessage: string | null;
  onSubmitInput: (stdinValue: string) => void;
  onCancelInput: () => void;
  onRequestInputRerun: () => void;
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
  lastRanFilename = null,
  running,
  awaitingInput,
  inputPrompts,
  lastUsedStdin = null,
  result,
  errorMessage,
  onSubmitInput,
  onCancelInput,
  onRequestInputRerun,
  onRun,
  onClear,
}: BackendOutputPaneProps) {
  const [answers, setAnswers] = useState<string[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [currentLine, setCurrentLine] = useState('');
  const [freeInput, setFreeInput] = useState('');

  useEffect(() => {
    if (awaitingInput) {
      setAnswers([]);
      setStepIndex(0);
      setCurrentLine('');
      setFreeInput('');
    }
  }, [awaitingInput, filename]);

  const hasOutput = Boolean(
    result && (result.stdout || result.stderr || result.compileOutput)
  );
  const memoryText = result ? formatMemory(result.memoryKb) : null;
  const showInputRerun = Boolean(result && !result.ok && isLikelyStdinError(result.stderr));

  let badgeText = 'Idle';
  let badgeColor = 'var(--text-muted)';
  let badgeBorder = 'transparent';
  if (awaitingInput) {
    badgeText = 'Waiting for input';
    badgeColor = 'var(--accent-text)';
    badgeBorder = 'var(--accent)';
  } else if (running) {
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

  function advancePromptStep() {
    const nextAnswers = [...answers, currentLine];
    if (stepIndex + 1 < inputPrompts.length) {
      setAnswers(nextAnswers);
      setStepIndex(stepIndex + 1);
      setCurrentLine('');
    } else {
      onSubmitInput(`${nextAnswers.join('\n')}\n`);
    }
  }

  function submitFreeInput() {
    onSubmitInput(freeInput ? `${freeInput}\n` : '');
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
          {!awaitingInput && result?.timeSec && (
            <span className="hidden sm:inline text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {result.timeSec}s
            </span>
          )}
          {!awaitingInput && memoryText && (
            <span className="hidden sm:inline text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {memoryText}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onClear}
            disabled={running || (!result && !errorMessage && !awaitingInput)}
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
        {awaitingInput ? (
          inputPrompts.length > 0 ? (
            <div className="space-y-3">
              <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                Enter input for <span style={{ color: 'var(--text-secondary)' }}>{filename}</span> ({stepIndex + 1}/{inputPrompts.length})
              </div>

              <div
                className="space-y-2 rounded-[8px] p-3"
                style={{
                  backgroundColor: 'var(--bg-surface-2)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {answers.map((ans, idx) => (
                  <div key={idx} className="whitespace-pre-wrap break-words">
                    <span style={{ color: 'var(--text-secondary)' }}>{inputPrompts[idx]}</span>
                    <span style={{ color: 'var(--status-success)' }}>{ans}</span>
                  </div>
                ))}

                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="inline-stdin-prompt"
                    className="shrink-0 whitespace-pre"
                    style={{ color: 'var(--accent-text)' }}
                  >
                    {inputPrompts[stepIndex]}
                  </label>
                  <input
                    id="inline-stdin-prompt"
                    type="text"
                    value={currentLine}
                    autoFocus
                    onChange={(e) => setCurrentLine(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        advancePromptStep();
                      } else if (e.key === 'Escape') {
                        e.preventDefault();
                        onCancelInput();
                      }
                    }}
                    placeholder="Type value and press Enter"
                    className="h-8 min-w-[160px] flex-1 rounded-[5px] px-2.5 font-mono text-[13px]"
                    style={{
                      backgroundColor: 'var(--bg-surface-1)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--accent)',
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={advancePromptStep}
                  className="ui-transition inline-flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-[12px] font-medium"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-on-solid)',
                  }}
                >
                  <CornerDownLeft width={13} height={13} />
                  <span>{stepIndex + 1 < inputPrompts.length ? 'Next' : 'Run'}</span>
                </button>
                <button
                  type="button"
                  onClick={onCancelInput}
                  className="ui-transition inline-flex h-8 items-center rounded-[6px] px-3 text-[12px] font-medium hover:bg-[var(--bg-surface-3)]"
                  style={{
                    backgroundColor: 'var(--bg-surface-2)',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                Program expects input ({filename}). Press Enter to run, Shift+Enter for a new line.
              </div>

              <textarea
                rows={3}
                value={freeInput}
                autoFocus
                aria-label="Program input"
                onChange={(e) => setFreeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    submitFreeInput();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    onCancelInput();
                  }
                }}
                placeholder="Type input value(s)..."
                className="w-full resize-y rounded-[6px] p-3 font-mono text-[13px] leading-[1.5]"
                style={{
                  backgroundColor: 'var(--bg-surface-2)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--accent)',
                }}
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={submitFreeInput}
                  className="ui-transition inline-flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-[12px] font-medium"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-on-solid)',
                  }}
                >
                  <Play width={12} height={12} />
                  <span>Run</span>
                </button>
                <button
                  type="button"
                  onClick={onCancelInput}
                  className="ui-transition inline-flex h-8 items-center rounded-[6px] px-3 text-[12px] font-medium hover:bg-[var(--bg-surface-3)]"
                  style={{
                    backgroundColor: 'var(--bg-surface-2)',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )
        ) : running ? (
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
            {lastRanFilename && lastRanFilename !== filename && (
              <div
                className="rounded-[4px] px-2.5 py-1 text-[11px]"
                style={{
                  backgroundColor: 'var(--bg-surface-2)',
                  color: 'var(--text-muted)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                Output from <span className="font-mono">{lastRanFilename}</span>
              </div>
            )}

            {lastUsedStdin && lastUsedStdin.trim().length > 0 && (
              <div
                className="rounded-[6px] px-3 py-2 text-[12px]"
                style={{
                  backgroundColor: 'var(--bg-surface-2)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div
                  className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.04em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Input
                </div>
                <pre
                  className="m-0 whitespace-pre-wrap break-words"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {lastUsedStdin.trimEnd()}
                </pre>
              </div>
            )}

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

            {showInputRerun && (
              <div>
                <button
                  type="button"
                  onClick={onRequestInputRerun}
                  className="ui-transition inline-flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-[12px] font-medium"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-on-solid)',
                  }}
                >
                  <Play width={12} height={12} />
                  <span>Provide Input & Re-run</span>
                </button>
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
            Click Run or press Ctrl+Enter to execute{' '}
            <span style={{ color: 'var(--text-secondary)' }}>{filename}</span> ({runtimeLabel}).
          </p>
        )}
      </div>
    </section>
  );
}
