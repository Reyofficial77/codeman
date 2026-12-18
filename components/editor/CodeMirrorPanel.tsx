'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Maximize2, Minimize2, Sparkles } from 'lucide-react';
import { Compartment, EditorState } from '@codemirror/state';
import {
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { autocompletion, closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { searchKeymap } from '@codemirror/search';
import { HighlightStyle, bracketMatching, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { html as htmlLang } from '@codemirror/lang-html';
import { css as cssLang } from '@codemirror/lang-css';
import { javascript as jsLang } from '@codemirror/lang-javascript';
import type { PanelKey, SyntaxErrorInfo, ThemeMode } from '@/lib/types';

interface CodeMirrorPanelProps {
  panelKey: PanelKey;
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  theme: ThemeMode;
  wordWrap: boolean;
  fontSize: number;
  isFocused: boolean;
  onFocusPanel: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  isCollapsed?: boolean;
  onExpandCollapsed?: () => void;
  syntaxError: SyntaxErrorInfo | null;
  onActivity: (status: string) => void;
  onSaveShortcut: () => void;
  onRunShortcut: () => void;
}

const cmHighlightStyle = HighlightStyle.define([
  { tag: [tags.keyword, tags.tagName, tags.operatorKeyword], color: 'var(--cm-keyword)' },
  { tag: [tags.attributeName, tags.propertyName], color: 'var(--cm-property)' },
  { tag: [tags.string, tags.attributeValue], color: 'var(--cm-string)' },
  { tag: [tags.number, tags.bool, tags.atom], color: 'var(--cm-number)' },
  { tag: [tags.variableName, tags.name, tags.definition(tags.variableName)], color: 'var(--cm-variable)' },
  { tag: tags.comment, color: 'var(--cm-comment)', fontStyle: 'italic' },
  { tag: tags.invalid, color: 'var(--cm-invalid)' },
]);

async function formatCode(panelKey: PanelKey, code: string): Promise<string> {
  const prettier = await import('prettier/standalone');
  if (panelKey === 'html') {
    const htmlPlugin = await import('prettier/plugins/html');
    return prettier.format(code, {
      parser: 'html',
      plugins: [htmlPlugin.default],
      tabWidth: 2,
    });
  }
  if (panelKey === 'css') {
    const postcssPlugin = await import('prettier/plugins/postcss');
    return prettier.format(code, {
      parser: 'css',
      plugins: [postcssPlugin.default],
      tabWidth: 2,
    });
  }
  const babelPlugin = await import('prettier/plugins/babel');
  const estreePlugin = await import('prettier/plugins/estree');
  return prettier.format(code, {
    parser: 'babel',
    plugins: [babelPlugin.default, estreePlugin.default],
    tabWidth: 2,
  });
}

export function CodeMirrorPanel({
  panelKey,
  label,
  value,
  onChange,
  theme,
  wordWrap,
  fontSize,
  isFocused,
  onFocusPanel,
  isFullscreen,
  onToggleFullscreen,
  isCollapsed = false,
  onExpandCollapsed,
  syntaxError,
  onActivity,
  onSaveShortcut,
  onRunShortcut,
}: CodeMirrorPanelProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const themeCompartmentRef = useRef(new Compartment());
  const wrapCompartmentRef = useRef(new Compartment());
  const onChangeRef = useRef(onChange);
  const onFocusRef = useRef(onFocusPanel);
  const onSaveRef = useRef(onSaveShortcut);
  const onRunRef = useRef(onRunShortcut);

  const [formatting, setFormatting] = useState(false);
  const [errorOpen, setErrorOpen] = useState(false);

  onChangeRef.current = onChange;
  onFocusRef.current = onFocusPanel;
  onSaveRef.current = onSaveShortcut;
  onRunRef.current = onRunShortcut;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const langExt =
      panelKey === 'html' ? htmlLang() : panelKey === 'css' ? cssLang() : jsLang();

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        bracketMatching(),
        closeBrackets(),
        autocompletion(),
        EditorState.tabSize.of(2),
        syntaxHighlighting(cmHighlightStyle),
        langExt,
        themeCompartmentRef.current.of(
          EditorView.theme(
            {
              '&': { fontSize: `${fontSize}px`, height: '100%' },
            },
            { dark: theme === 'dark' }
          )
        ),
        wrapCompartmentRef.current.of(wordWrap ? EditorView.lineWrapping : []),
        keymap.of([
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...historyKeymap,
          ...searchKeymap,
          indentWithTab,
          {
            key: 'Mod-s',
            run: () => {
              onSaveRef.current();
              return true;
            },
          },
          {
            key: 'Mod-Enter',
            run: () => {
              onRunRef.current();
              return true;
            },
          },
        ]),
        EditorView.updateListener.of((update) => {
          if (update.focusChanged && update.view.hasFocus) {
            onFocusRef.current();
          }
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: host });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Mount once per panelKey to keep undo history intact across layout shifts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panelKey]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: themeCompartmentRef.current.reconfigure(
        EditorView.theme(
          {
            '&': { fontSize: `${fontSize}px`, height: '100%' },
          },
          { dark: theme === 'dark' }
        )
      ),
    });
  }, [theme, fontSize]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: wrapCompartmentRef.current.reconfigure(wordWrap ? EditorView.lineWrapping : []),
    });
  }, [wordWrap]);

  async function handleFormat() {
    if (formatting) return;
    setFormatting(true);
    onActivity(`Formatting ${label}...`);
    try {
      const current = viewRef.current ? viewRef.current.state.doc.toString() : value;
      const formatted = await formatCode(panelKey, current);
      if (formatted !== current) {
        onChange(formatted);
      }
      onActivity(`Formatted ${label}`);
    } catch {
      onActivity(`Unable to format ${label}`);
    } finally {
      setFormatting(false);
    }
  }

  return (
    <section
      aria-label={`${label} editor`}
      className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-surface-1)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      <div
        className="flex h-11 md:h-9 shrink-0 items-center justify-between px-3 select-none"
        style={{
          backgroundColor: 'var(--bg-surface-2)',
          borderBottom: isCollapsed ? 'none' : '1px solid var(--border-subtle)',
          borderLeft: isFocused ? '2px solid var(--accent)' : '2px solid transparent',
        }}
      >
        <div className="flex items-center gap-2">
          {isCollapsed && onExpandCollapsed ? (
            <button
              type="button"
              onClick={onExpandCollapsed}
              className="text-[12px] font-medium tracking-[0.02em] hover:underline"
              style={{ color: 'var(--text-primary)' }}
            >
              {label} (Collapsed - Click to open)
            </button>
          ) : (
            <span
              className="text-[12px] font-medium tracking-[0.02em]"
              style={{ color: isFocused ? 'var(--text-primary)' : 'var(--text-secondary)' }}
            >
              {label}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {syntaxError && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setErrorOpen((prev) => !prev)}
                aria-label={`${label} syntax error details`}
                aria-expanded={errorOpen}
                className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)]"
                style={{ color: 'var(--status-error)' }}
              >
                <AlertCircle width={15} height={15} />
              </button>
              {errorOpen && (
                <div
                  role="alert"
                  className="absolute right-0 top-8 z-30 w-72 rounded-[8px] p-3 text-[12px]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--status-error)',
                    boxShadow: 'var(--shadow-level-1)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <div className="mb-1 font-medium" style={{ color: 'var(--status-error)' }}>
                    Syntax Error{syntaxError.line ? ` (Line ${syntaxError.line})` : ''}
                  </div>
                  <p className="break-words leading-[1.4]" style={{ color: 'var(--text-secondary)' }}>
                    {syntaxError.message}
                  </p>
                </div>
              )}
            </div>
          )}

          {!isCollapsed && (
            <button
              type="button"
              onClick={handleFormat}
              disabled={formatting}
              title={`Format ${label} with Prettier`}
              className="ui-transition inline-flex h-7 items-center gap-1 rounded-[4px] px-2 text-[12px] font-medium hover:bg-[var(--bg-surface-3)] disabled:opacity-45"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Sparkles width={13} height={13} />
              <span>{formatting ? 'Formatting...' : 'Format'}</span>
            </button>
          )}

          {!isCollapsed && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen (Esc)' : `Fullscreen ${label}`}
              aria-label={isFullscreen ? `Exit Fullscreen ${label}` : `Fullscreen ${label}`}
              className="ui-transition inline-flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {isFullscreen ? <Minimize2 width={14} height={14} /> : <Maximize2 width={14} height={14} />}
            </button>
          )}
        </div>
      </div>

      <div
        ref={hostRef}
        className={`cm-host flex-1 min-h-0 ${isCollapsed ? 'hidden' : 'block'}`}
      />
    </section>
  );
}
