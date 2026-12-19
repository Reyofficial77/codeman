'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Trash2 } from 'lucide-react';
import {
  buildTerminalTranscript,
  isLikelyStdinError,
  type TerminalInputEntry,
} from '@/lib/stdin-detect';
import type { BackendRunResult } from '@/lib/types';

interface BackendOutputPaneProps {
  filename: string;
  runtimeLabel: string;
  lastRanFilename?: string | null;
  running: boolean;
  awaitingInput: boolean;
  inputPrompts: string[];
  lastInputEntries?: TerminalInputEntry[];
  result: BackendRunResult | null;
  errorMessage: string | null;
  onSubmitInput: (stdinValue: string, entries: TerminalInputEntry[]) => void;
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
  lastInputEntries = [],
  result,
  errorMessage,
  onSubmitInput,
  onCancelInput,
  onRequestInputRerun,
  onRun,
  onClear,
}: BackendOutputPaneProps) {
  const hiddenInputRef = useRef<HTMLInputElement | null>(null);
  const [focused, setFocused] = useState(false);
  const [answers, setAnswers] = useState<string[]>([]);
  const [currentLine, setCurrentLine] = useState('');
  const [caretPos, setCaretPos] = useState(0);

  const isSequential = inputPrompts.length > 0;
  const activePrompt = isSequential ? (inputPrompts[answers.length] ?? '') : '';

  useEffect(() => {
    if (awaitingInput) {
      setAnswers([]);
      setCurrentLine('');
      setCaretPos(0);
      requestAnimationFrame(() => {
        hiddenInputRef.current?.focus();
      });
    }
  }, [awaitingInput, filename]);

  const transcript = useMemo(
    () => (result ? buildTerminalTranscript(lastInputEntries, result.stdout) : []),
    [result, lastInputEntries]
  );

  const hasOutput = Boolean(
    result && (result.stdout || result.stderr || result.compileOutput || lastInputEntries.length > 0)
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

  function submitEntries(finalAnswers: string[]) {
    const entries: TerminalInputEntry[] = finalAnswers.map((answer, idx) => ({
      prompt: isSequential ? (inputPrompts[idx] ?? '') : '',
      answer,
    }));
    const stdinValue = finalAnswers.length > 0 ? `${finalAnswers.join('\n')}\n` : '';
    onSubmitInput(stdinValue, entries);
  }

  function handleLineEnter() {
    const nextAnswers = [...answers, currentLine];
    if (isSequential) {
      if (nextAnswers.length < inputPrompts.length) {
        setAnswers(nextAnswers);
        setCurrentLine('');
        setCaretPos(0);
      } else {
        submitEntries(nextAnswers);
      }
      return;
    }

    // Multi-line / loop terminal mode: Enter adds a line; Ctrl+D or header Play executes.
    setAnswers(nextAnswers);
    setCurrentLine('');
    setCaretPos(0);
  }

  function handleHeaderPlayClick() {
    if (awaitingInput) {
      const nextAnswers = currentLine.length > 0 ? [...answers, currentLine] : answers;
      submitEntries(nextAnswers);
      return;
    }
    onRun();
  }

  function syncCaret(target: HTMLInputElement) {
    setCaretPos(target.selectionStart ?? target.value.length);
  }

  const beforeCaret = currentLine.slice(0, caretPos);
  const afterCaret = currentLine.slice(caretPos);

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
          {awaitingInput && (
            <span className="hidden sm:inline truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {isSequential ? 'Enter to submit' : 'Enter newline, Ctrl+D or Run to execute'}
            </span>
          )}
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
            onClick={handleHeaderPlayClick}
            disabled={running}
            title={awaitingInput ? 'Run with entered input' : 'Run code (Ctrl+Enter)'}
            aria-label={awaitingInput ? 'Run with entered input' : 'Run code'}
            className="ui-transition inline-flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)] disabled:opacity-45 disabled:cursor-not-allowed"
            style={{ color: 'var(--accent-text)' }}
          >
            <Play width={14} height={14} />
          </button>
        </div>
      </div>

      <div
        className={`relative flex-1 min-h-0 overflow-auto p-4 font-mono text-[13px] leading-[1.6] ${
          awaitingInput ? 'cursor-text' : ''
        }`}
        aria-live="polite"
        onClick={() => {
          if (awaitingInput) {
            hiddenInputRef.current?.focus();
          }
        }}
      >
        {awaitingInput ? (
          <>
            <input
              ref={hiddenInputRef}
              type="text"
              value={currentLine}
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label="Terminal stdin input"
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={(e) => {
                setCurrentLine(e.target.value);
                syncCaret(e.target);
              }}
              onSelect={(e) => syncCaret(e.currentTarget)}
              onKeyUp={(e) => syncCaret(e.currentTarget)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (!isSequential && (e.ctrlKey || e.metaKey)) {
                    const nextAnswers = currentLine.length > 0 ? [...answers, currentLine] : answers;
                    submitEntries(nextAnswers);
                  } else {
                    handleLineEnter();
                  }
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  onCancelInput();
                } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && !e.shiftKey) {
                  e.preventDefault();
                  onCancelInput();
                } else if (!isSequential && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
                  e.preventDefault();
                  const nextAnswers = currentLine.length > 0 ? [...answers, currentLine] : answers;
                  submitEntries(nextAnswers);
                }
              }}
              className="pointer-events-none absolute h-px w-px opacity-0"
            />

            <pre className="m-0 whitespace-pre-wrap break-words">
              {answers.map((ans, idx) => (
                <React.Fragment key={idx}>
                  {isSequential && inputPrompts[idx] ? (
                    <span style={{ color: 'var(--text-primary)' }}>{inputPrompts[idx]}</span>
                  ) : null}
                  <span style={{ color: 'var(--accent-text)' }}>{`${ans}\n`}</span>
                </React.Fragment>
              ))}
              {activePrompt ? (
                <span style={{ color: 'var(--text-primary)' }}>{activePrompt}</span>
              ) : null}
              <span style={{ color: 'var(--accent-text)' }}>{beforeCaret}</span>
              <span
                aria-hidden="true"
                className={focused ? 'terminal-caret' : 'terminal-caret-unfocused'}
              />
              <span style={{ color: 'var(--accent-text)' }}>{afterCaret}</span>
            </pre>
          </>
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

            {transcript.length > 0 && (
              <pre className="m-0 whitespace-pre-wrap break-words">
                {transcript.map((seg, idx) => (
                  <span
                    key={idx}
                    style={{
                      color:
                        seg.kind === 'input' ? 'var(--accent-text)' : 'var(--text-primary)',
                    }}
                  >
                    {seg.text}
                  </span>
                ))}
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
