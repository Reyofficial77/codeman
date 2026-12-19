'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FilePlus,
  Folder,
  FolderOpen,
  FolderPlus,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { buildFileTree, type FileTreeNode } from '@/lib/backend-files';
import { BACKEND_LANGUAGES, getBackendLanguage } from '@/lib/languages';
import type { BackendFile, BackendLanguage } from '@/lib/types';
import { LanguageIcon } from '../ui/LanguageIcons';

interface BackendFileExplorerProps {
  files: BackendFile[];
  folders: string[];
  activeFileId: string;
  selectedFolder: string;
  defaultLanguage: BackendLanguage;
  onSelectFolder: (folderPath: string) => void;
  onSelectFile: (fileId: string) => void;
  onAddFile: (options: { language: BackendLanguage; path?: string; folder?: string }) => boolean;
  onAddFolder: (folderPath: string) => boolean;
  onRenameFile: (fileId: string, newPath: string) => boolean;
  onRenameFolder: (oldFolder: string, newFolder: string) => boolean;
  onDeleteFile: (fileId: string) => void;
  onDeleteFolder: (folderPath: string) => void;
  errorMessage: string | null;
  onClearError: () => void;
}

export function BackendFileExplorer({
  files,
  folders,
  activeFileId,
  selectedFolder,
  defaultLanguage,
  onSelectFolder,
  onSelectFile,
  onAddFile,
  onAddFolder,
  onRenameFile,
  onRenameFolder,
  onDeleteFile,
  onDeleteFolder,
  errorMessage,
  onClearError,
}: BackendFileExplorerProps) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(folders));
  const [creating, setCreating] = useState<'file' | 'folder' | null>(null);
  const [createFolderTarget, setCreateFolderTarget] = useState('');
  const [newFileLang, setNewFileLang] = useState<BackendLanguage>(defaultLanguage);
  const [newName, setNewName] = useState('');
  const [nameEditedManually, setNameEditedManually] = useState(false);

  const [renaming, setRenaming] = useState<{ type: 'file' | 'folder'; key: string; value: string } | null>(
    null
  );

  const tree = useMemo(() => buildFileTree(files, folders), [files, folders]);

  function openCreateFile(folderPath: string) {
    setRenaming(null);
    onClearError();
    setCreateFolderTarget(folderPath);
    setNewFileLang(defaultLanguage);
    setNewName(getBackendLanguage(defaultLanguage).filename);
    setNameEditedManually(false);
    setCreating('file');
    if (folderPath) {
      setExpanded((prev) => new Set(prev).add(folderPath));
    }
  }

  function openCreateFolder(folderPath: string) {
    setRenaming(null);
    onClearError();
    setCreateFolderTarget(folderPath);
    setNewName('');
    setNameEditedManually(false);
    setCreating('folder');
    if (folderPath) {
      setExpanded((prev) => new Set(prev).add(folderPath));
    }
  }

  function submitCreate(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = newName.trim();
    if (creating === 'file') {
      const fullPath = trimmed
        ? createFolderTarget && !trimmed.includes('/')
          ? `${createFolderTarget}/${trimmed}`
          : trimmed
        : undefined;
      const ok = onAddFile({
        language: newFileLang,
        path: fullPath,
        folder: createFolderTarget || undefined,
      });
      if (ok) {
        if (createFolderTarget) {
          setExpanded((prev) => new Set(prev).add(createFolderTarget));
        }
        setCreating(null);
      }
      return;
    }

    if (creating === 'folder') {
      if (!trimmed) return;
      const fullPath =
        createFolderTarget && !trimmed.includes('/')
          ? `${createFolderTarget}/${trimmed}`
          : trimmed;
      const ok = onAddFolder(fullPath);
      if (ok) {
        setExpanded((prev) => {
          const next = new Set(prev);
          if (createFolderTarget) next.add(createFolderTarget);
          next.add(fullPath);
          return next;
        });
        onSelectFolder(fullPath);
        setCreating(null);
      }
    }
  }

  function commitRename() {
    if (!renaming) return;
    const trimmed = renaming.value.trim();
    if (!trimmed) {
      setRenaming(null);
      return;
    }
    const ok =
      renaming.type === 'file'
        ? onRenameFile(renaming.key, trimmed)
        : onRenameFolder(renaming.key, trimmed);
    if (ok) {
      setRenaming(null);
    }
  }

  function toggleFolder(folderPath: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(folderPath)) next.delete(folderPath);
      else next.add(folderPath);
      return next;
    });
    onSelectFolder(folderPath === selectedFolder ? '' : folderPath);
  }

  function countFilesInFolder(folderPath: string): number {
    const lower = folderPath.toLowerCase();
    return files.filter(
      (f) => f.path.toLowerCase() === lower || f.path.toLowerCase().startsWith(`${lower}/`)
    ).length;
  }

  function renderNode(node: FileTreeNode, depth: number) {
    const indentPx = 8 + depth * 12;

    if (node.type === 'folder') {
      const isExpanded = expanded.has(node.path);
      const isSelected = selectedFolder === node.path;
      const isRenamingThis = renaming?.type === 'folder' && renaming.key === node.path;
      const canDeleteFolder = files.length - countFilesInFolder(node.path) >= 1;

      if (isRenamingThis) {
        return (
          <div key={`folder-${node.path}`} className="px-2 py-1" style={{ paddingLeft: `${indentPx}px` }}>
            <input
              type="text"
              value={renaming.value}
              autoFocus
              aria-label="Rename folder path"
              onChange={(e) => setRenaming({ ...renaming, value: e.target.value })}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename();
                if (e.key === 'Escape') {
                  onClearError();
                  setRenaming(null);
                }
              }}
              className="h-6 w-full rounded-[4px] px-1.5 font-mono text-[12px]"
              style={{
                backgroundColor: 'var(--bg-surface-1)',
                color: 'var(--text-primary)',
                border: '1px solid var(--accent)',
              }}
            />
          </div>
        );
      }

      return (
        <div key={`folder-${node.path}`}>
          <div
            className="group flex h-7 items-center gap-1 pr-1.5 text-[12px] hover:bg-[var(--bg-surface-3)]"
            style={{
              paddingLeft: `${indentPx}px`,
              backgroundColor: isSelected ? 'var(--bg-surface-2)' : 'transparent',
              color: 'var(--text-secondary)',
            }}
          >
            <button
              type="button"
              onClick={() => toggleFolder(node.path)}
              className="flex min-w-0 flex-1 items-center gap-1 text-left"
              title={node.path}
            >
              {isExpanded ? (
                <ChevronDown width={13} height={13} className="shrink-0" />
              ) : (
                <ChevronRight width={13} height={13} className="shrink-0" />
              )}
              {isExpanded ? (
                <FolderOpen width={13} height={13} className="shrink-0" />
              ) : (
                <Folder width={13} height={13} className="shrink-0" />
              )}
              <span className="truncate font-medium">{node.name}</span>
            </button>

            <div className="hidden shrink-0 items-center gap-0.5 group-hover:flex group-focus-within:flex">
              <button
                type="button"
                onClick={() => openCreateFile(node.path)}
                title={`New file in ${node.path}`}
                aria-label={`New file in ${node.path}`}
                className="inline-flex h-5 w-5 items-center justify-center rounded-[3px] hover:bg-[var(--bg-surface-1)]"
              >
                <FilePlus width={12} height={12} />
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearError();
                  setCreating(null);
                  setRenaming({ type: 'folder', key: node.path, value: node.path });
                }}
                title={`Rename ${node.path}`}
                aria-label={`Rename ${node.path}`}
                className="inline-flex h-5 w-5 items-center justify-center rounded-[3px] hover:bg-[var(--bg-surface-1)]"
              >
                <Pencil width={11} height={11} />
              </button>
              <button
                type="button"
                disabled={!canDeleteFolder}
                onClick={() => onDeleteFolder(node.path)}
                title={
                  canDeleteFolder
                    ? `Delete ${node.path}`
                    : 'At least one file must remain in the pen'
                }
                aria-label={`Delete ${node.path}`}
                className="inline-flex h-5 w-5 items-center justify-center rounded-[3px] hover:bg-[var(--status-error-bg)] disabled:opacity-35 disabled:cursor-not-allowed"
                style={{ color: canDeleteFolder ? 'var(--status-error)' : undefined }}
              >
                <Trash2 width={11} height={11} />
              </button>
            </div>
          </div>

          {isExpanded && node.children.map((child) => renderNode(child, depth + 1))}
        </div>
      );
    }

    const isActive = node.file.id === activeFileId;
    const isRenamingThis = renaming?.type === 'file' && renaming.key === node.file.id;
    const canDeleteFile = files.length > 1;

    if (isRenamingThis) {
      return (
        <div key={node.file.id} className="px-2 py-1" style={{ paddingLeft: `${indentPx + 14}px` }}>
          <input
            type="text"
            value={renaming.value}
            autoFocus
            aria-label="Rename file path"
            onChange={(e) => setRenaming({ ...renaming, value: e.target.value })}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitRename();
              if (e.key === 'Escape') {
                onClearError();
                setRenaming(null);
              }
            }}
            className="h-6 w-full rounded-[4px] px-1.5 font-mono text-[12px]"
            style={{
              backgroundColor: 'var(--bg-surface-1)',
              color: 'var(--text-primary)',
              border: '1px solid var(--accent)',
            }}
          />
        </div>
      );
    }

    return (
      <div
        key={node.file.id}
        className="group flex h-7 items-center gap-1 pr-1.5 text-[12px] hover:bg-[var(--bg-surface-3)]"
        style={{
          paddingLeft: `${indentPx + 14}px`,
          backgroundColor: isActive ? 'var(--accent-subtle)' : 'transparent',
          color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
          borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
        }}
      >
        <button
          type="button"
          onClick={() => onSelectFile(node.file.id)}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
          title={node.path}
        >
          <LanguageIcon panel={node.file.language} size={14} />
          <span className="truncate font-mono">{node.name}</span>
        </button>

        <div className="hidden shrink-0 items-center gap-0.5 group-hover:flex group-focus-within:flex">
          <button
            type="button"
            onClick={() => {
              onClearError();
              setCreating(null);
              setRenaming({ type: 'file', key: node.file.id, value: node.file.path });
            }}
            title={`Rename or move ${node.path}`}
            aria-label={`Rename ${node.path}`}
            className="inline-flex h-5 w-5 items-center justify-center rounded-[3px] hover:bg-[var(--bg-surface-1)]"
          >
            <Pencil width={11} height={11} />
          </button>
          <button
            type="button"
            disabled={!canDeleteFile}
            onClick={() => onDeleteFile(node.file.id)}
            title={
              canDeleteFile ? `Delete ${node.path}` : 'At least one file must remain in the pen'
            }
            aria-label={`Delete ${node.path}`}
            className="inline-flex h-5 w-5 items-center justify-center rounded-[3px] hover:bg-[var(--status-error-bg)] disabled:opacity-35 disabled:cursor-not-allowed"
            style={{ color: canDeleteFile ? 'var(--status-error)' : undefined }}
          >
            <Trash2 width={11} height={11} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <aside
      aria-label="Files explorer"
      className="flex h-full w-full flex-col overflow-hidden select-none"
      style={{
        backgroundColor: 'var(--bg-surface-1)',
        color: 'var(--text-primary)',
      }}
    >
      <div
        className="flex h-10 shrink-0 items-center justify-between gap-1 px-2.5"
        style={{
          backgroundColor: 'var(--bg-surface-2)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <span
          className="text-[11px] font-semibold uppercase tracking-[0.04em]"
          style={{ color: 'var(--text-muted)' }}
        >
          Files
        </span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => openCreateFile(selectedFolder)}
            title={selectedFolder ? `New file in ${selectedFolder}` : 'New file'}
            aria-label="New file"
            className="ui-transition inline-flex h-6 w-6 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <FilePlus width={14} height={14} />
          </button>
          <button
            type="button"
            onClick={() => openCreateFolder(selectedFolder)}
            title={selectedFolder ? `New folder in ${selectedFolder}` : 'New folder'}
            aria-label="New folder"
            className="ui-transition inline-flex h-6 w-6 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <FolderPlus width={14} height={14} />
          </button>
        </div>
      </div>

      {creating && (
        <form
          onSubmit={submitCreate}
          className="shrink-0 space-y-1.5 p-2"
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          {createFolderTarget && (
            <div className="truncate text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
              in {createFolderTarget}/
            </div>
          )}

          {creating === 'file' && (
            <select
              aria-label="New file language"
              value={newFileLang}
              onChange={(e) => {
                const next = e.target.value as BackendLanguage;
                setNewFileLang(next);
                if (!nameEditedManually) {
                  setNewName(getBackendLanguage(next).filename);
                }
              }}
              className="h-7 w-full rounded-[4px] px-1.5 text-[12px]"
              style={{
                backgroundColor: 'var(--bg-surface-1)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {BACKEND_LANGUAGES.map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.label} ({spec.filename})
                </option>
              ))}
            </select>
          )}

          <input
            type="text"
            value={newName}
            autoFocus
            placeholder={creating === 'file' ? 'e.g. helper.py or src/app.py' : 'e.g. src/utils'}
            aria-label={creating === 'file' ? 'New file name' : 'New folder name'}
            onChange={(e) => {
              setNewName(e.target.value);
              setNameEditedManually(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onClearError();
                setCreating(null);
              }
            }}
            className="h-7 w-full rounded-[4px] px-2 font-mono text-[12px]"
            style={{
              backgroundColor: 'var(--bg-surface-1)',
              color: 'var(--text-primary)',
              border: '1px solid var(--accent)',
            }}
          />

          <div className="flex justify-end gap-1">
            <button
              type="button"
              onClick={() => {
                onClearError();
                setCreating(null);
              }}
              className="h-6 rounded-[4px] px-2 text-[11px] font-medium hover:bg-[var(--bg-surface-3)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-6 rounded-[4px] px-2 text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-on-solid)',
              }}
            >
              Create
            </button>
          </div>
        </form>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex shrink-0 items-start justify-between gap-1.5 px-2.5 py-2 text-[11px] leading-[1.35]"
          style={{
            backgroundColor: 'var(--status-error-bg)',
            borderBottom: '1px solid var(--status-error)',
            color: 'var(--status-error)',
          }}
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onClearError}
            aria-label="Dismiss file error"
            className="shrink-0 hover:opacity-80"
          >
            <X width={12} height={12} />
          </button>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto py-1">
        {tree.map((node) => renderNode(node, 0))}
      </div>

      {selectedFolder && (
        <div
          className="flex shrink-0 items-center justify-between gap-1 px-2.5 py-1.5 text-[11px]"
          style={{
            borderTop: '1px solid var(--border-subtle)',
            color: 'var(--text-muted)',
          }}
        >
          <span className="truncate font-mono">Target: {selectedFolder}/</span>
          <button
            type="button"
            onClick={() => onSelectFolder('')}
            className="shrink-0 hover:underline"
            style={{ color: 'var(--accent-text)' }}
          >
            Root
          </button>
        </div>
      )}
    </aside>
  );
}
