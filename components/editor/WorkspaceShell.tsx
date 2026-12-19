'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Eye,
  Maximize2,
  Minimize2,
  PanelLeft,
  Plus,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import {
  addBackendFile,
  addBackendFolder,
  deleteBackendFile,
  deleteBackendFolder,
  generateUniqueFilePath,
  getBaseName,
  getParentFolder,
  hydrateBackendWorkspace,
  renameBackendFile,
  renameBackendFolder,
} from '@/lib/backend-files';
import { buildPreviewDocument } from '@/lib/preview-builder';
import { DEFAULT_SETTINGS } from '@/lib/defaults';
import { BACKEND_LANGUAGES, getBackendLanguage } from '@/lib/languages';
import { detectStdinRequirement, type TerminalInputEntry } from '@/lib/stdin-detect';
import type {
  BackendFile,
  BackendLanguage,
  BackendRunResult,
  EditorSettings,
  LayoutPreset,
  MobileTab,
  PanelKey,
  PenKind,
  PublicUser,
  RuntimeErrorItem,
  VisibleEditors,
} from '@/lib/types';
import { MAX_TOTAL_CHARS, clampFontSize } from '@/lib/validation';
import { AuthModal } from '../auth/AuthModal';
import { LanguageIcon } from '../ui/LanguageIcons';
import { BackendFileExplorer } from './BackendFileExplorer';
import { BackendOutputPane } from './BackendOutputPane';
import { CodeMirrorPanel, formatCode } from './CodeMirrorPanel';
import { LimitDialog } from './LimitDialog';
import { NewPenChooserModal } from './NewPenChooser';
import { PreviewPane } from './PreviewPane';
import { SettingsPopover } from './SettingsPopover';
import { ShareModal } from './ShareModal';
import { StatusFooter } from './StatusFooter';
import { TopBar, type SaveStatus } from './TopBar';
import { checkSyntax } from './syntax-check';

const SETTINGS_KEY = 'codeman:settings';
const OWNER_KEYS_STORAGE = 'codeman:ownerKeys';
const SPLIT_RATIO_STORAGE = 'codeman:splitRatio';
const BACKEND_SPLIT_RATIO_STORAGE = 'codeman:backendSplitRatio';
const SIDEBAR_WIDTH_STORAGE = 'codeman:sidebarWidth';
const DEFAULT_SIDEBAR_WIDTH = 220;
const MIN_SIDEBAR_WIDTH = 150;
const MAX_SIDEBAR_WIDTH = 480;

const PANEL_TABS: ReadonlyArray<{ key: PanelKey; label: string }> = [
  { key: 'html', label: 'HTML' },
  { key: 'css', label: 'CSS' },
  { key: 'js', label: 'JS' },
];

interface WorkspaceShellProps {
  initialPenId?: string | null;
  initialTitle?: string;
  initialKind?: PenKind;
  initialLanguage?: BackendLanguage | null;
  initialHtml: string;
  initialCss: string;
  initialJs: string;
  initialCode?: string;
  initialFiles?: BackendFile[];
  initialFolders?: string[];
  initialUser: PublicUser | null;
  initialOwnerUserId?: string | null;
  initialLayout: LayoutPreset;
  initialEditors: VisibleEditors;
  initialTab?: PanelKey;
}

