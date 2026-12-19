'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ExternalLink, LogOut, Pencil, Plus, Trash2 } from 'lucide-react';
import { getBackendLanguage } from '@/lib/languages';
import type { PublicPen, PublicUser } from '@/lib/types';
import { NewPenChooserModal } from '../editor/NewPenChooser';
import { BrandMark } from '../ui/BrandMark';
import { LanguageIcon } from '../ui/LanguageIcons';
import { Modal } from '../ui/Modal';

interface DashboardClientProps {
  user: PublicUser;
  initialPens: PublicPen[];
}

export function DashboardClient({ user, initialPens }: DashboardClientProps) {
  const router = useRouter();
  const [pens, setPens] = useState<PublicPen[]>(initialPens);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PublicPen | null>(null);
  const [newPenOpen, setNewPenOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function saveTitle(pen: PublicPen) {
    const nextTitle = draftTitle.trim() || 'Untitled';
    setEditingId(null);
    if (nextTitle === pen.title) return;

    const res = await fetch(`/api/pens/${pen.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: nextTitle }),
    });
    if (res.ok) {
      setPens((prev) =>
        prev.map((item) => (item.id === pen.id ? { ...item, title: nextTitle } : item))
      );
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/pens/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setPens((prev) => prev.filter((item) => item.id !== deleteTarget.id));
        setDeleteTarget(null);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  }

  return (
    <div
      className="min-h-dvh flex flex-col"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <header
        className="flex h-14 items-center justify-between px-4 sm:px-6"
        style={{
          backgroundColor: 'var(--bg-surface-1)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-4">
          <Link href="/" className="rounded-[4px] py-1">
            <BrandMark />
          </Link>
          <span className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
            Your Pens
          </span>
        </div>

        <div className="flex items-center gap-2">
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
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.02em]">
              Your Pens
            </h1>
            <p className="mt-1 text-[14px]" style={{ color: 'var(--text-secondary)' }}>
              Signed in as {user.name ? `${user.name} (${user.email})` : user.email}
            </p>
          </div>
          <span className="text-[13px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {pens.length} {pens.length === 1 ? 'pen' : 'pens'}
          </span>
        </div>

        {pens.length === 0 ? (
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
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pens.map((pen) => (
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
                      maxLength={100}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onBlur={() => void saveTitle(pen)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void saveTitle(pen);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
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
                        href={`/s/${pen.id}`}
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
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <Pencil width={13} height={13} />
                      </button>
                    </div>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px]" style={{ color: 'var(--text-muted)' }}>
                    {pen.kind === 'backend' && pen.language ? (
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
                    ) : (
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
                    )}
                    <span className="font-mono">/s/{pen.id}</span>
                    <span>-</span>
                    <span>{new Date(pen.updatedAt).toLocaleDateString('en-US')}</span>
                  </div>
                </div>

                <div
                  className="mt-4 flex items-center justify-between pt-3"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  <Link
                    href={`/s/${pen.id}`}
                    className="inline-flex items-center gap-1 text-[13px] font-medium hover:underline"
                    style={{ color: 'var(--accent-text)' }}
                  >
                    <span>Open Editor</span>
                    <ExternalLink width={13} height={13} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(pen)}
                    aria-label={`Delete ${pen.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] hover:bg-[var(--status-error-bg)]"
                    style={{ color: 'var(--status-error)' }}
                  >
                    <Trash2 width={14} height={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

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
              disabled={busy}
              onClick={() => void confirmDelete()}
              className="h-9 rounded-[6px] px-4 text-[13px] font-medium disabled:opacity-45"
              style={{
                backgroundColor: 'var(--status-error)',
                color: '#FFFFFF',
              }}
            >
              {busy ? 'Deleting...' : 'Delete'}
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
    </div>
  );
}
