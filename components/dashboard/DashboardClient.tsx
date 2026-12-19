'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  Copy,
  CopyPlus,
  ExternalLink,
  Globe,
  LayoutGrid,
  Link2,
  List,
  Lock,
  LogOut,
  Moon,
  Pencil,
  Plus,
  Search,
  Share2,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  computeDashboardStats,
  filterAndSortPens,
  type DashboardKindFilter,
  type DashboardSortKey,
  type DashboardVisibilityFilter,
} from '@/lib/dashboard';
import { getBackendLanguage } from '@/lib/languages';
import type { PenVisibility, PublicPen, PublicUser, ThemeMode } from '@/lib/types';
import { MAX_TITLE_LENGTH } from '@/lib/validation';
import { AuthModal } from '../auth/AuthModal';
import { NewPenChooserModal } from '../editor/NewPenChooser';
import { ShareModal } from '../editor/ShareModal';
import { BrandMark } from '../ui/BrandMark';
import { LanguageIcon } from '../ui/LanguageIcons';
import { Modal } from '../ui/Modal';

const SETTINGS_KEY = 'codeman:settings';
const OWNER_KEYS_STORAGE = 'codeman:ownerKeys';

type ViewMode = 'grid' | 'list';

interface DashboardClientProps {
  user: PublicUser | null;
  initialPens: PublicPen[];
}

function readOwnerKeys(): Record<string, string> {
  try {
    const raw = localStorage.getItem(OWNER_KEYS_STORAGE);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, string>)
      : {};
  } catch {
    return {};
  }
}

function writeOwnerKeys(keys: Record<string, string>): void {
  try {
    localStorage.setItem(OWNER_KEYS_STORAGE, JSON.stringify(keys));
  } catch {
    // Ignore storage quota issues.
  }
}

function VisibilityIcon({ visibility }: { visibility: PenVisibility }) {
  if (visibility === 'private') return <Lock width={12} height={12} aria-hidden="true" />;
  if (visibility === 'secret-link') return <Link2 width={12} height={12} aria-hidden="true" />;
  return <Globe width={12} height={12} aria-hidden="true" />;
}

function buildDuplicateTitle(sourceTitle: string): string {
  const candidate = `Copy of ${sourceTitle}`;
  return candidate.length > MAX_TITLE_LENGTH ? candidate.slice(0, MAX_TITLE_LENGTH) : candidate;
}

