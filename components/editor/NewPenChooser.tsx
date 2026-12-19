'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Moon, Sun, Terminal } from 'lucide-react';
import { BACKEND_LANGUAGES } from '@/lib/languages';
import type { BackendLanguage, PublicUser, ThemeMode } from '@/lib/types';
import { BrandMark } from '../ui/BrandMark';
import { LanguageIcon } from '../ui/LanguageIcons';
import { Modal } from '../ui/Modal';

const SETTINGS_KEY = 'codeman:settings';

interface NewPenChooserContentProps {
  onSelectFrontend: () => void;
  onSelectBackend: (language: BackendLanguage) => void;
}

export function NewPenChooserContent({
  onSelectFrontend,
  onSelectBackend,
}: NewPenChooserContentProps) {
  return (
    <div className="space-y-4">
      {/* Frontend Option */}
      <button
        type="button"
        onClick={onSelectFrontend}
        className="ui-transition group flex w-full flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[8px] p-4 text-left hover:bg-[var(--bg-surface-3)]"
        style={{
          backgroundColor: 'var(--bg-surface-2)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1">
              <LanguageIcon panel="html" size={16} />
              <LanguageIcon panel="css" size={16} />
              <LanguageIcon panel="js" size={16} />
            </span>
            <span className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              Frontend
            </span>
            <span
              className="rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--bg-surface-3)',
                color: 'var(--text-muted)',
              }}
            >
              HTML / CSS / JS
            </span>
          </div>
          <p className="mt-1.5 text-[13px] leading-[1.45]" style={{ color: 'var(--text-secondary)' }}>
            Tabbed editor with live isolated browser preview, Emmet, and Prettier formatting.
          </p>
        </div>

        <span
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[6px] px-3.5 text-[13px] font-medium"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-on-solid)',
          }}
        >
          <span>Open Frontend</span>
          <ArrowRight width={14} height={14} aria-hidden="true" />
        </span>
      </button>

      {/* Backend Option */}
      <div
        className="rounded-[8px] p-4"
        style={{
          backgroundColor: 'var(--bg-surface-2)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal width={16} height={16} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
            <h3 className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              Backend
            </h3>
            <span
              className="rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--bg-surface-3)',
                color: 'var(--text-muted)',
              }}
            >
              {BACKEND_LANGUAGES.length} languages
            </span>
          </div>
        </div>
        <p className="mt-1 text-[13px] leading-[1.45]" style={{ color: 'var(--text-secondary)' }}>
          Pick a runtime to write, execute via sandbox, and share output with stdin support.
        </p>

        <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {BACKEND_LANGUAGES.map((spec) => (
            <button
              key={spec.id}
              type="button"
              onClick={() => onSelectBackend(spec.id)}
              className="ui-transition flex items-center gap-2.5 rounded-[6px] px-3 py-2.5 text-left hover:bg-[var(--bg-surface-3)] hover:border-[var(--border-strong)]"
              style={{
                backgroundColor: 'var(--bg-surface-1)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <LanguageIcon panel={spec.id} size={20} />
              <div className="min-w-0">
                <div
                  className="truncate text-[13px] font-semibold leading-[1.25]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {spec.label}
                </div>
                <div
                  className="truncate text-[11px] leading-[1.3]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {spec.runtimeLabel}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function NewPenChooserModal({
  open,
  onClose,
  onSelectFrontend,
  onSelectBackend,
}: {
  open: boolean;
  onClose: () => void;
  onSelectFrontend: () => void;
  onSelectBackend: (language: BackendLanguage) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Create New Pen" maxWidth="680px">
      <NewPenChooserContent
        onSelectFrontend={() => {
          onClose();
          onSelectFrontend();
        }}
        onSelectBackend={(lang) => {
          onClose();
          onSelectBackend(lang);
        }}
      />
    </Modal>
  );
}

export function NewPenChooserPage({ user }: { user: PublicUser | null }) {
  const router = useRouter();
  const [theme, setTheme] = useState<ThemeMode>('dark');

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

  return (
    <div
      className="flex min-h-dvh flex-col"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <header
        className="flex h-14 shrink-0 items-center justify-between gap-4 px-4 sm:px-6"
        style={{
          backgroundColor: 'var(--bg-surface-1)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <Link href="/" className="shrink-0 rounded-[4px] py-1">
          <BrandMark />
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="ui-transition inline-flex h-9 w-9 items-center justify-center rounded-[6px] hover:bg-[var(--bg-surface-3)]"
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
            className="ui-transition inline-flex h-9 items-center rounded-[6px] px-3 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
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
              className="ui-transition inline-flex h-9 items-center rounded-[6px] px-3 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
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
      </header>

      <main className="mx-auto flex w-full max-w-[740px] flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <div
          className="rounded-[10px] p-5 sm:p-6"
          style={{
            backgroundColor: 'var(--bg-surface-1)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="mb-5">
            <h1 className="text-[24px] sm:text-[28px] font-semibold leading-[1.2] tracking-[-0.02em]">
              Create a new pen
            </h1>
            <p className="mt-1.5 text-[14px]" style={{ color: 'var(--text-secondary)' }}>
              Choose Frontend for HTML, CSS, and JavaScript, or Backend for compiled and scripted languages.
            </p>
          </div>

          <NewPenChooserContent
            onSelectFrontend={() => router.push('/editor?type=frontend')}
            onSelectBackend={(language) => router.push(`/editor?type=backend&lang=${language}`)}
          />
        </div>
      </main>
    </div>
  );
}
