'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  LayoutGrid,
  LayoutPanelLeft,
  LayoutPanelTop,
  PanelRight,
  Play,
  Plus,
  Save,
  Settings,
  Share2,
} from 'lucide-react';
import type { LayoutPreset, PenKind, PublicUser } from '@/lib/types';
import { MAX_TITLE_LENGTH } from '@/lib/validation';
import { BrandMark } from '../ui/BrandMark';

export type SaveStatus = 'unsaved' | 'saving' | 'saved' | 'error';

interface TopBarProps {
  title: string;
  onTitleChange: (title: string) => void;
  kind: PenKind;
  onNewPen: () => void;
  saveStatus: SaveStatus;
  onSave: () => void;
  saveDisabled: boolean;
  onRun: () => void;
  isRunning?: boolean;
  autoUpdate: boolean;
  canShare: boolean;
  onOpenShare: () => void;
  onOpenSettings: () => void;
  layout: LayoutPreset;
  onLayoutChange: (layout: LayoutPreset) => void;
  user: PublicUser | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  hasClaimablePens: boolean;
  onClaimPens: () => void;
}

export function TopBar({
  title,
  onTitleChange,
  kind,
  onNewPen,
  saveStatus,
  onSave,
  saveDisabled,
  onRun,
  isRunning = false,
  autoUpdate,
  canShare,
  onOpenShare,
  onOpenSettings,
  layout,
  onLayoutChange,
  user,
  onOpenAuth,
  onSignOut,
  hasClaimablePens,
  onClaimPens,
}: TopBarProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDraftTitle(title);
  }, [title]);

  useEffect(() => {
    if (!accountOpen) return;
    function onDocClick(event: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setAccountOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [accountOpen]);

  function commitTitle() {
    const trimmed = draftTitle.trim();
    if (trimmed.length > MAX_TITLE_LENGTH) {
      setTitleError(`Title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
      return;
    }
    setTitleError(null);
    setEditingTitle(false);
    onTitleChange(trimmed || 'Untitled');
  }

  const userInitial =
    (user?.name || user?.email || 'U').trim().charAt(0).toUpperCase();

  return (
    <header
      className="flex h-[52px] md:h-12 shrink-0 items-center justify-between gap-2 px-3"
      style={{
        backgroundColor: 'var(--bg-surface-1)',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <Link href="/" title="Back to CodeMan Home" className="shrink-0 rounded-[4px] py-1">
          <BrandMark compact={false} />
        </Link>

        <div className="relative min-w-0 max-w-[180px] sm:max-w-[240px]">
          {editingTitle ? (
            <div>
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => {
                  const next = e.target.value;
                  setDraftTitle(next);
                  if (next.trim().length > MAX_TITLE_LENGTH) {
                    setTitleError(`Title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
                  } else {
                    setTitleError(null);
                  }
                }}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitTitle();
                  if (e.key === 'Escape') {
                    setDraftTitle(title);
                    setTitleError(null);
                    setEditingTitle(false);
                  }
                }}
                autoFocus
                aria-label="Pen title"
                className="h-7 w-full rounded-[6px] px-2 text-[13px] font-medium"
                style={{
                  backgroundColor: 'var(--bg-surface-2)',
                  color: 'var(--text-primary)',
                  border: `1px solid ${titleError ? 'var(--status-error)' : 'var(--border-strong)'}`,
                }}
              />
              {titleError && (
                <div
                  role="alert"
                  className="absolute left-0 top-8 z-30 w-64 rounded-[6px] px-2.5 py-1.5 text-[12px]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--status-error)',
                    color: 'var(--status-error)',
                    boxShadow: 'var(--shadow-level-1)',
                  }}
                >
                  {titleError}
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditingTitle(true)}
              title="Rename pen"
              className="ui-transition truncate rounded-[6px] px-2 py-1 text-left text-[13px] font-medium hover:bg-[var(--bg-surface-2)]"
              style={{ color: 'var(--text-primary)' }}
            >
              {title}
            </button>
          )}
        </div>

        <span className="hidden sm:inline-flex items-center gap-1.5 text-[12px]">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{
              backgroundColor:
                saveStatus === 'saved'
                  ? 'var(--status-success)'
                  : saveStatus === 'error'
                    ? 'var(--status-error)'
                    : saveStatus === 'saving'
                      ? 'var(--accent-text)'
                      : 'var(--text-muted)',
            }}
          />
          {saveStatus === 'error' ? (
            <button
              type="button"
              onClick={onSave}
              className="underline-offset-2 hover:underline"
              style={{ color: 'var(--status-error)' }}
            >
              Save failed - Retry
            </button>
          ) : (
            <span style={{ color: 'var(--text-muted)' }}>
              {saveStatus === 'saving'
                ? 'Saving...'
                : saveStatus === 'saved'
                  ? 'Saved'
                  : 'Unsaved'}
            </span>
          )}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <div
          className="hidden md:flex items-center rounded-[6px] p-0.5"
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            border: '1px solid var(--border-subtle)',
          }}
          role="group"
          aria-label="Editor layout"
        >
          {(
            [
              { key: 'left', label: 'Editors Left', Icon: LayoutPanelLeft },
              { key: 'top', label: 'Editors Top', Icon: LayoutPanelTop },
              { key: 'right', label: 'Editors Right', Icon: PanelRight },
            ] as const
          ).map(({ key, label, Icon }) => {
            const active = layout === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onLayoutChange(key)}
                title={label}
                aria-label={label}
                aria-pressed={active}
                className="ui-transition inline-flex h-7 w-7 items-center justify-center rounded-[4px]"
                style={{
                  backgroundColor: active ? 'var(--bg-surface-3)' : 'transparent',
                  color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                <Icon width={15} height={15} />
              </button>
            );
          })}
        </div>

        <Link
          href="/dashboard"
          title="Dashboard — Manage your pens"
          aria-label="Dashboard"
          className="ui-transition inline-flex h-9 md:h-8 items-center gap-1.5 rounded-[6px] px-2.5 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <LayoutGrid width={15} height={15} />
          <span className="hidden xl:inline">Dashboard</span>
        </Link>

        <button
          type="button"
          onClick={onNewPen}
          title="Create new pen"
          aria-label="New pen"
          className="ui-transition inline-flex h-9 md:h-8 items-center gap-1 rounded-[6px] px-2.5 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <Plus width={15} height={15} />
          <span className="hidden lg:inline">New</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings"
          aria-label="Settings"
          className="ui-transition inline-flex h-9 md:h-8 items-center gap-1.5 rounded-[6px] px-2.5 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <Settings width={15} height={15} />
          <span className="hidden xl:inline">Settings</span>
        </button>

        <button
          type="button"
          onClick={onOpenShare}
          disabled={!canShare}
          title={canShare ? 'Share & Embed' : 'Save this pen first to share'}
          aria-label="Share"
          className="ui-transition inline-flex h-9 md:h-8 items-center gap-1.5 rounded-[6px] px-2.5 text-[13px] font-medium hover:bg-[var(--bg-surface-3)] disabled:opacity-45 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <Share2 width={15} height={15} />
          <span className="hidden xl:inline">Share</span>
        </button>

        <button
          type="button"
          onClick={onRun}
          disabled={isRunning}
          title={kind === 'backend' ? 'Run code (Ctrl+Enter)' : 'Run preview (Ctrl+Enter)'}
          aria-label={kind === 'backend' ? 'Run code' : 'Run preview'}
          className="ui-transition inline-flex h-9 md:h-8 items-center gap-1.5 rounded-[6px] px-2.5 text-[13px] font-medium disabled:opacity-45 disabled:cursor-not-allowed"
          style={
            kind === 'backend' || !autoUpdate
              ? {
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-on-solid)',
                }
              : {
                  backgroundColor: 'var(--bg-surface-2)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }
          }
        >
          <Play width={14} height={14} />
          <span className="hidden sm:inline">{isRunning ? 'Running...' : 'Run'}</span>
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={saveDisabled}
          title="Save pen (Ctrl+S)"
          className="ui-transition inline-flex h-9 md:h-8 items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium disabled:opacity-45 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-on-solid)',
          }}
        >
          <Save width={14} height={14} />
          <span>Save</span>
        </button>

        {user ? (
          <div ref={accountRef} className="relative">
            <button
              type="button"
              onClick={() => setAccountOpen((prev) => !prev)}
              aria-label="Account menu"
              aria-expanded={accountOpen}
              className="ui-transition inline-flex h-11 w-11 md:h-8 md:w-8 items-center justify-center rounded-full text-[12px] font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface-3)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt={user.name || user.email}
                  width={28}
                  height={28}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                userInitial
              )}
            </button>

            {accountOpen && (
              <div
                className="absolute right-0 top-12 md:top-10 z-40 w-56 rounded-[8px] p-2"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-strong)',
                  boxShadow: 'var(--shadow-level-1)',
                }}
              >
                <div
                  className="mb-1 px-2 py-1.5"
                  style={{ borderBottom: '1px solid var(--border-subtle)' }}
                >
                  <div className="truncate text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
                    {user.name || 'Signed in'}
                  </div>
                  <div className="truncate text-[12px]" style={{ color: 'var(--text-muted)' }}>
                    {user.email}
                  </div>
                </div>

                <Link
                  href="/dashboard"
                  onClick={() => setAccountOpen(false)}
                  className="ui-transition block rounded-[6px] px-2 py-1.5 text-[13px] hover:bg-[var(--bg-surface-3)]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Dashboard
                </Link>

                {hasClaimablePens && (
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      onClaimPens();
                    }}
                    className="ui-transition block w-full rounded-[6px] px-2 py-1.5 text-left text-[13px] hover:bg-[var(--bg-surface-3)]"
                    style={{ color: 'var(--accent-text)' }}
                  >
                    Claim Anonymous Pens
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen(false);
                    onSignOut();
                  }}
                  className="ui-transition block w-full rounded-[6px] px-2 py-1.5 text-left text-[13px] hover:bg-[var(--bg-surface-3)]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="ui-transition inline-flex h-9 md:h-8 items-center rounded-[6px] px-2.5 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
            style={{
              backgroundColor: 'var(--bg-surface-2)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            Sign In
          </button>
        )}
      </div>
    </header>
  );
}
