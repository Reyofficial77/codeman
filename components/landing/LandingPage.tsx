'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Minus, Moon, Plus, Sun } from 'lucide-react';
import { STARTER_CSS, STARTER_HTML, STARTER_JS } from '@/lib/defaults';
import { tokenizeCode } from '@/lib/syntax-highlight';
import type { PanelKey, PublicUser, ThemeMode } from '@/lib/types';
import { BrandMark } from '../ui/BrandMark';
import { LanguageIcon } from '../ui/LanguageIcons';

const SETTINGS_KEY = 'codeman:settings';

const PREVIEW_TABS: ReadonlyArray<{ key: PanelKey; label: string; snippet: string }> = [
  { key: 'html', label: 'HTML', snippet: STARTER_HTML },
  {
    key: 'css',
    label: 'CSS',
    snippet: STARTER_CSS.split('\n').slice(0, 14).join('\n'),
  },
  { key: 'js', label: 'JS', snippet: STARTER_JS },
];

const CORE_CAPABILITIES = [
  {
    title: 'Single-Pane Tabbed CodeMirror 6',
    description:
      'Switch between HTML, CSS, and JS tabs with official language icons, Prettier formatting, and preserved undo history.',
  },
  {
    title: 'Isolated Sandboxed Live Preview',
    description:
      'Your code executes inside an opaque iframe sandbox without access to parent cookies or storage, backed by a 5-second loop guard.',
  },
  {
    title: 'Permanent Share Links & Embeds',
    description:
      'Save anonymously to get a permanent codeman.web.id/s/{id} URL, raw .html/.css/.js endpoints, and responsive embed snippets.',
  },
  {
    title: 'Optional Accounts & Workspace Controls',
    description:
      'Sign in with GitHub, Google, Discord, or Email & Password to organize saved pens, edit titles inline, and claim browser pens.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Write in the tabbed editor',
    body: 'Open /editor to write HTML, CSS, and JavaScript in one focused workspace with syntax highlighting, auto-close brackets, and Prettier.',
  },
  {
    step: '02',
    title: 'Verify in the live sandbox',
    body: 'Preview updates automatically after an 800 ms pause or manually via Ctrl+Enter, catching runtime errors in a clean bottom strip.',
  },
  {
    step: '03',
    title: 'Save, share, or embed',
    body: 'Generate a permanent URL immediately without logging in, or connect an account to manage your collection in the dashboard.',
  },
];

const SHORTCUTS = [
  { keys: 'Tab', action: 'Expand Emmet (ul>li*4>a, div.box) or close <tag' },
  { keys: 'Ctrl + S', action: 'Save pen or create a permanent URL' },
  { keys: 'Ctrl + Enter', action: 'Rebuild live preview immediately' },
  { keys: 'Alt + 1 / 2 / 3', action: 'Switch between HTML, CSS, and JS tabs' },
  { keys: 'Esc', action: 'Exit fullscreen editor or close dialogs' },
];

const URL_OPTIONS = [
  { param: '/editor?layout=right', effect: 'Place the editor pane on the right side' },
  { param: '/editor?layout=top', effect: 'Stack editor above the live preview' },
  { param: '/editor?tab=css', effect: 'Open directly on the CSS or JS tab' },
  { param: '/s/{id}.html | .css | .js', effect: 'Fetch raw panel source (noindex)' },
];

const FAQS = [
  {
    q: 'Do I need an account to save and share code?',
    a: 'No. Saving works anonymously and stores an owner key in your browser so you can keep updating your pen. You can sign in later with GitHub, Google, Discord, or Email & Password to claim those pens into your dashboard.',
  },
  {
    q: 'How is user code isolated in the live preview?',
    a: 'Every preview renders inside an iframe configured with sandbox="allow-scripts" and no allow-same-origin or allow-modals flags. A 5-second loop guard interrupts synchronous infinite loops before the browser tab hangs.',
  },
  {
    q: 'How can I embed a CodeMan pen on another website?',
    a: 'After saving a pen, open the Share modal and switch to the Embed tab. Configure the default tab and height (150 to 1200 px), then copy the progressive embed snippet.',
  },
  {
    q: 'Are there usage limits or paid tiers?',
    a: 'CodeMan is free and MIT-licensed. Each pen supports up to 1,000,000 total characters across HTML, CSS, and JS, with a 30 pens/hour creation rate limit per IP.',
  },
];