export function DashboardClient({ user: initialUser, initialPens }: DashboardClientProps) {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(initialUser);
  const [pens, setPens] = useState<PublicPen[]>(initialPens);
  const [ownerKeys, setOwnerKeys] = useState<Record<string, string>>({});
  const [loadingGuestPens, setLoadingGuestPens] = useState<boolean>(initialUser === null);
  const [theme, setTheme] = useState<ThemeMode>('dark');

  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<DashboardKindFilter>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<DashboardVisibilityFilter>('all');
  const [sortBy, setSortBy] = useState<DashboardSortKey>('updated');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  const [shareTarget, setShareTarget] = useState<PublicPen | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PublicPen | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [newPenOpen, setNewPenOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadAccountPens = useCallback(async () => {
    try {
      const res = await fetch('/api/pens', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { pens?: PublicPen[] };
      if (Array.isArray(data.pens)) {
        setPens(data.pens);
      }
    } catch {
      setErrorMessage('Failed to refresh your account pens.');
    }
  }, []);

  const loadGuestPens = useCallback(async (keys: Record<string, string>) => {
    const entries = Object.entries(keys);
    if (entries.length === 0) {
      setPens([]);
      setLoadingGuestPens(false);
      return;
    }

    setLoadingGuestPens(true);
    try {
      const results = await Promise.all(
        entries.map(async ([id, ownerKey]) => {
          try {
            const res = await fetch(`/api/pens/${id}`, {
              cache: 'no-store',
              headers: { 'X-Owner-Key': ownerKey },
            });
            if (res.status === 404) {
              return { id, status: 'missing' as const, pen: null };
            }
            if (!res.ok) {
              return { id, status: 'error' as const, pen: null };
            }
            const data = (await res.json()) as { pen?: PublicPen };
            return data.pen
              ? { id, status: 'ok' as const, pen: data.pen }
              : { id, status: 'error' as const, pen: null };
          } catch {
            return { id, status: 'error' as const, pen: null };
          }
        })
      );

      const nextKeys = { ...keys };
      let removedAny = false;
      const loaded: PublicPen[] = [];

      for (const item of results) {
        if (item.status === 'missing') {
          delete nextKeys[item.id];
          removedAny = true;
        } else if (item.status === 'ok' && item.pen) {
          loaded.push(item.pen);
        }
      }

      if (removedAny) {
        writeOwnerKeys(nextKeys);
        setOwnerKeys(nextKeys);
      }

      loaded.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      setPens(loaded);
    } finally {
      setLoadingGuestPens(false);
    }
  }, []);

  useEffect(() => {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') {
      setTheme(attr);
    }

    const keys = readOwnerKeys();
    setOwnerKeys(keys);

    if (initialUser === null) {
      void loadGuestPens(keys);
    } else {
      setLoadingGuestPens(false);
    }
  }, [initialUser, loadGuestPens]);

  const claimableEntries = useMemo(() => {
    if (!user) return [];
    const ownedIds = new Set(pens.map((p) => p.id));
    return Object.entries(ownerKeys)
      .filter(([id]) => !ownedIds.has(id))
      .map(([id, ownerKey]) => ({ id, ownerKey }));
  }, [user, pens, ownerKeys]);

  const stats = useMemo(() => computeDashboardStats(pens), [pens]);

  const filteredPens = useMemo(
    () =>
      filterAndSortPens(pens, {
        query,
        kind: kindFilter,
        visibility: visibilityFilter,
        sort: sortBy,
      }),
    [pens, query, kindFilter, visibilityFilter, sortBy]
  );

  const hasActiveFilters =
    query.trim().length > 0 || kindFilter !== 'all' || visibilityFilter !== 'all';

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

  function buildAuthHeaders(penId: string): Record<string, string> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const key = ownerKeys[penId];
    if (key) headers['X-Owner-Key'] = key;
    return headers;
  }

  async function saveTitle(pen: PublicPen) {
    const trimmed = draftTitle.trim();
    const nextTitle = (trimmed || 'Untitled').slice(0, MAX_TITLE_LENGTH);
    setEditingId(null);
    if (nextTitle === pen.title) return;

    setErrorMessage(null);
    setBusyId(pen.id);
    try {
      const res = await fetch(`/api/pens/${pen.id}`, {
        method: 'PUT',
        headers: buildAuthHeaders(pen.id),
        body: JSON.stringify({ title: nextTitle }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setErrorMessage(data.error || 'Failed to rename pen.');
        return;
      }
      const data = (await res.json()) as { pen?: PublicPen };
      setPens((prev) =>
        prev.map((item) =>
          item.id === pen.id
            ? (data.pen ?? { ...item, title: nextTitle, updatedAt: new Date().toISOString() })
            : item
        )
      );
    } catch {
      setErrorMessage('Network error while renaming pen.');
    } finally {
      setBusyId(null);
    }
  }

  async function updateVisibility(pen: PublicPen, nextVisibility: PenVisibility) {
    if (nextVisibility === pen.visibility) return;
    setErrorMessage(null);
    setBusyId(pen.id);
    try {
      const res = await fetch(`/api/pens/${pen.id}`, {
        method: 'PUT',
        headers: buildAuthHeaders(pen.id),
        body: JSON.stringify({ visibility: nextVisibility }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setErrorMessage(data.error || 'Failed to update visibility.');
        return;
      }
      const data = (await res.json()) as { pen?: PublicPen };
      setPens((prev) =>
        prev.map((item) =>
          item.id === pen.id
            ? (data.pen ?? {
                ...item,
                visibility: nextVisibility,
                updatedAt: new Date().toISOString(),
              })
            : item
        )
      );
    } catch {
      setErrorMessage('Network error while updating visibility.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCopyShareUrl(penId: string) {
    const shareUrl = `${window.location.origin}/s/${penId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(penId);
      setTimeout(() => setCopiedId((prev) => (prev === penId ? null : prev)), 1500);
    } catch {
      setErrorMessage('Unable to copy link to clipboard.');
    }
  }

  async function handleDuplicate(pen: PublicPen) {
    setErrorMessage(null);
    setBusyId(pen.id);
    try {
      const title = buildDuplicateTitle(pen.title);
      const payload =
        pen.kind === 'backend'
          ? {
              title,
              kind: 'backend' as const,
              language: pen.language ?? 'python',
              code: pen.code,
              files: pen.files,
              folders: pen.folders,
              visibility: pen.visibility,
            }
          : {
              title,
              kind: 'frontend' as const,
              html: pen.html,
              css: pen.css,
              js: pen.js,
              visibility: pen.visibility,
            };

      const res = await fetch('/api/pens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        id?: string;
        title?: string;
        ownerKey?: string;
        visibility?: PenVisibility;
        updatedAt?: string;
        error?: string;
      };
      if (!res.ok || !data.id || !data.ownerKey) {
        setErrorMessage(data.error || 'Failed to duplicate pen.');
        return;
      }

      const nextKeys = { ...ownerKeys, [data.id]: data.ownerKey };
      writeOwnerKeys(nextKeys);
      setOwnerKeys(nextKeys);

      const now = data.updatedAt ?? new Date().toISOString();
      const cloned: PublicPen = {
        ...pen,
        id: data.id,
        title: data.title ?? title,
        visibility: data.visibility ?? pen.visibility,
        userId: user?.id ?? null,
        createdAt: now,
        updatedAt: now,
        viewCount: 0,
      };
      setPens((prev) => [cloned, ...prev]);
    } catch {
      setErrorMessage('Network error while duplicating pen.');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMessage(null);
    try {
      const headers: Record<string, string> = {};
      const key = ownerKeys[deleteTarget.id];
      if (key) headers['X-Owner-Key'] = key;

      const res = await fetch(`/api/pens/${deleteTarget.id}`, {
        method: 'DELETE',
        headers,
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setErrorMessage(data.error || 'Failed to delete pen.');
        return;
      }

      setPens((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      if (ownerKeys[deleteTarget.id]) {
        const nextKeys = { ...ownerKeys };
        delete nextKeys[deleteTarget.id];
        writeOwnerKeys(nextKeys);
        setOwnerKeys(nextKeys);
      }
      setDeleteTarget(null);
    } catch {
      setErrorMessage('Network error while deleting pen.');
    } finally {
      setDeleting(false);
    }
  }

  async function handleClaimAnonymousPens() {
    if (claimableEntries.length === 0) return;
    setClaiming(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/pens/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ claims: claimableEntries }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setErrorMessage(data.error || 'Failed to claim browser pens.');
        return;
      }
      await loadAccountPens();
    } catch {
      setErrorMessage('Network error while claiming browser pens.');
    } finally {
      setClaiming(false);
    }
  }

  async function handleSignOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  }

  function resetFilters() {
    setQuery('');
    setKindFilter('all');
    setVisibilityFilter('all');
    setSortBy('updated');
  }

  function renderKindBadge(pen: PublicPen) {
    if (pen.kind === 'backend' && pen.language) {
      return (
        <span
          className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium"
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {pen.files.length > 1 ? (
            <>
              <span className="flex items-center gap-0.5">
                {Array.from(new Set(pen.files.map((f) => f.language)))
                  .slice(0, 3)
                  .map((lang) => (
                    <LanguageIcon key={lang} panel={lang} size={12} />
                  ))}
              </span>
              <span>{pen.files.length} files</span>
            </>
          ) : (
            <>
              <LanguageIcon panel={pen.language} size={12} />
              <span>{getBackendLanguage(pen.language).label}</span>
            </>
          )}
        </span>
      );
    }

    return (
      <span
        className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium"
        style={{
          backgroundColor: 'var(--bg-surface-2)',
          color: 'var(--text-secondary)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <LanguageIcon panel="html" size={12} />
        <span>Frontend</span>
      </span>
    );
  }

  function renderVisibilitySelect(pen: PublicPen) {
    const isBusy = busyId === pen.id;
    return (
      <label
        className="inline-flex h-7 items-center gap-1 rounded-[4px] px-1.5 text-[11px] font-medium"
        style={{
          backgroundColor: 'var(--bg-surface-2)',
          color: 'var(--text-secondary)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <VisibilityIcon visibility={pen.visibility} />
        <select
          aria-label={`Visibility for ${pen.title}`}
          value={pen.visibility}
          disabled={isBusy}
          onChange={(e) => void updateVisibility(pen, e.target.value as PenVisibility)}
          className="cursor-pointer bg-transparent text-[11px] font-medium outline-none disabled:cursor-not-allowed"
          style={{ color: 'var(--text-secondary)' }}
        >
          <option value="public" style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
            Public
          </option>
          <option value="secret-link" style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
            Secret Link
          </option>
          <option value="private" style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
            Private
          </option>
        </select>
      </label>
    );
  }

  function renderPenActions(pen: PublicPen) {
    const isBusy = busyId === pen.id;
    const isCopied = copiedId === pen.id;
    return (
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => void handleCopyShareUrl(pen.id)}
          title="Copy share URL (/s/)"
          aria-label={`Copy share URL for ${pen.title}`}
          className="ui-transition inline-flex h-8 w-8 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)]"
          style={{ color: isCopied ? 'var(--status-success)' : 'var(--text-secondary)' }}
        >
          {isCopied ? <Check width={14} height={14} /> : <Copy width={14} height={14} />}
        </button>
        <button
          type="button"
          onClick={() => setShareTarget(pen)}
          title="Share & Embed"
          aria-label={`Share ${pen.title}`}
          className="ui-transition inline-flex h-8 w-8 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Share2 width={14} height={14} />
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void handleDuplicate(pen)}
          title="Duplicate pen"
          aria-label={`Duplicate ${pen.title}`}
          className="ui-transition inline-flex h-8 w-8 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)] disabled:opacity-45"
          style={{ color: 'var(--text-secondary)' }}
        >
          <CopyPlus width={14} height={14} />
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => setDeleteTarget(pen)}
          title="Delete pen"
          aria-label={`Delete ${pen.title}`}
          className="ui-transition inline-flex h-8 w-8 items-center justify-center rounded-[4px] hover:bg-[var(--status-error-bg)] disabled:opacity-45"
          style={{ color: 'var(--status-error)' }}
        >
          <Trash2 width={14} height={14} />
        </button>
      </div>
    );
  }

  return (
    <div
      className="min-h-dvh flex flex-col"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <header
        className="flex h-14 items-center justify-between gap-2 px-4 sm:px-6"
        style={{
          backgroundColor: 'var(--bg-surface-1)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-3">
          <Link href="/" className="rounded-[4px] py-1">
            <BrandMark />
          </Link>
          <span className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
            Dashboard
          </span>
        </div>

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

          <button
            type="button"
            onClick={() => setNewPenOpen(true)}
            className="ui-transition inline-flex h-9 items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-on-solid)',
            }}
          >
            <Plus width={15} height={15} />
            <span>New Pen</span>
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="ui-transition inline-flex h-9 items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
              style={{
                backgroundColor: 'var(--bg-surface-2)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <LogOut width={14} height={14} />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="ui-transition inline-flex h-9 items-center rounded-[6px] px-3 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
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

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.02em]">
              Your Pens
            </h1>
            <p className="mt-1 text-[14px]" style={{ color: 'var(--text-secondary)' }}>
              {user
                ? `Signed in as ${user.name ? `${user.name} (${user.email})` : user.email}`
                : 'Manage pens saved in this browser.'}
            </p>
          </div>
          <span className="text-[13px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {stats.total} {stats.total === 1 ? 'pen' : 'pens'}
          </span>
        </div>

        {/* Mode / Claim Banner */}
        {!user ? (
          <div
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[8px] px-4 py-3 text-[13px]"
            style={{
              backgroundColor: 'var(--bg-surface-2)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <span>Showing pens saved in this browser. Sign in to sync across devices.</span>
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="ui-transition inline-flex h-8 shrink-0 items-center justify-center rounded-[6px] px-3 text-[12px] font-medium"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-on-solid)',
              }}
            >
              Sign In
            </button>
          </div>
        ) : claimableEntries.length > 0 ? (
          <div
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[8px] px-4 py-3 text-[13px]"
            style={{
              backgroundColor: 'var(--bg-surface-2)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <span>
              You have {claimableEntries.length} anonymous{' '}
              {claimableEntries.length === 1 ? 'pen' : 'pens'} saved in this browser.
            </span>
            <button
              type="button"
              disabled={claiming}
              onClick={() => void handleClaimAnonymousPens()}
              className="ui-transition inline-flex h-8 shrink-0 items-center justify-center rounded-[6px] px-3 text-[12px] font-medium disabled:opacity-45"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-on-solid)',
              }}
            >
              {claiming ? 'Claiming...' : 'Claim Anonymous Pens'}
            </button>
          </div>
        ) : null}

        {/* Error Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-[8px] px-4 py-2.5 text-[13px]"
            style={{
              backgroundColor: 'var(--status-error-bg)',
              border: '1px solid var(--status-error)',
              color: 'var(--status-error)',
            }}
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              aria-label="Dismiss error"
              className="shrink-0 hover:opacity-80"
            >
              <X width={15} height={15} />
            </button>
          </div>
        )}

        {/* Stats Strip */}
        <div
          className="grid grid-cols-2 lg:grid-cols-4 overflow-hidden rounded-[8px]"
          style={{
            backgroundColor: 'var(--bg-surface-1)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="p-4">
            <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              Total Pens
            </div>
            <div className="mt-1 text-[22px] font-semibold tabular-nums">{stats.total}</div>
          </div>
          <div
            className="p-4"
            style={{ borderLeft: '1px solid var(--border-subtle)' }}
          >
            <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              Frontend
            </div>
            <div className="mt-1 text-[22px] font-semibold tabular-nums">{stats.frontend}</div>
          </div>
          <div
            className="p-4 border-t lg:border-t-0 lg:border-l"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              Backend
            </div>
            <div className="mt-1 text-[22px] font-semibold tabular-nums">{stats.backend}</div>
          </div>
          <div
            className="p-4 border-t border-l lg:border-t-0"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
              Visibility
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              <span>{stats.publicCount} public</span>
              <span>{stats.secretCount} secret</span>
              <span>{stats.privateCount} private</span>
            </div>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              width={15}
              height={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search pens by title, ID, or language..."
              aria-label="Search pens"
              className="h-9 w-full rounded-[6px] pl-9 pr-8 text-[13px]"
              style={{
                backgroundColor: 'var(--bg-surface-1)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[3px] p-0.5 hover:bg-[var(--bg-surface-3)]"
                style={{ color: 'var(--text-muted)' }}
              >
                <X width={14} height={14} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Kind Filter */}
            <div
              role="group"
              aria-label="Filter by pen type"
              className="inline-flex h-9 items-center rounded-[6px] p-0.5"
              style={{
                backgroundColor: 'var(--bg-surface-1)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'frontend', label: 'Frontend' },
                  { key: 'backend', label: 'Backend' },
                ] as const
              ).map((item) => {
                const active = kindFilter === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setKindFilter(item.key)}
                    className="ui-transition h-full rounded-[4px] px-2.5 text-[12px] font-medium"
                    style={{
                      backgroundColor: active ? 'var(--bg-surface-3)' : 'transparent',
                      color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Visibility Filter */}
            <select
              aria-label="Filter by visibility"
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value as DashboardVisibilityFilter)}
              className="h-9 rounded-[6px] px-2.5 text-[12px] font-medium"
              style={{
                backgroundColor: 'var(--bg-surface-1)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <option value="all">All visibility</option>
              <option value="public">Public</option>
              <option value="secret-link">Secret Link</option>
              <option value="private">Private</option>
            </select>

            {/* Sort */}
            <select
              aria-label="Sort pens"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as DashboardSortKey)}
              className="h-9 rounded-[6px] px-2.5 text-[12px] font-medium"
              style={{
                backgroundColor: 'var(--bg-surface-1)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <option value="updated">Recently updated</option>
              <option value="created">Newest</option>
              <option value="title">Title A–Z</option>
            </select>

            {/* View Toggle */}
            <div
              role="group"
              aria-label="View layout"
              className="inline-flex h-9 items-center rounded-[6px] p-0.5"
              style={{
                backgroundColor: 'var(--bg-surface-1)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <button
                type="button"
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                onClick={() => setViewMode('grid')}
                className="ui-transition inline-flex h-full w-8 items-center justify-center rounded-[4px]"
                style={{
                  backgroundColor: viewMode === 'grid' ? 'var(--bg-surface-3)' : 'transparent',
                  color: viewMode === 'grid' ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                <LayoutGrid width={15} height={15} />
              </button>
              <button
                type="button"
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                className="ui-transition inline-flex h-full w-8 items-center justify-center rounded-[4px]"
                style={{
                  backgroundColor: viewMode === 'list' ? 'var(--bg-surface-3)' : 'transparent',
                  color: viewMode === 'list' ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                <List width={15} height={15} />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        {loadingGuestPens ? (
          <div
            className="rounded-[10px] p-8 text-center text-[14px]"
            style={{
              backgroundColor: 'var(--bg-surface-1)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            Loading saved pens from this browser...
          </div>
        ) : pens.length === 0 ? (
          <div
            className="rounded-[10px] p-8 text-center"
            style={{
              backgroundColor: 'var(--bg-surface-1)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <h2 className="text-[18px] font-semibold">No saved pens yet</h2>
            <p className="mt-1.5 text-[14px]" style={{ color: 'var(--text-secondary)' }}>
              Create a new pen in the editor and save it to manage it here.
            </p>
            <button
              type="button"
              onClick={() => setNewPenOpen(true)}
              className="ui-transition mt-5 inline-flex h-10 items-center justify-center rounded-[6px] px-4 text-[13px] font-medium"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-on-solid)',
              }}
            >
              Create New Pen
            </button>
          </div>
        ) : filteredPens.length === 0 ? (
          <div
            className="rounded-[10px] p-8 text-center"
            style={{
              backgroundColor: 'var(--bg-surface-1)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <h2 className="text-[18px] font-semibold">No matching pens</h2>
            <p className="mt-1.5 text-[14px]" style={{ color: 'var(--text-secondary)' }}>
              Try adjusting your search term or active filters.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="ui-transition mt-4 inline-flex h-9 items-center justify-center rounded-[6px] px-3.5 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
                style={{
                  backgroundColor: 'var(--bg-surface-2)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPens.map((pen) => (
              <article
                key={pen.id}
                className="flex flex-col justify-between rounded-[8px] p-4"
                style={{
                  backgroundColor: 'var(--bg-surface-1)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="min-w-0">
                  {editingId === pen.id ? (
                    <input
                      type="text"
                      value={draftTitle}
                      maxLength={MAX_TITLE_LENGTH}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onBlur={() => void saveTitle(pen)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void saveTitle(pen);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      aria-label={`Edit title for ${pen.title}`}
                      className="h-8 w-full rounded-[6px] px-2 text-[14px] font-medium"
                      style={{
                        backgroundColor: 'var(--bg-surface-2)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-strong)',
                      }}
                    />
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/c/${pen.id}`}
                        className="truncate text-[15px] font-semibold hover:underline"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {pen.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(pen.id);
                          setDraftTitle(pen.title);
                        }}
                        aria-label={`Rename ${pen.title}`}
                        title="Rename pen"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <Pencil width={13} height={13} />
                      </button>
                    </div>
                  )}

                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[12px]" style={{ color: 'var(--text-muted)' }}>
                    {renderKindBadge(pen)}
                    {renderVisibilitySelect(pen)}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px]" style={{ color: 'var(--text-muted)' }}>
                    <span className="font-mono">/c/{pen.id}</span>
                    <span>·</span>
                    <span className="tabular-nums">
                      {new Date(pen.updatedAt).toLocaleDateString('en-US')}
                    </span>
                  </div>
                </div>

                <div
                  className="mt-4 flex items-center justify-between gap-2 pt-3"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  <Link
                    href={`/c/${pen.id}`}
                    className="inline-flex items-center gap-1 text-[13px] font-medium hover:underline"
                    style={{ color: 'var(--accent-text)' }}
                  >
                    <span>Open Editor</span>
                    <ExternalLink width={13} height={13} />
                  </Link>
                  {renderPenActions(pen)}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div
            className="overflow-hidden rounded-[8px]"
            style={{
              backgroundColor: 'var(--bg-surface-1)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {filteredPens.map((pen, idx) => (
              <div
                key={pen.id}
                className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                style={{
                  borderTop: idx > 0 ? '1px solid var(--border-subtle)' : undefined,
                }}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  {editingId === pen.id ? (
                    <input
                      type="text"
                      value={draftTitle}
                      maxLength={MAX_TITLE_LENGTH}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onBlur={() => void saveTitle(pen)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void saveTitle(pen);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      aria-label={`Edit title for ${pen.title}`}
                      className="h-8 w-full max-w-sm rounded-[6px] px-2 text-[14px] font-medium"
                      style={{
                        backgroundColor: 'var(--bg-surface-2)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-strong)',
                      }}
                    />
                  ) : (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Link
                        href={`/c/${pen.id}`}
                        className="truncate text-[14px] font-semibold hover:underline"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {pen.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(pen.id);
                          setDraftTitle(pen.title);
                        }}
                        aria-label={`Rename ${pen.title}`}
                        title="Rename pen"
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <Pencil width={12} height={12} />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-[12px]" style={{ color: 'var(--text-muted)' }}>
                    {renderKindBadge(pen)}
                    <span className="font-mono">/c/{pen.id}</span>
                    <span>·</span>
                    <span className="tabular-nums">
                      {new Date(pen.updatedAt).toLocaleDateString('en-US')}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {renderVisibilitySelect(pen)}
                  <Link
                    href={`/c/${pen.id}`}
                    className="inline-flex h-8 items-center gap-1 rounded-[4px] px-2.5 text-[12px] font-medium hover:bg-[var(--bg-surface-3)]"
                    style={{
                      backgroundColor: 'var(--bg-surface-2)',
                      color: 'var(--accent-text)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <span>Open</span>
                    <ExternalLink width={12} height={12} />
                  </Link>
                  {renderPenActions(pen)}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <ShareModal
        open={Boolean(shareTarget)}
        onClose={() => setShareTarget(null)}
        penId={shareTarget?.id ?? null}
        kind={shareTarget?.kind ?? 'frontend'}
        language={shareTarget?.language ?? null}
        files={shareTarget?.files ?? []}
      />

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete pen"
        maxWidth="420px"
      >
        <div className="space-y-4">
          <p className="text-[14px] leading-[1.5]" style={{ color: 'var(--text-secondary)' }}>
            Delete <strong style={{ color: 'var(--text-primary)' }}>{deleteTarget?.title}</strong>?
            This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="h-9 rounded-[6px] px-3 text-[13px] font-medium"
              style={{
                backgroundColor: 'var(--bg-surface-2)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void confirmDelete()}
              className="h-9 rounded-[6px] px-4 text-[13px] font-medium disabled:opacity-45"
              style={{
                backgroundColor: 'var(--status-error)',
                color: '#FFFFFF',
              }}
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>

      <NewPenChooserModal
        open={newPenOpen}
        onClose={() => setNewPenOpen(false)}
        onSelectFrontend={() => router.push('/editor?type=frontend')}
        onSelectBackend={(lang) => router.push(`/editor?type=backend&lang=${lang}`)}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={(signedInUser) => {
          setUser(signedInUser);
          setLoadingGuestPens(false);
          void loadAccountPens();
        }}
      />
    </div>
  );
}
