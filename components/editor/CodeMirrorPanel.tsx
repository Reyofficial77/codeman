'use client';

import React, { useEffect, useRef } from 'react';
import { Compartment, EditorState, Prec } from '@codemirror/state';
import {
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import {
  acceptCompletion,
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  closeCompletion,
  completionStatus,
  pickedCompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from '@codemirror/autocomplete';
import { searchKeymap } from '@codemirror/search';
import { bracketMatching, syntaxHighlighting, syntaxTree } from '@codemirror/language';
import { html as htmlLang, htmlCompletionSource } from '@codemirror/lang-html';
import { css as cssLang, cssLanguage } from '@codemirror/lang-css';
import { javascript as jsLang } from '@codemirror/lang-javascript';
import { python as pythonLang } from '@codemirror/lang-python';
import { java as javaLang } from '@codemirror/lang-java';
import { cpp as cppLang } from '@codemirror/lang-cpp';
import { go as goLang } from '@codemirror/lang-go';
import { rust as rustLang } from '@codemirror/lang-rust';
import { php as phpLang } from '@codemirror/lang-php';
import {
  getCodeCompletionLabels,
  getCodeCompletions,
  type CodeCompletionItem,
} from '@/lib/code-completions';
import {
  expandCssAtCursor,
  expandHtmlAtCursor,
  getCssCompletions,
  getDocumentWordCompletions,
  getHtmlCompletions,
  type MarkupSuggestion,
} from '@/lib/emmet';
import { cmHighlightStyle } from '@/lib/syntax-highlight';
import type { EditorLanguage, ThemeMode } from '@/lib/types';

interface CodeMirrorPanelProps {
  language: EditorLanguage;
  value: string;
  onChange: (nextValue: string) => void;
  theme: ThemeMode;
  wordWrap: boolean;
  fontSize: number;
  isVisible: boolean;
  onFocusPanel: () => void;
  onSaveShortcut: () => void;
  onRunShortcut: () => void;
}

function toCodeMirrorCompletions(items: MarkupSuggestion[]): Completion[] {
  return items.map((item) => ({
    label: item.label,
    detail: item.detail,
    type: item.type,
    boost: item.boost,
    apply: (view, completion) => {
      view.dispatch({
        changes: { from: item.from, to: item.to, insert: item.insertText },
        selection: { anchor: item.from + item.cursorOffset },
        annotations: pickedCompletion.of(completion),
        scrollIntoView: true,
      });
    },
  }));
}

function toCodeMirrorCodeCompletions(items: CodeCompletionItem[]): Completion[] {
  return items.map((item) => ({
    label: item.label,
    detail: item.detail,
    type: item.type,
    boost: item.boost,
    apply: (view, completion) => {
      view.dispatch({
        changes: { from: item.from, to: item.to, insert: item.insertText },
        selection: { anchor: item.from + item.cursorOffset },
        annotations: pickedCompletion.of(completion),
        scrollIntoView: true,
      });
    },
  }));
}

function createCodeCompletionSource(language: EditorLanguage) {
  return (context: CompletionContext): CompletionResult | null => {
    if (!context.explicit) {
      const node = syntaxTree(context.state).resolveInner(context.pos, -1);
      if (/Comment|String/i.test(node.name)) {
        return null;
      }
    }

    const line = context.state.doc.lineAt(context.pos);
    const col = context.pos - line.from;
    const result = getCodeCompletions(language, line.text, col, line.from);
    if (!result) return null;

    return {
      from: result.from,
      filter: result.filter,
      options: toCodeMirrorCodeCompletions(result.options),
    };
  };
}

function createEditorTheme(fontSize: number, theme: ThemeMode) {
  return EditorView.theme(
    {
      '&': { fontSize: `${fontSize}px`, height: '100%' },
      '.cm-lineNumbers .cm-gutterElement': {
        minWidth: '44px',
        padding: '0 10px',
        textAlign: 'center',
      },
    },
    { dark: theme === 'dark' }
  );
}

function htmlMarkupCompletionSource(context: CompletionContext): CompletionResult | null {
  const line = context.state.doc.lineAt(context.pos);
  const col = context.pos - line.from;
  const htmlResult = getHtmlCompletions(line.text, col, line.from);
  const docText = context.state.doc.toString();

  if (htmlResult) {
    if (!htmlResult.filter) {
      return {
        from: htmlResult.from,
        filter: false,
        options: toCodeMirrorCompletions(htmlResult.options),
      };
    }

    const excludeSet = new Set(
      htmlResult.options.map((item) => item.label.replace(/[<>]/g, '').toLowerCase())
    );
    const wordResult = getDocumentWordCompletions(docText, context.pos, excludeSet);
    const merged =
      wordResult && wordResult.from === htmlResult.from
        ? [...htmlResult.options, ...wordResult.options]
        : htmlResult.options;

    return {
      from: htmlResult.from,
      filter: true,
      options: toCodeMirrorCompletions(merged),
    };
  }

  const builtIn = htmlCompletionSource(context);
  if (builtIn) return builtIn;

  const wordResult = getDocumentWordCompletions(docText, context.pos);
  if (!wordResult) return null;
  return {
    from: wordResult.from,
    filter: wordResult.filter,
    options: toCodeMirrorCompletions(wordResult.options),
  };
}

function createDocumentWordCompletionSource(language: EditorLanguage) {
  const excludedLabels = getCodeCompletionLabels(language);
  return (context: CompletionContext): CompletionResult | null => {
    const docText = context.state.doc.toString();
    const wordResult = getDocumentWordCompletions(
      docText,
      context.pos,
      excludedLabels.size > 0 ? excludedLabels : undefined
    );
    if (!wordResult) return null;
    return {
      from: wordResult.from,
      filter: wordResult.filter,
      options: toCodeMirrorCompletions(wordResult.options),
    };
  };
}

function cssEmmetCompletionSource(context: CompletionContext): CompletionResult | null {
  const line = context.state.doc.lineAt(context.pos);
  const col = context.pos - line.from;
  const result = getCssCompletions(line.text, col, line.from);
  if (!result) return null;
  return {
    from: result.from,
    filter: result.filter,
    options: toCodeMirrorCompletions(result.options),
  };
}

export async function formatCode(language: EditorLanguage, code: string): Promise<string> {
  const prettier = await import('prettier/standalone');
  if (language === 'html') {
    const htmlPlugin = await import('prettier/plugins/html');
    return prettier.format(code, {
      parser: 'html',
      plugins: [htmlPlugin.default],
      tabWidth: 2,
    });
  }
  if (language === 'css') {
    const postcssPlugin = await import('prettier/plugins/postcss');
    return prettier.format(code, {
      parser: 'css',
      plugins: [postcssPlugin.default],
      tabWidth: 2,
    });
  }
  if (language === 'typescript') {
    const tsPlugin = await import('prettier/plugins/typescript');
    const estreePlugin = await import('prettier/plugins/estree');
    return prettier.format(code, {
      parser: 'typescript',
      plugins: [tsPlugin.default, estreePlugin.default],
      tabWidth: 2,
    });
  }
  if (language === 'js' || language === 'nodejs') {
    const babelPlugin = await import('prettier/plugins/babel');
    const estreePlugin = await import('prettier/plugins/estree');
    return prettier.format(code, {
      parser: 'babel',
      plugins: [babelPlugin.default, estreePlugin.default],
      tabWidth: 2,
    });
  }
  return code;
}

function createLanguageExtension(language: EditorLanguage) {
  const docWords = EditorState.languageData.of(() => [
    { autocomplete: createDocumentWordCompletionSource(language) },
  ]);
  const codeCompletions = EditorState.languageData.of(() => [
    { autocomplete: createCodeCompletionSource(language) },
  ]);
  switch (language) {
    case 'html':
      return htmlLang();
    case 'css':
      return [
        cssLang(),
        cssLanguage.data.of({ autocomplete: cssEmmetCompletionSource }),
        docWords,
      ];
    case 'js':
    case 'nodejs':
      return [jsLang(), codeCompletions, docWords];
    case 'typescript':
      return [jsLang({ typescript: true }), codeCompletions, docWords];
    case 'python':
      return [pythonLang(), codeCompletions, docWords];
    case 'java':
      return [javaLang(), codeCompletions, docWords];
    case 'cpp':
    case 'c':
      return [cppLang(), codeCompletions, docWords];
    case 'go':
      return [goLang(), codeCompletions, docWords];
    case 'rust':
      return [rustLang(), codeCompletions, docWords];
    case 'php':
      return [phpLang(), codeCompletions, docWords];
  }
}

export function CodeMirrorPanel({
  language,
  value,
  onChange,
  theme,
  wordWrap,
  fontSize,
  isVisible,
  onFocusPanel,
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

  onChangeRef.current = onChange;
  onFocusRef.current = onFocusPanel;
  onSaveRef.current = onSaveShortcut;
  onRunRef.current = onRunShortcut;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const langExt = createLanguageExtension(language);

    const completionExt =
      language === 'html'
        ? autocompletion({
            override: [htmlMarkupCompletionSource],
            activateOnTyping: true,
          })
        : autocompletion({ activateOnTyping: true });

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        bracketMatching(),
        closeBrackets(),
        completionExt,
        EditorState.tabSize.of(2),
        syntaxHighlighting(cmHighlightStyle),
        langExt,
        themeCompartmentRef.current.of(createEditorTheme(fontSize, theme)),
        wrapCompartmentRef.current.of(wordWrap ? EditorView.lineWrapping : []),
        Prec.high(
          keymap.of([
            {
              key: 'Tab',
              run: (view) => {
                const sel = view.state.selection.main;
                if (!sel.empty) return false;
                if (language === 'html' || language === 'css') {
                  const line = view.state.doc.lineAt(sel.head);
                  const col = sel.head - line.from;
                  const exp =
                    language === 'html'
                      ? expandHtmlAtCursor(line.text, col, line.from)
                      : expandCssAtCursor(line.text, col, line.from);
                  if (exp) {
                    closeCompletion(view);
                    view.dispatch({
                      changes: { from: exp.from, to: exp.to, insert: exp.text },
                      selection: { anchor: exp.from + exp.cursorOffset },
                      scrollIntoView: true,
                    });
                    return true;
                  }
                }
                if (completionStatus(view.state) === 'active') {
                  return acceptCompletion(view);
                }
                return false;
              },
            },
          ])
        ),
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
    // Mount once per language to preserve undo history across tab and layout shifts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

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
      effects: themeCompartmentRef.current.reconfigure(createEditorTheme(fontSize, theme)),
    });
  }, [theme, fontSize]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: wrapCompartmentRef.current.reconfigure(wordWrap ? EditorView.lineWrapping : []),
    });
  }, [wordWrap]);

  useEffect(() => {
    if (isVisible) {
      viewRef.current?.requestMeasure();
    }
  }, [isVisible]);

  return (
    <div
      ref={hostRef}
      className="cm-host h-full w-full min-h-0 min-w-0 flex-1"
      aria-label={`${language.toUpperCase()} code editor`}
    />
  );
}