export function LandingPage({ user }: { user: PublicUser | null }) {
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [activePreviewTab, setActivePreviewTab] = useState<PanelKey>('html');
  const [demoCount, setDemoCount] = useState<number>(0);

  useEffect(() => {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') {
      setTheme(attr);
    }
  }, []);

  function toggleTheme() {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...parsed, theme: next }));
    } catch {
      // Ignore storage error.
    }
  }

  const activeSnippet =
    PREVIEW_TABS.find((t) => t.key === activePreviewTab)?.snippet ?? STARTER_HTML;
  const highlightedTokens = useMemo(
    () => tokenizeCode(activePreviewTab, activeSnippet),
    [activePreviewTab, activeSnippet]
  );

  return (
    <div
      className="min-h-dvh flex flex-col"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      {/* Top Navigation */}
      <header
        className="sticky top-0 z-30 h-14 w-full"
        style={{
          backgroundColor: 'var(--bg-surface-1)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div className="mx-auto flex h-full max-w-[1120px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="shrink-0 rounded-[4px] py-1">
            <BrandMark />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-[13px] font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            <a href="#features" className="hover:text-[var(--text-primary)]">
              Features
            </a>
            <a href="#workflow" className="hover:text-[var(--text-primary)]">
              How It Works
            </a>
            <a href="#shortcuts" className="hover:text-[var(--text-primary)]">
              Shortcuts
            </a>
            <a href="#faq" className="hover:text-[var(--text-primary)]">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="ui-transition inline-flex h-10 w-10 md:h-9 md:w-9 items-center justify-center rounded-[6px] hover:bg-[var(--bg-surface-3)]"
              style={{
                backgroundColor: 'var(--bg-surface-2)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {theme === 'dark' ? <Sun width={16} height={16} /> : <Moon width={16} height={16} />}
            </button>

            <Link
              href="/dashboard"
              className="ui-transition hidden sm:inline-flex h-9 items-center rounded-[6px] px-3 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
              style={{
                backgroundColor: 'var(--bg-surface-2)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              Dashboard
            </Link>

            {!user && (
              <Link
                href="/login"
                className="ui-transition hidden sm:inline-flex h-9 items-center rounded-[6px] px-3 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
                style={{
                  backgroundColor: 'var(--bg-surface-2)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                Sign In
              </Link>
            )}

            <Link
              href="/editor"
              className="ui-transition inline-flex h-10 md:h-9 items-center gap-1.5 rounded-[6px] px-3.5 text-[13px] font-medium"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-on-solid)',
              }}
            >
              <span>Open Editor</span>
              <ArrowRight width={14} height={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-[1120px] px-4 pt-12 pb-16 sm:px-6 md:pt-16 md:pb-20">
          <div className="max-w-[700px]">
            <h1 className="text-[32px] sm:text-[42px] font-semibold leading-[1.12] tracking-[-0.025em]">
              Write, preview, and share front-end code in seconds.
            </h1>
            <p
              className="mt-4 text-[16px] leading-[1.6]"
              style={{ color: 'var(--text-secondary)' }}
            >
              CodeMan is a browser-based HTML, CSS, and JavaScript workspace built around a clean
              single-pane tabbed editor, an isolated sandboxed preview, and permanent share links
              at codeman.web.id.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/editor"
                className="ui-transition inline-flex h-11 md:h-10 items-center gap-2 rounded-[6px] px-4 text-[13px] font-medium"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-on-solid)',
                }}
              >
                <span>Open Editor</span>
                <ArrowRight width={15} height={15} aria-hidden="true" />
              </Link>
              <Link
                href="/dashboard"
                className="ui-transition inline-flex h-11 md:h-10 items-center rounded-[6px] px-4 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
                style={{
                  backgroundColor: 'var(--bg-surface-2)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                Open Dashboard
              </Link>
              {!user && (
                <Link
                  href="/login"
                  className="ui-transition inline-flex h-11 md:h-10 items-center rounded-[6px] px-4 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
                  style={{
                    backgroundColor: 'var(--bg-surface-2)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>

          {/* Interactive Workspace Showcase */}
          <div
            className="mt-10 overflow-hidden rounded-[10px]"
            style={{
              backgroundColor: 'var(--bg-surface-1)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-2">
              {/* Left: Single-pane tabbed code preview */}
              <div
                className="flex flex-col"
                style={{ borderBottom: '1px solid var(--border-subtle)' }}
              >
                <div
                  role="tablist"
                  aria-label="Preview code languages"
                  className="flex h-10 items-stretch"
                  style={{
                    backgroundColor: 'var(--bg-surface-2)',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  {PREVIEW_TABS.map(({ key, label }) => {
                    const active = activePreviewTab === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActivePreviewTab(key)}
                        className="ui-transition inline-flex items-center gap-2 px-3.5 text-[12px] font-medium"
                        style={{
                          backgroundColor: active ? 'var(--bg-surface-1)' : 'transparent',
                          color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                          borderRight: '1px solid var(--border-subtle)',
                          borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent',
                        }}
                      >
                        <LanguageIcon panel={key} size={15} />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="min-h-[240px] overflow-x-auto p-4 font-mono text-[12.5px] leading-[1.6]">
                  <pre className="m-0 whitespace-pre" style={{ color: 'var(--text-primary)' }}>
                    {highlightedTokens.map((segment, index) =>
                      segment.className ? (
                        <span key={index} className={segment.className}>
                          {segment.text}
                        </span>
                      ) : (
                        <React.Fragment key={index}>{segment.text}</React.Fragment>
                      )
                    )}
                  </pre>
                </div>
              </div>

              {/* Right: Live counter demo */}
              <div
                className="flex flex-col md:border-l"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div
                  className="flex h-10 items-center justify-between px-3.5"
                  style={{
                    backgroundColor: 'var(--bg-surface-2)',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Preview
                  </span>
                  <span
                    className="rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium"
                    style={{
                      backgroundColor: 'var(--bg-surface-3)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    Interactive
                  </span>
                </div>

                <div
                  className="flex flex-1 items-center justify-center p-6"
                  style={{ backgroundColor: 'var(--bg-surface-2)' }}
                >
                  <div
                    className="w-full max-w-[320px] rounded-[8px] p-5"
                    style={{
                      backgroundColor: 'var(--bg-surface-1)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="text-[15px] font-semibold">Interactive Counter</div>
                    <p
                      className="mt-1 text-[13px] leading-[1.5]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Try the buttons below, then launch the full workspace.
                    </p>
                    <div className="mt-4 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setDemoCount((c) => c - 1)}
                        aria-label="Decrease preview count"
                        className="ui-transition inline-flex h-9 w-9 items-center justify-center rounded-[6px]"
                        style={{
                          backgroundColor: 'var(--accent)',
                          color: 'var(--accent-on-solid)',
                        }}
                      >
                        <Minus width={15} height={15} />
                      </button>
                      <span className="min-w-[32px] text-center text-[15px] font-semibold tabular-nums">
                        {demoCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDemoCount((c) => c + 1)}
                        aria-label="Increase preview count"
                        className="ui-transition inline-flex h-9 w-9 items-center justify-center rounded-[6px]"
                        style={{
                          backgroundColor: 'var(--accent)',
                          color: 'var(--accent-on-solid)',
                        }}
                      >
                        <Plus width={15} height={15} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Hairline 2x2 Capabilities Matrix */}
        <section
          id="features"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
          className="mx-auto max-w-[1120px] px-4 py-16 sm:px-6"
        >
          <h2 className="text-[22px] font-semibold tracking-[-0.015em]">
            Focused tools for front-end prototyping
          </h2>
          <p className="mt-2 max-w-[600px] text-[14px]" style={{ color: 'var(--text-secondary)' }}>
            Everything stays flat, fast, and keyboard-accessible without cluttering the viewport.
          </p>

          <div
            className="mt-8 grid grid-cols-1 md:grid-cols-2 overflow-hidden rounded-[8px]"
            style={{
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-surface-1)',
            }}
          >
            {CORE_CAPABILITIES.map((item, idx) => (
              <div
                key={item.title}
                className="p-6"
                style={{
                  borderTop: idx >= 2 ? '1px solid var(--border-subtle)' : undefined,
                  borderLeft: idx % 2 === 1 ? '1px solid var(--border-subtle)' : undefined,
                }}
              >
                <h3 className="text-[15px] font-semibold">{item.title}</h3>
                <p
                  className="mt-2 text-[14px] leading-[1.55]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: Workflow & Built-in Safeguards (2-Column Split) */}
        <section
          id="workflow"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
          className="mx-auto max-w-[1120px] px-4 py-16 sm:px-6"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <h2 className="text-[22px] font-semibold tracking-[-0.015em]">
                  From blank tab to shareable link
                </h2>
                <p className="mt-2 text-[14px]" style={{ color: 'var(--text-secondary)' }}>
                  No project scaffolding or build pipeline required before testing an idea.
                </p>
              </div>

              <div className="space-y-4">
                {WORKFLOW_STEPS.map((item) => (
                  <div
                    key={item.step}
                    className="flex gap-4 rounded-[8px] p-4"
                    style={{
                      backgroundColor: 'var(--bg-surface-1)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <span
                      className="font-mono text-[13px] font-medium tabular-nums shrink-0"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {item.step}
                    </span>
                    <div>
                      <h3 className="text-[14px] font-semibold">{item.title}</h3>
                      <p
                        className="mt-1 text-[13px] leading-[1.55]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {item.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div
                className="rounded-[8px] p-6"
                style={{
                  backgroundColor: 'var(--bg-surface-1)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <h3 className="text-[16px] font-semibold">Built-in Safeguards & Limits</h3>
                <p className="mt-1.5 text-[13px]" style={{ color: 'var(--text-secondary)' }}>
                  Technical guarantees active across the editor and preview engine.
                </p>

                <dl className="mt-5 space-y-3 text-[13px]">
                  {[
                    ['Preview sandbox', 'allow-scripts only (opaque origin)'],
                    ['Loop protection', '5s synchronous loop watchdog'],
                    ['Pen size limit', '1,000,000 total characters'],
                    ['Title limit', '100 characters max'],
                    ['Save rate limit', '30 new pens per hour per IP'],
                    ['License', 'MIT open source'],
                  ].map(([k, v]) => (
                    <div
                      key={k}
                      className="flex items-baseline justify-between gap-4 pb-2.5"
                      style={{ borderBottom: '1px solid var(--border-subtle)' }}
                    >
                      <dt style={{ color: 'var(--text-secondary)' }}>{k}</dt>
                      <dd className="text-right font-medium tabular-nums">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Keyboard Shortcuts & URL Parameters */}
        <section
          id="shortcuts"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
          className="mx-auto max-w-[1120px] px-4 py-16 sm:px-6"
        >
          <h2 className="text-[22px] font-semibold tracking-[-0.015em]">
            Keyboard Shortcuts & URL Options
          </h2>
          <p className="mt-2 text-[14px]" style={{ color: 'var(--text-secondary)' }}>
            Navigate tabs, format code, and customize workspace layouts directly from your keyboard
            or query string.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div
              className="rounded-[8px] p-5"
              style={{
                backgroundColor: 'var(--bg-surface-1)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <h3 className="mb-3 text-[14px] font-semibold">Editor Shortcuts</h3>
              <div className="space-y-2.5 text-[13px]">
                {SHORTCUTS.map((row) => (
                  <div
                    key={row.keys}
                    className="flex items-center justify-between gap-4 pb-2"
                    style={{ borderBottom: '1px solid var(--border-subtle)' }}
                  >
                    <kbd
                      className="rounded-[4px] px-2 py-0.5 font-mono text-[12px]"
                      style={{
                        backgroundColor: 'var(--bg-surface-3)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {row.keys}
                    </kbd>
                    <span className="text-right" style={{ color: 'var(--text-secondary)' }}>
                      {row.action}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="rounded-[8px] p-5"
              style={{
                backgroundColor: 'var(--bg-surface-1)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <h3 className="mb-3 text-[14px] font-semibold">URL Parameters & Raw Output</h3>
              <div className="space-y-2.5 text-[13px]">
                {URL_OPTIONS.map((row) => (
                  <div
                    key={row.param}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 pb-2"
                    style={{ borderBottom: '1px solid var(--border-subtle)' }}
                  >
                    <code
                      className="font-mono text-[12px]"
                      style={{ color: 'var(--accent-text)' }}
                    >
                      {row.param}
                    </code>
                    <span className="sm:text-right" style={{ color: 'var(--text-secondary)' }}>
                      {row.effect}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: FAQ */}
        <section
          id="faq"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
          className="mx-auto max-w-[1120px] px-4 py-16 sm:px-6"
        >
          <h2 className="text-[22px] font-semibold tracking-[-0.015em]">
            Frequently Asked Questions
          </h2>

          <div
            className="mt-6 divide-y rounded-[8px]"
            style={{
              backgroundColor: 'var(--bg-surface-1)',
              border: '1px solid var(--border-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {FAQS.map((item) => (
              <details key={item.q} className="group p-5">
                <summary className="cursor-pointer list-none text-[14px] font-semibold flex items-center justify-between gap-4">
                  <span>{item.q}</span>
                  <span
                    className="text-[12px] font-mono"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    +
                  </span>
                </summary>
                <p
                  className="mt-2.5 text-[14px] leading-[1.6]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Closing CTA */}
        <section
          style={{ borderTop: '1px solid var(--border-subtle)' }}
          className="mx-auto max-w-[1120px] px-4 py-14 sm:px-6"
        >
          <div
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[10px] p-6"
            style={{
              backgroundColor: 'var(--bg-surface-1)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div>
              <h2 className="text-[18px] font-semibold">Ready to prototype your next idea?</h2>
              <p className="mt-1 text-[14px]" style={{ color: 'var(--text-secondary)' }}>
                Launch the tabbed editor immediately, with no signup required.
              </p>
            </div>
            <Link
              href="/editor"
              className="ui-transition inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[6px] px-4 text-[13px] font-medium"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-on-solid)',
              }}
            >
              <span>Open Editor</span>
              <ArrowRight width={14} height={14} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <footer
        style={{
          backgroundColor: 'var(--bg-surface-1)',
          borderTop: '1px solid var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
        className="py-8"
      >
        <div className="mx-auto flex max-w-[1120px] flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-4 sm:px-6 text-[13px]">
          <div className="flex items-center gap-3">
            <BrandMark />
            <span>MIT License</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link href="/editor" className="hover:text-[var(--text-primary)]">
              Editor
            </Link>
            <Link href="/login" className="hover:text-[var(--text-primary)]">
              Sign In
            </Link>
            <Link href="/dashboard" className="hover:text-[var(--text-primary)]">
              Dashboard
            </Link>
            <a
              href="https://github.com/Reyofficial77/codeman"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--text-primary)]"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