function readOwnerKeys(): Record<string, string> {
  try {
    const raw = localStorage.getItem(OWNER_KEYS_STORAGE);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveOwnerKey(penId: string, ownerKey: string): void {
  try {
    const current = readOwnerKeys();
    current[penId] = ownerKey;
    localStorage.setItem(OWNER_KEYS_STORAGE, JSON.stringify(current));
  } catch {
    // Ignore storage quota issues.
  }
}

function resolveDefaultCodeTab(editors: VisibleEditors, explicitTab?: PanelKey): PanelKey {
  if (explicitTab) return explicitTab;
  if (editors.html) return 'html';
  if (editors.css) return 'css';
  if (editors.js) return 'js';
  return 'html';
}

export function WorkspaceShell({
  initialPenId = null,
  initialTitle = 'Untitled',
  initialKind = 'frontend',
  initialLanguage = null,
  initialHtml,
  initialCss,
  initialJs,
  initialCode = '',
  initialFiles,
  initialFolders,
  initialUser,
  initialOwnerUserId = null,
  initialLayout,
  initialEditors,
  initialTab,
}: WorkspaceShellProps) {
  const router = useRouter();
  const isBackend = initialKind === 'backend';
  const defaultCodeTab = resolveDefaultCodeTab(initialEditors, initialTab);

  const initialBackendWs = useMemo(
    () =>
      isBackend
        ? hydrateBackendWorkspace({
            language: initialLanguage,
            code: initialCode,
            files: initialFiles ?? null,
            folders: initialFolders ?? null,
          })
        : { files: [] as BackendFile[], folders: [] as string[] },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [penId, setPenId] = useState<string | null>(initialPenId);
  const [title, setTitle] = useState<string>(initialTitle);
  const [html, setHtml] = useState<string>(initialHtml);
  const [css, setCss] = useState<string>(initialCss);
  const [js, setJs] = useState<string>(initialJs);
  const [backendFiles, setBackendFiles] = useState<BackendFile[]>(initialBackendWs.files);
  const [backendFolders, setBackendFolders] = useState<string[]>(initialBackendWs.folders);
  const [activeFileId, setActiveFileId] = useState<string>(
    () => initialBackendWs.files[0]?.id ?? ''
  );
  const [openTabIds, setOpenTabIds] = useState<string[]>(() =>
    initialBackendWs.files.map((f) => f.id)
  );
  const [explorerOpen, setExplorerOpen] = useState<boolean>(true);
  const [mobileExplorerOpen, setMobileExplorerOpen] = useState<boolean>(false);
  const [selectedFolder, setSelectedFolder] = useState<string>('');
  const [fileError, setFileError] = useState<string | null>(null);
  const [addLangMenuOpen, setAddLangMenuOpen] = useState<boolean>(false);
  const [renamingTabId, setRenamingTabId] = useState<string | null>(null);
  const [draftTabPath, setDraftTabPath] = useState<string>('');
  const [lastRanPath, setLastRanPath] = useState<string | null>(null);
  const [awaitingInput, setAwaitingInput] = useState<boolean>(false);
  const [pendingInputPrompts, setPendingInputPrompts] = useState<string[]>([]);
  const [lastInputEntries, setLastInputEntries] = useState<TerminalInputEntry[]>([]);
  const [running, setRunning] = useState<boolean>(false);
  const [runResult, setRunResult] = useState<BackendRunResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [newPenModalOpen, setNewPenModalOpen] = useState<boolean>(false);
  const addLangMenuRef = useRef<HTMLDivElement | null>(null);

  const [user, setUser] = useState<PublicUser | null>(initialUser);
  const [ownerUserId, setOwnerUserId] = useState<string | null>(initialOwnerUserId);
  const [layout, setLayout] = useState<LayoutPreset>(initialLayout);
  const [settings, setSettings] = useState<EditorSettings>(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const [activeCodeTab, setActiveCodeTab] = useState<PanelKey>(defaultCodeTab);
  const [mobileTab, setMobileTab] = useState<MobileTab>(defaultCodeTab);
  const [editorFullscreen, setEditorFullscreen] = useState(false);
  const [splitRatio, setSplitRatio] = useState<number>(isBackend ? 65 : 50);
  const [draggingSplit, setDraggingSplit] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState<number>(DEFAULT_SIDEBAR_WIDTH);
  const [draggingSidebar, setDraggingSidebar] = useState(false);

  const [formatting, setFormatting] = useState(false);
  const [errorPopoverOpen, setErrorPopoverOpen] = useState(false);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>(initialPenId ? 'saved' : 'unsaved');
  const [bannerError, setBannerError] = useState<{
    message: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);
  const [claimBannerCount, setClaimBannerCount] = useState<number>(0);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [limitDialogOpen, setLimitDialogOpen] = useState(false);

  const [activity, setActivity] = useState('Ready');
  const [runtimeErrors, setRuntimeErrors] = useState<RuntimeErrorItem[]>([]);
  const [previewDoc, setPreviewDoc] = useState<string>(() =>
    isBackend
      ? ''
      : buildPreviewDocument({
          html: initialHtml,
          css: initialCss,
          js: initialJs,
          disableJs: false,
        })
  );

  const activeFile = useMemo(
    () =>
      isBackend
        ? backendFiles.find((f) => f.id === activeFileId) ?? backendFiles[0] ?? null
        : null,
    [isBackend, backendFiles, activeFileId]
  );
  const backendLanguage: BackendLanguage = activeFile?.language ?? initialLanguage ?? 'python';
  const backendSpec = useMemo(
    () => getBackendLanguage(backendLanguage),
    [backendLanguage]
  );

  const openFiles = useMemo(() => {
    if (!isBackend) return [] as BackendFile[];
    const byId = new Map(backendFiles.map((f) => [f.id, f]));
    const list = openTabIds.map((id) => byId.get(id)).filter((f): f is BackendFile => Boolean(f));
    if (list.length === 0 && backendFiles[0]) {
      return [backendFiles[0]];
    }
    return list;
  }, [isBackend, backendFiles, openTabIds]);

  const duplicateBaseNames = useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of openFiles) {
      const base = getBaseName(f.path).toLowerCase();
      counts.set(base, (counts.get(base) ?? 0) + 1);
    }
    const dups = new Set<string>();
    for (const [name, count] of counts.entries()) {
      if (count > 1) dups.add(name);
    }
    return dups;
  }, [openFiles]);

  const outerMainRef = useRef<HTMLDivElement | null>(null);
  const mainRef = useRef<HTMLDivElement | null>(null);
  const splitRatioRef = useRef<number>(isBackend ? 65 : 50);
  const sidebarWidthRef = useRef<number>(DEFAULT_SIDEBAR_WIDTH);
  const hasHydratedCodeChangeRef = useRef(false);
  const hasMountedAutoSaveRef = useRef(false);

  splitRatioRef.current = splitRatio;
  sidebarWidthRef.current = sidebarWidth;

  const htmlSyntaxError = useMemo(() => (isBackend ? null : checkSyntax('html', html)), [isBackend, html]);
  const cssSyntaxError = useMemo(() => (isBackend ? null : checkSyntax('css', css)), [isBackend, css]);
  const jsSyntaxError = useMemo(() => (isBackend ? null : checkSyntax('js', js)), [isBackend, js]);
  const syntaxErrorsByPanel = useMemo(
    () => ({
      html: htmlSyntaxError,
      css: cssSyntaxError,
      js: jsSyntaxError,
    }),
    [htmlSyntaxError, cssSyntaxError, jsSyntaxError]
  );
  const hasSyntaxError = !isBackend && Boolean(htmlSyntaxError || cssSyntaxError || jsSyntaxError);
  const activeSyntaxError = isBackend ? null : syntaxErrorsByPanel[activeCodeTab];

  const totalChars = isBackend
    ? backendFiles.reduce((sum, f) => sum + f.content.length, 0)
    : html.length + css.length + js.length;
  const overLimit = totalChars > MAX_TOTAL_CHARS;

  const [localOwnerKeys, setLocalOwnerKeys] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      const rawSettings = localStorage.getItem(SETTINGS_KEY);
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings) as Partial<EditorSettings>;
        const next: EditorSettings = {
          theme: parsed.theme === 'light' ? 'light' : 'dark',
          wordWrap: Boolean(parsed.wordWrap),
          fontSize: clampFontSize(typeof parsed.fontSize === 'number' ? parsed.fontSize : 14),
          autoUpdate: parsed.autoUpdate !== undefined ? Boolean(parsed.autoUpdate) : true,
          disableJs: Boolean(parsed.disableJs),
        };
        setSettings(next);
        document.documentElement.setAttribute('data-theme', next.theme);
      }
      const ratioStorageKey = isBackend ? BACKEND_SPLIT_RATIO_STORAGE : SPLIT_RATIO_STORAGE;
      const rawRatio = localStorage.getItem(ratioStorageKey);
      if (rawRatio) {
        const num = Number(rawRatio);
        if (Number.isFinite(num) && num >= 20 && num <= 80) {
          setSplitRatio(num);
          splitRatioRef.current = num;
        }
      }
      const rawSidebarWidth = localStorage.getItem(SIDEBAR_WIDTH_STORAGE);
      if (rawSidebarWidth) {
        const width = Number(rawSidebarWidth);
        if (Number.isFinite(width) && width >= MIN_SIDEBAR_WIDTH && width <= MAX_SIDEBAR_WIDTH) {
          setSidebarWidth(width);
          sidebarWidthRef.current = width;
        }
      }
      const keys = readOwnerKeys();
      setLocalOwnerKeys(keys);
      if (initialUser && Object.keys(keys).length > 0) {
        setClaimBannerCount(Object.keys(keys).length);
      }
    } catch {
      // Ignore storage access errors.
    } finally {
      setSettingsLoaded(true);
    }
  }, [initialUser, isBackend]);

  const updateSettings = useCallback((patch: Partial<EditorSettings>) => {
    setSettings((prev) => {
      const next = {
        ...prev,
        ...patch,
        fontSize: clampFontSize(patch.fontSize ?? prev.fontSize),
      };
      document.documentElement.setAttribute('data-theme', next.theme);
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error.
      }
      return next;
    });
  }, []);

  const selectCodeTab = useCallback((tab: PanelKey) => {
    setActiveCodeTab(tab);
    setMobileTab(tab);
    setErrorPopoverOpen(false);
  }, []);

  const rebuildPreview = useCallback(
    (force = false) => {
      if (isBackend) return;
      if (!force && hasSyntaxError) {
        setActivity('Preview paused: fix syntax error');
        return;
      }
      setActivity('Rebuilding preview...');
      setRuntimeErrors([]);
      const nextDoc = buildPreviewDocument({
        html,
        css,
        js,
        disableJs: settings.disableJs,
      });
      setPreviewDoc(nextDoc);
      const timeLabel = new Date().toLocaleTimeString('en-GB', { hour12: false });
      setActivity(`Built at ${timeLabel}`);
    },
    [isBackend, html, css, js, settings.disableJs, hasSyntaxError]
  );

  const executeBackendCode = useCallback(
    async (stdinValue: string, entries: TerminalInputEntry[] = []) => {
      if (!isBackend || running || !activeFile) return;

      const spec = getBackendLanguage(activeFile.language);
      setAwaitingInput(false);
      setRunning(true);
      setRunError(null);
      setLastInputEntries(entries);
      setActivity(`Running ${activeFile.path} (${spec.label})...`);
      setMobileTab('result');

      try {
        const res = await fetch('/api/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: activeFile.language,
            code: activeFile.content,
            stdin: stdinValue,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as BackendRunResult & { error?: string };
        if (!res.ok) {
          setRunResult(null);
          setRunError(data.error || 'Failed to execute code.');
          setActivity('Execution failed');
          return;
        }

        setRunResult(data);
        setLastRanPath(activeFile.path);
        const timing = data.timeSec ? ` in ${data.timeSec}s` : '';
        setActivity(`${activeFile.path}: ${data.statusDescription}${timing}`);
      } catch {
        setRunResult(null);
        setRunError('Network error while contacting the code runner.');
        setActivity('Execution failed');
      } finally {
        setRunning(false);
      }
    },
    [isBackend, running, activeFile]
  );

  const handleRunBackend = useCallback(() => {
    if (!isBackend || running || !activeFile) return;
    if (!activeFile.content.trim()) {
      setAwaitingInput(false);
      setRunError(`Code in ${activeFile.path} cannot be empty.`);
      setRunResult(null);
      setActivity('Cannot run empty code');
      return;
    }

    const detection = detectStdinRequirement(activeFile.language, activeFile.content);
    if (detection.needsInput) {
      setRunError(null);
      setPendingInputPrompts(detection.prompts);
      setAwaitingInput(true);
      setMobileTab('result');
      setActivity(`Waiting for input (${activeFile.path})...`);
      return;
    }

    void executeBackendCode('');
  }, [isBackend, running, activeFile, executeBackendCode]);

  useEffect(() => {
    if (!addLangMenuOpen) return;
    function onMouseDown(event: MouseEvent) {
      if (addLangMenuRef.current && !addLangMenuRef.current.contains(event.target as Node)) {
        setAddLangMenuOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setAddLangMenuOpen(false);
    }
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [addLangMenuOpen]);

  useEffect(() => {
    if (isBackend) return;
    if (!hasHydratedCodeChangeRef.current) {
      hasHydratedCodeChangeRef.current = true;
      return;
    }
    if (!settings.autoUpdate) return;
    if (hasSyntaxError) {
      setActivity('Preview paused: fix syntax error');
      return;
    }
    const timer = setTimeout(() => {
      rebuildPreview(false);
    }, 800);
    return () => clearTimeout(timer);
  }, [isBackend, html, css, js, settings.autoUpdate, settings.disableJs, hasSyntaxError, rebuildPreview]);

  useEffect(() => {
    if (!settingsLoaded || isBackend) return;
    rebuildPreview(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.disableJs]);

  useEffect(() => {
    if (!editorFullscreen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setEditorFullscreen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editorFullscreen]);

  const performSave = useCallback(
    async (forceCreateNew = false) => {
      if (overLimit) {
        setLimitDialogOpen(true);
        return;
      }
      setBannerError(null);
      setSaveStatus('saving');
      setActivity('Saving pen...');

      const currentOwnerKey = penId ? localOwnerKeys[penId] : undefined;
      const canUpdateExisting =
        !forceCreateNew &&
        Boolean(penId) &&
        (Boolean(currentOwnerKey) || (Boolean(user) && ownerUserId === user?.id));

      const payload = isBackend
        ? {
            title,
            kind: 'backend' as const,
            language: activeFile?.language ?? backendLanguage,
            code: activeFile?.content ?? '',
            files: backendFiles,
            folders: backendFolders,
          }
        : { title, kind: 'frontend' as const, html, css, js };

      try {
        if (canUpdateExisting && penId) {
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (currentOwnerKey) headers['X-Owner-Key'] = currentOwnerKey;

          const res = await fetch(`/api/pens/${penId}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify(payload),
          });
          const data = (await res.json().catch(() => ({}))) as { error?: string };

          if (res.status === 403) {
            setSaveStatus('error');
            setBannerError({
              message: 'You do not have permission to overwrite this pen.',
              actionLabel: 'Save as New Pen',
              onAction: () => performSave(true),
            });
            return;
          }
          if (!res.ok) {
            setSaveStatus('error');
            setBannerError({
              message: data.error || 'Failed to save pen.',
              actionLabel: 'Retry',
              onAction: () => performSave(false),
            });
            return;
          }

          setSaveStatus('saved');
          setActivity('Saved changes');
          return;
        }

        const res = await fetch('/api/pens', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = (await res.json().catch(() => ({}))) as {
          id?: string;
          ownerKey?: string;
          error?: string;
        };

        if (res.status === 429) {
          setSaveStatus('error');
          setBannerError({
            message:
              data.error ||
              'Save limit reached (30 pens/hour). Wait a moment and try again.',
          });
          return;
        }

        if (!res.ok || !data.id || !data.ownerKey) {
          setSaveStatus('error');
          setBannerError({
            message: data.error || 'Failed to save pen.',
            actionLabel: 'Retry',
            onAction: () => performSave(forceCreateNew),
          });
          return;
        }

        saveOwnerKey(data.id, data.ownerKey);
        setLocalOwnerKeys((prev) => ({ ...prev, [data.id!]: data.ownerKey! }));
        setPenId(data.id);
        if (user) setOwnerUserId(user.id);
        setSaveStatus('saved');
        setActivity(`Saved to /s/${data.id}`);
        window.history.replaceState(null, '', `/s/${data.id}`);
      } catch {
        setSaveStatus('error');
        setBannerError({
          message: 'Network error while saving. Your code is safe in the editor.',
          actionLabel: 'Retry',
          onAction: () => performSave(forceCreateNew),
        });
      }
    },
    [
      overLimit,
      penId,
      localOwnerKeys,
      user,
      ownerUserId,
      isBackend,
      activeFile,
      backendLanguage,
      backendFiles,
      backendFolders,
      title,
      html,
      css,
      js,
    ]
  );

  useEffect(() => {
    if (!hasMountedAutoSaveRef.current) {
      hasMountedAutoSaveRef.current = true;
      return;
    }
    setSaveStatus('unsaved');
    if (!penId || overLimit) return;
    const isOwner = Boolean(localOwnerKeys[penId]) || (Boolean(user) && ownerUserId === user?.id);
    if (!isOwner) return;

    const timer = setTimeout(() => {
      void performSave(false);
    }, 2000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [html, css, js, backendFiles, backendFolders, title]);

  // Global keyboard shortcuts (Ctrl/Cmd+S, Ctrl/Cmd+Enter, Alt+1/2/3).
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!isBackend && event.altKey && !event.ctrlKey && !event.metaKey) {
        if (event.key === '1') {
          event.preventDefault();
          selectCodeTab('html');
          return;
        }
        if (event.key === '2') {
          event.preventDefault();
          selectCodeTab('css');
          return;
        }
        if (event.key === '3') {
          event.preventDefault();
          selectCodeTab('js');
          return;
        }
      }

      const mod = event.ctrlKey || event.metaKey;
      if (!mod) return;
      if (event.key.toLowerCase() === 's') {
        event.preventDefault();
        void performSave(false);
      } else if (event.key === 'Enter') {
        if (isBackend && awaitingInput) return;
        event.preventDefault();
        if (isBackend) {
          handleRunBackend();
        } else {
          rebuildPreview(true);
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isBackend, awaitingInput, performSave, rebuildPreview, handleRunBackend, selectCodeTab]);

  // Drag resizer logic (editor vs preview/terminal).
  useEffect(() => {
    if (!draggingSplit) return;
    function onPointerMove(event: PointerEvent) {
      const container = mainRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      let ratio = 50;
      if (layout === 'top') {
        ratio = ((event.clientY - rect.top) / rect.height) * 100;
      } else if (layout === 'right') {
        ratio = ((rect.right - event.clientX) / rect.width) * 100;
      } else {
        ratio = ((event.clientX - rect.left) / rect.width) * 100;
      }
      const clamped = Math.min(80, Math.max(20, Math.round(ratio * 10) / 10));
      splitRatioRef.current = clamped;
      setSplitRatio(clamped);
    }
    function onPointerUp() {
      setDraggingSplit(false);
      try {
        const storageKey = isBackend ? BACKEND_SPLIT_RATIO_STORAGE : SPLIT_RATIO_STORAGE;
        localStorage.setItem(storageKey, String(splitRatioRef.current));
      } catch {
        // Ignore storage error.
      }
    }
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [draggingSplit, layout, isBackend]);

  // Drag resizer logic (backend sidebar width).
  useEffect(() => {
    if (!draggingSidebar) return;
    function onPointerMove(event: PointerEvent) {
      const outer = outerMainRef.current;
      if (!outer) return;
      const rect = outer.getBoundingClientRect();
      const maxAllowed = Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, rect.width - 320));
      const rawWidth = event.clientX - rect.left;
      const clamped = Math.min(maxAllowed, Math.max(MIN_SIDEBAR_WIDTH, Math.round(rawWidth)));
      sidebarWidthRef.current = clamped;
      setSidebarWidth(clamped);
    }
    function onPointerUp() {
      setDraggingSidebar(false);
      try {
        localStorage.setItem(SIDEBAR_WIDTH_STORAGE, String(sidebarWidthRef.current));
      } catch {
        // Ignore storage error.
      }
    }
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [draggingSidebar]);

  async function handleFormatActiveTab() {
    if (formatting) return;
    if (isBackend) {
      if (!activeFile || !backendSpec.supportsPrettier) return;
      setFormatting(true);
      setActivity(`Formatting ${activeFile.path}...`);
      try {
        const formatted = await formatCode(activeFile.language, activeFile.content);
        if (formatted !== activeFile.content) {
          updateBackendFileContent(activeFile.id, formatted);
        }
        setActivity(`Formatted ${activeFile.path}`);
      } catch {
        setActivity(`Unable to format ${activeFile.path}`);
      } finally {
        setFormatting(false);
      }
      return;
    }

    const label = activeCodeTab.toUpperCase();
    const current = activeCodeTab === 'html' ? html : activeCodeTab === 'css' ? css : js;
    setFormatting(true);
    setActivity(`Formatting ${label}...`);
    try {
      const formatted = await formatCode(activeCodeTab, current);
      if (formatted !== current) {
        if (activeCodeTab === 'html') setHtml(formatted);
        else if (activeCodeTab === 'css') setCss(formatted);
        else setJs(formatted);
      }
      setActivity(`Formatted ${label}`);
    } catch {
      setActivity(`Unable to format ${label}`);
    } finally {
      setFormatting(false);
    }
  }

  function updateBackendFileContent(fileId: string, nextContent: string) {
    setBackendFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, content: nextContent } : f))
    );
  }

  function openBackendFile(fileId: string) {
    setAwaitingInput(false);
    setOpenTabIds((prev) => (prev.includes(fileId) ? prev : [...prev, fileId]));
    setActiveFileId(fileId);
    setMobileTab('html');
    setMobileExplorerOpen(false);
  }

  function closeBackendTab(fileId: string) {
    setAwaitingInput(false);
    setOpenTabIds((prev) => {
      if (prev.length <= 1) return prev;
      const idx = prev.indexOf(fileId);
      const next = prev.filter((id) => id !== fileId);
      if (activeFileId === fileId) {
        const fallback = next[Math.max(0, idx - 1)] ?? next[0];
        if (fallback) setActiveFileId(fallback);
      }
      return next;
    });
  }

  function handleAddBackendFile(options: {
    language: BackendLanguage;
    path?: string;
    folder?: string;
  }): boolean {
    const res = addBackendFile(
      { files: backendFiles, folders: backendFolders },
      { ...options, content: '' }
    );
    if (!res.ok) {
      setFileError(res.error);
      return false;
    }
    setFileError(null);
    setBackendFiles(res.data.files);
    setBackendFolders(res.data.folders);
    if (res.createdFile) {
      setOpenTabIds((prev) => [...prev, res.createdFile!.id]);
      setActiveFileId(res.createdFile.id);
      setMobileTab('html');
      setMobileExplorerOpen(false);
      setActivity(`Created ${res.createdFile.path}`);
    }
    return true;
  }

  function handleAddBackendFolder(folderPath: string): boolean {
    const res = addBackendFolder(
      { files: backendFiles, folders: backendFolders },
      folderPath
    );
    if (!res.ok) {
      setFileError(res.error);
      return false;
    }
    setFileError(null);
    setBackendFolders(res.data.folders);
    if (res.createdFolder) {
      setActivity(`Created folder ${res.createdFolder}`);
    }
    return true;
  }

  function handleRenameBackendFile(fileId: string, newPath: string): boolean {
    const res = renameBackendFile(
      { files: backendFiles, folders: backendFolders },
      fileId,
      newPath
    );
    if (!res.ok) {
      setFileError(res.error);
      return false;
    }
    setFileError(null);
    setBackendFiles(res.data.files);
    setBackendFolders(res.data.folders);
    setActivity(`Renamed file to ${newPath}`);
    return true;
  }

  function handleRenameBackendFolder(oldFolder: string, newFolder: string): boolean {
    const res = renameBackendFolder(
      { files: backendFiles, folders: backendFolders },
      oldFolder,
      newFolder
    );
    if (!res.ok) {
      setFileError(res.error);
      return false;
    }
    setFileError(null);
    setBackendFiles(res.data.files);
    setBackendFolders(res.data.folders);
    if (selectedFolder === oldFolder) setSelectedFolder(newFolder);
    setActivity(`Renamed folder to ${newFolder}`);
    return true;
  }

  function handleDeleteBackendFile(fileId: string) {
    const res = deleteBackendFile({ files: backendFiles, folders: backendFolders }, fileId);
    if (!res.ok) {
      setFileError(res.error);
      return;
    }
    setAwaitingInput(false);
    setFileError(null);
    setBackendFiles(res.data.files);
    setOpenTabIds((prev) => {
      const next = prev.filter((id) => id !== fileId);
      if (next.length === 0 && res.data.files[0]) {
        setActiveFileId(res.data.files[0].id);
        return [res.data.files[0].id];
      }
      if (activeFileId === fileId) {
        setActiveFileId(next[0] ?? res.data.files[0]?.id ?? '');
      }
      return next;
    });
    setActivity('Deleted file');
  }

  function handleDeleteBackendFolder(folderPath: string) {
    const res = deleteBackendFolder({ files: backendFiles, folders: backendFolders }, folderPath);
    if (!res.ok) {
      setFileError(res.error);
      return;
    }
    setAwaitingInput(false);
    setFileError(null);
    setBackendFiles(res.data.files);
    setBackendFolders(res.data.folders);
    if (
      selectedFolder &&
      (selectedFolder === folderPath || selectedFolder.startsWith(`${folderPath}/`))
    ) {
      setSelectedFolder('');
    }
    const remainingIds = new Set(res.data.files.map((f) => f.id));
    setOpenTabIds((prev) => {
      const next = prev.filter((id) => remainingIds.has(id));
      const ensured = next.length > 0 ? next : [res.data.files[0].id];
      if (!remainingIds.has(activeFileId)) {
        setActiveFileId(ensured[0]);
      }
      return ensured;
    });
    setActivity(`Deleted folder ${folderPath}`);
  }

  function commitTabRename() {
    if (!renamingTabId) return;
    const trimmed = draftTabPath.trim();
    if (!trimmed) {
      setRenamingTabId(null);
      return;
    }
    const ok = handleRenameBackendFile(renamingTabId, trimmed);
    if (ok) {
      setRenamingTabId(null);
    }
  }

  async function handleClaimAnonymousPens() {
    const keys = readOwnerKeys();
    const claims = Object.entries(keys).map(([id, ownerKey]) => ({ id, ownerKey }));
    if (claims.length === 0) {
      setClaimBannerCount(0);
      return;
    }
    try {
      const res = await fetch('/api/pens/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ claims }),
      });
      if (res.ok) {
        const data = (await res.json()) as { count: number };
        setClaimBannerCount(0);
        setActivity(`Claimed ${data.count} pen${data.count === 1 ? '' : 's'} to your account`);
      }
    } catch {
      setActivity('Failed to claim saved pens');
    }
  }

  async function handleSignOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setClaimBannerCount(0);
  }

  const handleRuntimeError = useCallback((err: { message: string; line: number }) => {
    setRuntimeErrors((prev) => [
      ...prev.slice(-19),
      { id: `${Date.now()}-${Math.random()}`, message: err.message, line: err.line },
    ]);
  }, []);

  function handleTabKeyDown(event: React.KeyboardEvent, index: number) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (index + delta + PANEL_TABS.length) % PANEL_TABS.length;
    selectCodeTab(PANEL_TABS[nextIdx].key);
  }

  const isTopLayout = layout === 'top';
  const isRightLayout = layout === 'right';
  const editorOrderClass = isRightLayout ? 'md:order-3' : 'md:order-1';
  const previewOrderClass = isRightLayout ? 'md:order-1' : 'md:order-3';

  return (
    <div
      className={`flex h-dvh w-full flex-col overflow-hidden ${
        draggingSidebar || draggingSplit ? 'select-none' : ''
      }`}
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <TopBar
        title={title}
        onTitleChange={setTitle}
        kind={initialKind}
        onNewPen={() => setNewPenModalOpen(true)}
        saveStatus={saveStatus}
        onSave={() => void performSave(false)}
        saveDisabled={overLimit || saveStatus === 'saving'}
        onRun={() => (isBackend ? void handleRunBackend() : rebuildPreview(true))}
        isRunning={running}
        autoUpdate={settings.autoUpdate}
        canShare={Boolean(penId)}
        onOpenShare={() => setShareOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        layout={layout}
        onLayoutChange={setLayout}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        onSignOut={() => void handleSignOut()}
        hasClaimablePens={Object.keys(localOwnerKeys).length > 0}
        onClaimPens={() => void handleClaimAnonymousPens()}
      />

      {bannerError && (
        <div
          role="alert"
          className="flex shrink-0 items-center justify-between gap-3 px-3 py-2 text-[13px]"
          style={{
            backgroundColor: 'var(--status-error-bg)',
            borderBottom: '1px solid var(--status-error)',
            color: 'var(--status-error)',
          }}
        >
          <span>{bannerError.message}</span>
          <div className="flex shrink-0 items-center gap-2">
            {bannerError.actionLabel && bannerError.onAction && (
              <button
                type="button"
                onClick={bannerError.onAction}
                className="rounded-[4px] px-2.5 py-1 text-[12px] font-medium"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-on-solid)',
                }}
              >
                {bannerError.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => setBannerError(null)}
              className="rounded-[4px] px-2 py-1 text-[12px] font-medium hover:underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {user && claimBannerCount > 0 && (
        <div
          className="flex shrink-0 items-center justify-between gap-3 px-3 py-1.5 text-[12px]"
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            borderBottom: '1px solid var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <span>
            You have {claimBannerCount} anonymous pen{claimBannerCount === 1 ? '' : 's'} saved in this browser.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleClaimAnonymousPens()}
              className="rounded-[4px] px-2.5 py-1 font-medium"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-on-solid)',
              }}
            >
              Claim Saved Pens
            </button>
            <button
              type="button"
              onClick={() => setClaimBannerCount(0)}
              className="px-1.5 py-1 hover:underline"
              style={{ color: 'var(--text-muted)' }}
            >
              Later
            </button>
          </div>
        </div>
      )}

      {/* Mobile top switcher (<= 768px) */}
      {isBackend ? (
        <nav
          aria-label="Workspace panels"
          className="grid h-11 shrink-0 grid-cols-2 md:hidden"
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => setMobileTab('html')}
            aria-pressed={mobileTab !== 'result'}
            className="ui-transition flex h-full items-center justify-center gap-1.5 text-[12px] font-medium"
            style={{
              backgroundColor: mobileTab !== 'result' ? 'var(--accent-subtle)' : 'transparent',
              color: mobileTab !== 'result' ? 'var(--text-primary)' : 'var(--text-secondary)',
              borderBottom: mobileTab !== 'result' ? '2px solid var(--accent)' : '2px solid transparent',
            }}
          >
            <LanguageIcon panel={backendLanguage} size={15} />
            <span className="truncate max-w-[140px] font-mono">
              {activeFile ? getBaseName(activeFile.path) : backendSpec.filename}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('result')}
            aria-pressed={mobileTab === 'result'}
            className="ui-transition flex h-full items-center justify-center gap-1.5 text-[12px] font-medium"
            style={{
              backgroundColor: mobileTab === 'result' ? 'var(--accent-subtle)' : 'transparent',
              color: mobileTab === 'result' ? 'var(--text-primary)' : 'var(--text-secondary)',
              borderBottom: mobileTab === 'result' ? '2px solid var(--accent)' : '2px solid transparent',
            }}
          >
            <Terminal width={15} height={15} aria-hidden="true" />
            <span>Output</span>
          </button>
        </nav>
      ) : (
        <nav
          aria-label="Workspace panels"
          className="grid h-11 shrink-0 grid-cols-4 md:hidden"
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          {PANEL_TABS.map(({ key, label }) => {
            const active = mobileTab === key;
            const hasErr = Boolean(syntaxErrorsByPanel[key]);
            return (
              <button
                key={key}
                type="button"
                onClick={() => selectCodeTab(key)}
                aria-pressed={active}
                className="ui-transition flex h-full items-center justify-center gap-1.5 text-[12px] font-medium"
                style={{
                  backgroundColor: active ? 'var(--accent-subtle)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent',
                }}
              >
                <LanguageIcon panel={key} size={15} />
                <span>{label}</span>
                {hasErr && (
                  <span
                    aria-label="Syntax error"
                    className="inline-block h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: 'var(--status-error)' }}
                  />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileTab('result')}
            aria-pressed={mobileTab === 'result'}
            className="ui-transition flex h-full items-center justify-center gap-1.5 text-[12px] font-medium"
            style={{
              backgroundColor: mobileTab === 'result' ? 'var(--accent-subtle)' : 'transparent',
              color: mobileTab === 'result' ? 'var(--text-primary)' : 'var(--text-secondary)',
              borderBottom: mobileTab === 'result' ? '2px solid var(--accent)' : '2px solid transparent',
            }}
          >
            <Eye width={15} height={15} aria-hidden="true" />
            <span>Result</span>
          </button>
        </nav>
      )}

      {(() => {
        const editorAndOutput = (
          <>
            {/* Single Tabbed Editor Pane */}
            <section
              aria-label="Code editor"
              style={{
                flexBasis: editorFullscreen ? '100%' : `${splitRatio}%`,
                backgroundColor: 'var(--bg-surface-1)',
                border: '1px solid var(--border-subtle)',
              }}
              className={`${editorOrderClass} ${
                mobileTab === 'result' && !editorFullscreen ? 'hidden md:flex' : 'flex'
              } min-h-0 min-w-0 shrink-0 flex-1 md:flex-initial flex-col overflow-hidden`}
            >
          {/* Unified Tab Bar with Language Logos on Left */}
          <div
            className="flex h-10 shrink-0 items-center justify-between gap-1 select-none"
            style={{
              backgroundColor: 'var(--bg-surface-2)',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            {isBackend ? (
              <div className="flex h-full min-w-0 flex-1 items-stretch">
                <button
                  type="button"
                  onClick={() => {
                    if (window.innerWidth < 768) {
                      setMobileExplorerOpen((prev) => !prev);
                    } else {
                      setExplorerOpen((prev) => !prev);
                    }
                  }}
                  title="Toggle Files sidebar"
                  aria-label="Toggle Files sidebar"
                  className="ui-transition inline-flex h-full w-9 shrink-0 items-center justify-center hover:bg-[var(--bg-surface-3)]"
                  style={{
                    color: explorerOpen ? 'var(--accent-text)' : 'var(--text-secondary)',
                    borderRight: '1px solid var(--border-subtle)',
                  }}
                >
                  <PanelLeft width={15} height={15} />
                </button>

                <div
                  role="tablist"
                  aria-label="Open backend files"
                  className="flex h-full min-w-0 items-stretch overflow-x-auto"
                >
                  {openFiles.map((file) => {
                    const active = activeFile?.id === file.id;
                    const base = getBaseName(file.path);
                    const parent = getParentFolder(file.path);
                    const displayLabel =
                      parent && duplicateBaseNames.has(base.toLowerCase())
                        ? `${parent.split('/').pop()}/${base}`
                        : base;
                    const isRenaming = renamingTabId === file.id;

                    return (
                      <div
                        key={file.id}
                        role="tab"
                        aria-selected={active}
                        title={file.path}
                        className="group ui-transition inline-flex h-full shrink-0 items-center gap-1.5 pl-2.5 pr-1.5 text-[12px] font-medium hover:bg-[var(--bg-surface-3)]"
                        style={{
                          backgroundColor: active ? 'var(--bg-surface-1)' : 'transparent',
                          color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                          borderRight: '1px solid var(--border-subtle)',
                          borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent',
                        }}
                      >
                        <LanguageIcon panel={file.language} size={14} />
                        {isRenaming ? (
                          <input
                            type="text"
                            value={draftTabPath}
                            autoFocus
                            aria-label="Rename active tab file path"
                            onChange={(e) => setDraftTabPath(e.target.value)}
                            onBlur={commitTabRename}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitTabRename();
                              if (e.key === 'Escape') {
                                setFileError(null);
                                setRenamingTabId(null);
                              }
                            }}
                            className="h-6 w-32 rounded-[4px] px-1.5 font-mono text-[12px]"
                            style={{
                              backgroundColor: 'var(--bg-surface-2)',
                              color: 'var(--text-primary)',
                              border: '1px solid var(--accent)',
                            }}
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => openBackendFile(file.id)}
                            onDoubleClick={() => {
                              setFileError(null);
                              setRenamingTabId(file.id);
                              setDraftTabPath(file.path);
                            }}
                            className="max-w-[140px] truncate font-mono"
                          >
                            {displayLabel}
                          </button>
                        )}
                        {openFiles.length > 1 && !isRenaming && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              closeBackendTab(file.id);
                            }}
                            aria-label={`Close tab ${file.path}`}
                            className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] opacity-60 hover:bg-[var(--bg-surface-3)] hover:opacity-100"
                          >
                            <X width={11} height={11} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Quick-add Language Tab Button */}
                <div ref={addLangMenuRef} className="relative flex shrink-0 items-center px-1">
                  <button
                    type="button"
                    onClick={() => setAddLangMenuOpen((prev) => !prev)}
                    title="Add new language file tab"
                    aria-label="Add new language file tab"
                    aria-expanded={addLangMenuOpen}
                    className="ui-transition inline-flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <Plus width={15} height={15} />
                  </button>

                  {addLangMenuOpen && (
                    <div
                      role="menu"
                      aria-label="Add language file"
                      className="absolute left-0 top-9 z-40 w-56 rounded-[8px] p-1.5"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--border-strong)',
                        boxShadow: 'var(--shadow-level-1)',
                      }}
                    >
                      <div
                        className="mb-1 px-2 py-1 text-[11px] font-medium"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Add blank file{selectedFolder ? ` in ${selectedFolder}/` : ''}
                      </div>
                      <div className="max-h-64 overflow-y-auto space-y-0.5">
                        {BACKEND_LANGUAGES.map((spec) => {
                          const previewPath = generateUniqueFilePath(
                            spec.id,
                            backendFiles.map((f) => f.path),
                            selectedFolder || undefined
                          );
                          return (
                            <button
                              key={spec.id}
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                handleAddBackendFile({
                                  language: spec.id,
                                  folder: selectedFolder || undefined,
                                });
                                setAddLangMenuOpen(false);
                              }}
                              className="ui-transition flex w-full items-center justify-between gap-2 rounded-[5px] px-2 py-1.5 text-left text-[12px] hover:bg-[var(--bg-surface-3)]"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <LanguageIcon panel={spec.id} size={15} />
                                <span className="truncate font-medium">{spec.label}</span>
                              </span>
                              <span
                                className="shrink-0 font-mono text-[11px]"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {getBaseName(previewPath)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div
                  role="tablist"
                  aria-label="Code language tabs"
                  className="hidden md:flex h-full items-stretch"
                >
                  {PANEL_TABS.map(({ key, label }, index) => {
                    const active = activeCodeTab === key;
                    const hasErr = Boolean(syntaxErrorsByPanel[key]);
                    return (
                      <button
                        key={key}
                        id={`tab-${key}`}
                        role="tab"
                        type="button"
                        aria-selected={active}
                        aria-controls={`panel-${key}`}
                        onClick={() => selectCodeTab(key)}
                        onKeyDown={(e) => handleTabKeyDown(e, index)}
                        className="ui-transition inline-flex h-full items-center gap-2 px-3.5 text-[12px] font-medium tracking-[0.02em] hover:bg-[var(--bg-surface-3)]"
                        style={{
                          backgroundColor: active ? 'var(--bg-surface-1)' : 'transparent',
                          color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                          borderRight: '1px solid var(--border-subtle)',
                          borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent',
                        }}
                      >
                        <LanguageIcon panel={key} size={16} />
                        <span>{label}</span>
                        {hasErr && (
                          <span
                            aria-label={`${label} syntax error`}
                            className="inline-block h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: 'var(--status-error)' }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Mobile context label inside editor header */}
                <div className="flex md:hidden items-center gap-2 px-3">
                  <LanguageIcon panel={activeCodeTab} size={15} />
                  <span className="text-[12px] font-medium" style={{ color: 'var(--text-primary)' }}>
                    {activeCodeTab.toUpperCase()}
                  </span>
                </div>
              </>
            )}

            <div className="flex shrink-0 items-center gap-1 px-2">
              {isBackend && (
                <span
                  className="hidden xl:inline rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: 'var(--bg-surface-3)',
                    color: 'var(--text-muted)',
                  }}
                >
                  {backendSpec.runtimeLabel}
                </span>
              )}
              {!isBackend && activeSyntaxError && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setErrorPopoverOpen((prev) => !prev)}
                    aria-label={`${activeCodeTab.toUpperCase()} syntax error details`}
                    aria-expanded={errorPopoverOpen}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)]"
                    style={{ color: 'var(--status-error)' }}
                  >
                    <AlertCircle width={15} height={15} />
                  </button>
                  {errorPopoverOpen && (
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
                        Syntax Error{activeSyntaxError.line ? ` (Line ${activeSyntaxError.line})` : ''}
                      </div>
                      <p className="break-words leading-[1.4]" style={{ color: 'var(--text-secondary)' }}>
                        {activeSyntaxError.message}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {(!isBackend || backendSpec.supportsPrettier) && (
                <button
                  type="button"
                  onClick={() => void handleFormatActiveTab()}
                  disabled={formatting}
                  title={`Format ${isBackend ? backendSpec.label : activeCodeTab.toUpperCase()} with Prettier`}
                  className="ui-transition inline-flex h-7 items-center gap-1 rounded-[4px] px-2 text-[12px] font-medium hover:bg-[var(--bg-surface-3)] disabled:opacity-45"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <Sparkles width={13} height={13} aria-hidden="true" />
                  <span>{formatting ? 'Formatting...' : 'Format'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setEditorFullscreen((prev) => !prev)}
                title={editorFullscreen ? 'Exit Fullscreen (Esc)' : 'Fullscreen editor'}
                aria-label={editorFullscreen ? 'Exit Fullscreen' : 'Fullscreen editor'}
                className="ui-transition inline-flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                {editorFullscreen ? <Minimize2 width={14} height={14} /> : <Maximize2 width={14} height={14} />}
              </button>
            </div>
          </div>

          {/* Mounted CodeMirror Instances (never unmounted on tab/layout switch) */}
          <div className="relative flex min-h-0 flex-1 overflow-hidden">
            {isBackend ? (
              <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
                {openFiles.map((file) => {
                  const isVisible = activeFile?.id === file.id;
                  return (
                    <div
                      key={`${file.id}-${file.language}`}
                      className={`${isVisible ? 'flex' : 'hidden'} min-h-0 min-w-0 flex-1`}
                    >
                      <CodeMirrorPanel
                        language={file.language}
                        value={file.content}
                        onChange={(nextVal) => updateBackendFileContent(file.id, nextVal)}
                        theme={settings.theme}
                        wordWrap={settings.wordWrap}
                        fontSize={settings.fontSize}
                        isVisible={isVisible}
                        onFocusPanel={() => setActiveFileId(file.id)}
                        onSaveShortcut={() => void performSave(false)}
                        onRunShortcut={() => void handleRunBackend()}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              PANEL_TABS.map(({ key }) => {
                const isVisible = activeCodeTab === key;
                const codeValue = key === 'html' ? html : key === 'css' ? css : js;
                const handleChange = key === 'html' ? setHtml : key === 'css' ? setCss : setJs;
                return (
                  <div
                    key={key}
                    id={`panel-${key}`}
                    role="tabpanel"
                    aria-labelledby={`tab-${key}`}
                    className={`${isVisible ? 'flex' : 'hidden'} min-h-0 min-w-0 flex-1`}
                  >
                    <CodeMirrorPanel
                      language={key}
                      value={codeValue}
                      onChange={handleChange}
                      theme={settings.theme}
                      wordWrap={settings.wordWrap}
                      fontSize={settings.fontSize}
                      isVisible={isVisible}
                      onFocusPanel={() => setActiveCodeTab(key)}
                      onSaveShortcut={() => void performSave(false)}
                      onRunShortcut={() => rebuildPreview(true)}
                    />
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Draggable Resizer */}
        {!editorFullscreen && (
          <div
            role="separator"
            tabIndex={0}
            aria-label="Resize editor and preview"
            aria-orientation={isTopLayout ? 'horizontal' : 'vertical'}
            aria-valuemin={20}
            aria-valuemax={80}
            aria-valuenow={Math.round(splitRatio)}
            onPointerDown={() => setDraggingSplit(true)}
            onKeyDown={(e) => {
              const step = 2;
              if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault();
                setSplitRatio((prev) => Math.max(20, prev - step));
              } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault();
                setSplitRatio((prev) => Math.min(80, prev + step));
              }
            }}
            className={`md:order-2 hidden md:flex shrink-0 items-center justify-center group ${
              isTopLayout ? 'h-2 w-full cursor-row-resize' : 'w-2 h-full cursor-col-resize'
            }`}
            style={{ backgroundColor: 'var(--bg-canvas)' }}
          >
            <span
              className={`block ${isTopLayout ? 'h-px w-full' : 'w-px h-full'} group-hover:bg-[var(--border-strong)]`}
              style={{
                backgroundColor: draggingSplit ? 'var(--accent)' : 'var(--border-subtle)',
              }}
            />
          </div>
        )}

        {/* Preview / Backend Output Container */}
        <div
          className={`${previewOrderClass} ${
            editorFullscreen ? 'hidden' : mobileTab === 'result' ? 'flex' : 'hidden md:flex'
          } min-h-0 min-w-0 flex-1`}
        >
          {isBackend ? (
            <BackendOutputPane
              filename={activeFile?.path ?? backendSpec.filename}
              runtimeLabel={backendSpec.runtimeLabel}
              lastRanFilename={lastRanPath}
              running={running}
              awaitingInput={awaitingInput}
              inputPrompts={pendingInputPrompts}
              lastInputEntries={lastInputEntries}
              result={runResult}
              errorMessage={runError}
              onSubmitInput={(val, entries) => void executeBackendCode(val, entries)}
              onCancelInput={() => {
                setAwaitingInput(false);
                setActivity('Cancelled');
              }}
              onRequestInputRerun={() => {
                setPendingInputPrompts([]);
                setAwaitingInput(true);
                setActivity(`Waiting for input (${activeFile?.path ?? backendSpec.filename})...`);
              }}
              onRun={() => handleRunBackend()}
              onClear={() => {
                setAwaitingInput(false);
                setRunResult(null);
                setRunError(null);
                setLastRanPath(null);
                setLastInputEntries([]);
                setActivity('Output cleared');
              }}
            />
          ) : (
            <PreviewPane
              srcDoc={previewDoc}
              errors={runtimeErrors}
              onRuntimeError={handleRuntimeError}
              onDismissErrors={() => setRuntimeErrors([])}
              onRefresh={() => rebuildPreview(true)}
              autoUpdate={settings.autoUpdate}
              disableJs={settings.disableJs}
            />
          )}
        </div>
          </>
        );

        if (isBackend) {
          return (
            <main
              ref={outerMainRef}
              className="relative flex min-h-0 flex-1 flex-row overflow-hidden"
            >
              {explorerOpen && !editorFullscreen && (
                <>
                  <div
                    className="hidden md:flex h-full shrink-0 overflow-hidden"
                    style={{
                      width: `${sidebarWidth}px`,
                      borderRight: '1px solid var(--border-subtle)',
                    }}
                  >
                    <BackendFileExplorer
                      files={backendFiles}
                      folders={backendFolders}
                      activeFileId={activeFile?.id ?? ''}
                      selectedFolder={selectedFolder}
                      defaultLanguage={backendLanguage}
                      onSelectFolder={setSelectedFolder}
                      onSelectFile={openBackendFile}
                      onAddFile={handleAddBackendFile}
                      onAddFolder={handleAddBackendFolder}
                      onRenameFile={handleRenameBackendFile}
                      onRenameFolder={handleRenameBackendFolder}
                      onDeleteFile={handleDeleteBackendFile}
                      onDeleteFolder={handleDeleteBackendFolder}
                      errorMessage={fileError}
                      onClearError={() => setFileError(null)}
                    />
                  </div>
                  <div
                    role="separator"
                    tabIndex={0}
                    aria-label="Resize files sidebar"
                    aria-orientation="vertical"
                    aria-valuemin={MIN_SIDEBAR_WIDTH}
                    aria-valuemax={MAX_SIDEBAR_WIDTH}
                    aria-valuenow={Math.round(sidebarWidth)}
                    onPointerDown={() => setDraggingSidebar(true)}
                    onDoubleClick={() => {
                      setSidebarWidth(DEFAULT_SIDEBAR_WIDTH);
                      sidebarWidthRef.current = DEFAULT_SIDEBAR_WIDTH;
                      try {
                        localStorage.setItem(
                          SIDEBAR_WIDTH_STORAGE,
                          String(DEFAULT_SIDEBAR_WIDTH)
                        );
                      } catch {
                        // Ignore storage error.
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        const next = Math.max(MIN_SIDEBAR_WIDTH, sidebarWidthRef.current - 12);
                        sidebarWidthRef.current = next;
                        setSidebarWidth(next);
                        try {
                          localStorage.setItem(SIDEBAR_WIDTH_STORAGE, String(next));
                        } catch {
                          // Ignore storage error.
                        }
                      } else if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        const next = Math.min(MAX_SIDEBAR_WIDTH, sidebarWidthRef.current + 12);
                        sidebarWidthRef.current = next;
                        setSidebarWidth(next);
                        try {
                          localStorage.setItem(SIDEBAR_WIDTH_STORAGE, String(next));
                        } catch {
                          // Ignore storage error.
                        }
                      }
                    }}
                    className="hidden md:flex relative w-1.5 -ml-[3px] z-10 h-full shrink-0 cursor-col-resize items-center justify-center group"
                  >
                    <span
                      className="block h-full w-px group-hover:w-[2px] group-hover:bg-[var(--accent)]"
                      style={{
                        backgroundColor: draggingSidebar ? 'var(--accent)' : 'transparent',
                        width: draggingSidebar ? '2px' : undefined,
                      }}
                    />
                  </div>
                </>
              )}

              {mobileExplorerOpen && (
                <div
                  className="fixed inset-0 z-40 flex md:hidden"
                  style={{ backgroundColor: 'var(--overlay-scrim)' }}
                  onMouseDown={(e) => {
                    if (e.target === e.currentTarget) setMobileExplorerOpen(false);
                  }}
                >
                  <div
                    className="flex h-full w-64 max-w-[85vw] flex-col overflow-hidden"
                    style={{
                      backgroundColor: 'var(--bg-surface-1)',
                      borderRight: '1px solid var(--border-strong)',
                      boxShadow: 'var(--shadow-level-2)',
                    }}
                  >
                    <BackendFileExplorer
                      files={backendFiles}
                      folders={backendFolders}
                      activeFileId={activeFile?.id ?? ''}
                      selectedFolder={selectedFolder}
                      defaultLanguage={backendLanguage}
                      onSelectFolder={setSelectedFolder}
                      onSelectFile={openBackendFile}
                      onAddFile={handleAddBackendFile}
                      onAddFolder={handleAddBackendFolder}
                      onRenameFile={handleRenameBackendFile}
                      onRenameFolder={handleRenameBackendFolder}
                      onDeleteFile={handleDeleteBackendFile}
                      onDeleteFolder={handleDeleteBackendFolder}
                      errorMessage={fileError}
                      onClearError={() => setFileError(null)}
                    />
                  </div>
                </div>
              )}

              <div
                ref={mainRef}
                className={`relative flex min-h-0 min-w-0 flex-1 overflow-hidden ${
                  isTopLayout ? 'flex-col' : 'flex-col md:flex-row'
                }`}
              >
                {editorAndOutput}
              </div>
            </main>
          );
        }

        return (
          <main
            ref={mainRef}
            className={`relative flex min-h-0 flex-1 overflow-hidden ${
              isTopLayout ? 'flex-col' : 'flex-col md:flex-row'
            }`}
          >
            {editorAndOutput}
          </main>
        );
      })()}

      <StatusFooter
        activity={activity}
        disableJs={settings.disableJs}
        totalChars={totalChars}
        onOpenSettings={() => setSettingsOpen(true)}
        kind={initialKind}
      />

      <SettingsPopover
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdate={updateSettings}
        kind={initialKind}
      />

      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        penId={penId}
        kind={initialKind}
        language={isBackend ? backendLanguage : null}
        files={isBackend ? backendFiles : []}
      />

      <NewPenChooserModal
        open={newPenModalOpen}
        onClose={() => setNewPenModalOpen(false)}
        onSelectFrontend={() => router.push('/editor?type=frontend')}
        onSelectBackend={(lang) => router.push(`/editor?type=backend&lang=${lang}`)}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={(signedInUser) => {
          setUser(signedInUser);
          const keys = readOwnerKeys();
          if (Object.keys(keys).length > 0) {
            setClaimBannerCount(Object.keys(keys).length);
          }
          setActivity(`Signed in as ${signedInUser.name || signedInUser.email}`);
        }}
      />

      <LimitDialog
        open={limitDialogOpen}
        onClose={() => setLimitDialogOpen(false)}
        totalChars={totalChars}
      />
    </div>
  );
}
