'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Eye, Maximize2, Minimize2, Sparkles, Terminal } from 'lucide-react';
import { buildPreviewDocument } from '@/lib/preview-builder';
import { DEFAULT_SETTINGS } from '@/lib/defaults';
import { BACKEND_LANGUAGES, getBackendLanguage } from '@/lib/languages';
import type {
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
  initialUser,
  initialOwnerUserId = null,
  initialLayout,
  initialEditors,
  initialTab,
}: WorkspaceShellProps) {
  const router = useRouter();
  const isBackend = initialKind === 'backend';
  const defaultCodeTab = resolveDefaultCodeTab(initialEditors, initialTab);

  const [penId, setPenId] = useState<string | null>(initialPenId);
  const [title, setTitle] = useState<string>(initialTitle);
  const [html, setHtml] = useState<string>(initialHtml);
  const [css, setCss] = useState<string>(initialCss);
  const [js, setJs] = useState<string>(initialJs);
  const [backendLanguage, setBackendLanguage] = useState<BackendLanguage>(
    initialLanguage ?? 'python'
  );
  const [code, setCode] = useState<string>(initialCode);
  const [stdin, setStdin] = useState<string>('');
  const [running, setRunning] = useState<boolean>(false);
  const [runResult, setRunResult] = useState<BackendRunResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [newPenModalOpen, setNewPenModalOpen] = useState<boolean>(false);

  const [user, setUser] = useState<PublicUser | null>(initialUser);
  const [ownerUserId, setOwnerUserId] = useState<string | null>(initialOwnerUserId);
  const [layout, setLayout] = useState<LayoutPreset>(initialLayout);
  const [settings, setSettings] = useState<EditorSettings>(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const [activeCodeTab, setActiveCodeTab] = useState<PanelKey>(defaultCodeTab);
  const [mobileTab, setMobileTab] = useState<MobileTab>(defaultCodeTab);
  const [editorFullscreen, setEditorFullscreen] = useState(false);
  const [splitRatio, setSplitRatio] = useState<number>(50);
  const [draggingSplit, setDraggingSplit] = useState(false);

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

  const backendSpec = useMemo(
    () => getBackendLanguage(backendLanguage),
    [backendLanguage]
  );

  const mainRef = useRef<HTMLDivElement | null>(null);
  const hasHydratedCodeChangeRef = useRef(false);
  const hasMountedAutoSaveRef = useRef(false);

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

  const totalChars = isBackend ? code.length : html.length + css.length + js.length;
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
      const rawRatio = localStorage.getItem(SPLIT_RATIO_STORAGE);
      if (rawRatio) {
        const num = Number(rawRatio);
        if (Number.isFinite(num) && num >= 20 && num <= 80) {
          setSplitRatio(num);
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
  }, [initialUser]);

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

  const handleRunBackend = useCallback(async () => {
    if (!isBackend || running) return;
    if (!code.trim()) {
      setRunError('Code cannot be empty.');
      setRunResult(null);
      setActivity('Cannot run empty code');
      return;
    }

    setRunning(true);
    setRunError(null);
    setActivity(`Running ${backendSpec.label}...`);
    setMobileTab('result');

    try {
      const res = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: backendLanguage,
          code,
          stdin,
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
      const timing = data.timeSec ? ` in ${data.timeSec}s` : '';
      setActivity(`${data.statusDescription}${timing}`);
    } catch {
      setRunResult(null);
      setRunError('Network error while contacting the code runner.');
      setActivity('Execution failed');
    } finally {
      setRunning(false);
    }
  }, [isBackend, running, code, stdin, backendLanguage, backendSpec.label]);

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
        ? { title, kind: 'backend' as const, language: backendLanguage, code }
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
    [overLimit, penId, localOwnerKeys, user, ownerUserId, isBackend, backendLanguage, code, title, html, css, js]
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
  }, [html, css, js, code, title, backendLanguage]);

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
        event.preventDefault();
        if (isBackend) {
          void handleRunBackend();
        } else {
          rebuildPreview(true);
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isBackend, performSave, rebuildPreview, handleRunBackend, selectCodeTab]);

  // Drag resizer logic.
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
      setSplitRatio(clamped);
    }
    function onPointerUp() {
      setDraggingSplit(false);
      try {
        localStorage.setItem(SPLIT_RATIO_STORAGE, String(splitRatio));
      } catch {
        // Ignore storage error.
      }
    }
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [draggingSplit, layout, splitRatio]);

  async function handleFormatActiveTab() {
    if (formatting) return;
    if (isBackend) {
      if (!backendSpec.supportsPrettier) return;
      setFormatting(true);
      setActivity(`Formatting ${backendSpec.label}...`);
      try {
        const formatted = await formatCode(backendLanguage, code);
        if (formatted !== code) setCode(formatted);
        setActivity(`Formatted ${backendSpec.label}`);
      } catch {
        setActivity(`Unable to format ${backendSpec.label}`);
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

  function handleBackendLanguageSwitch(nextLang: BackendLanguage) {
    if (nextLang === backendLanguage) return;
    const prevStarter = getBackendLanguage(backendLanguage).starterCode;
    const nextSpec = getBackendLanguage(nextLang);
    setBackendLanguage(nextLang);
    setRunResult(null);
    setRunError(null);
    if (!code.trim() || code === prevStarter) {
      setCode(nextSpec.starterCode);
    }
    setActivity(`Switched to ${nextSpec.runtimeLabel}`);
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
      className="flex h-dvh w-full flex-col overflow-hidden"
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
            <span>{backendSpec.filename}</span>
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

      <main
        ref={mainRef}
        className={`relative flex min-h-0 flex-1 overflow-hidden ${
          isTopLayout ? 'flex-col' : 'flex-col md:flex-row'
        }`}
      >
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
            className="flex h-10 shrink-0 items-center justify-between gap-2 select-none"
            style={{
              backgroundColor: 'var(--bg-surface-2)',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            {isBackend ? (
              <div className="flex h-full min-w-0 items-center gap-2 px-3">
                <LanguageIcon panel={backendLanguage} size={16} />
                <span className="truncate text-[12px] font-medium" style={{ color: 'var(--text-primary)' }}>
                  {backendSpec.filename}
                </span>
                <span
                  className="hidden sm:inline rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: 'var(--bg-surface-3)',
                    color: 'var(--text-muted)',
                  }}
                >
                  {backendSpec.runtimeLabel}
                </span>
                {!penId && (
                  <select
                    aria-label="Backend language"
                    value={backendLanguage}
                    onChange={(e) => handleBackendLanguageSwitch(e.target.value as BackendLanguage)}
                    className="ml-1 h-7 rounded-[4px] px-2 text-[12px] font-medium"
                    style={{
                      backgroundColor: 'var(--bg-surface-1)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {BACKEND_LANGUAGES.map((spec) => (
                      <option key={spec.id} value={spec.id}>
                        {spec.label}
                      </option>
                    ))}
                  </select>
                )}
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

            <div className="flex items-center gap-1 px-2">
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
              <div className="flex min-h-0 min-w-0 flex-1">
                <CodeMirrorPanel
                  language={backendLanguage}
                  value={code}
                  onChange={setCode}
                  theme={settings.theme}
                  wordWrap={settings.wordWrap}
                  fontSize={settings.fontSize}
                  isVisible={true}
                  onFocusPanel={() => undefined}
                  onSaveShortcut={() => void performSave(false)}
                  onRunShortcut={() => void handleRunBackend()}
                />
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
              filename={backendSpec.filename}
              runtimeLabel={backendSpec.runtimeLabel}
              running={running}
              result={runResult}
              errorMessage={runError}
              stdin={stdin}
              onStdinChange={setStdin}
              onRun={() => void handleRunBackend()}
              onClear={() => {
                setRunResult(null);
                setRunError(null);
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
      </main>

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
