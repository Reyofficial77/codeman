'use client';

import React, { useEffect } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import type { EditorSettings, PenKind, ThemeMode } from '@/lib/types';
import { MAX_FONT_SIZE, MIN_FONT_SIZE } from '@/lib/validation';

interface SettingsPopoverProps {
  open: boolean;
  onClose: () => void;
  settings: EditorSettings;
  onUpdate: (patch: Partial<EditorSettings>) => void;
  kind?: PenKind;
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
          {label}
        </label>
        {description && (
          <span className="block text-[12px]" style={{ color: 'var(--text-muted)' }}>
            {description}
          </span>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="ui-transition relative inline-flex h-6 w-10 shrink-0 items-center rounded-full p-0.5"
        style={{
          backgroundColor: checked ? 'var(--accent)' : 'var(--bg-surface-3)',
          border: '1px solid var(--border-strong)',
        }}
      >
        <span
          className="ui-transition inline-block h-4 w-4 rounded-full"
          style={{
            backgroundColor: '#FFFFFF',
            transform: checked ? 'translateX(16px)' : 'translateX(0)',
          }}
        />
      </button>
    </div>
  );
}

export function SettingsPopover({
  open,
  onClose,
  settings,
  onUpdate,
  kind = 'frontend',
}: SettingsPopoverProps) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end md:items-start justify-center md:justify-end p-0 md:p-3 md:pt-14"
      style={{ backgroundColor: 'var(--overlay-scrim)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Editor Settings"
        className="w-full md:w-80 rounded-t-[10px] md:rounded-[8px] p-4 space-y-4"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-strong)',
          boxShadow: 'var(--shadow-level-2)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] hover:bg-[var(--bg-surface-3)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X width={16} height={16} />
          </button>
        </div>

        <div className="space-y-2">
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--text-muted)' }}>
            Appearance
          </h3>
          <div
            className="grid grid-cols-2 gap-1 rounded-[6px] p-1"
            style={{
              backgroundColor: 'var(--bg-surface-2)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {(['dark', 'light'] as ThemeMode[]).map((mode) => {
              const active = settings.theme === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdate({ theme: mode })}
                  aria-pressed={active}
                  className="ui-transition h-8 rounded-[4px] text-[13px] font-medium capitalize"
                  style={{
                    backgroundColor: active ? 'var(--bg-surface-3)' : 'transparent',
                    color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                  }}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2" style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--text-muted)' }}>
            Editor
          </h3>
          <ToggleRow
            id="setting-word-wrap"
            label="Word Wrap"
            checked={settings.wordWrap}
            onChange={(wordWrap) => onUpdate({ wordWrap })}
          />
          <div className="flex items-center justify-between py-1.5">
            <span className="text-[13px] font-medium">Font Size</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease font size"
                disabled={settings.fontSize <= MIN_FONT_SIZE}
                onClick={() => onUpdate({ fontSize: settings.fontSize - 1 })}
                className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)] disabled:opacity-45"
                style={{
                  backgroundColor: 'var(--bg-surface-2)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <Minus width={14} height={14} />
              </button>
              <span className="w-10 text-center text-[13px] tabular-nums">{settings.fontSize}px</span>
              <button
                type="button"
                aria-label="Increase font size"
                disabled={settings.fontSize >= MAX_FONT_SIZE}
                onClick={() => onUpdate({ fontSize: settings.fontSize + 1 })}
                className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)] disabled:opacity-45"
                style={{
                  backgroundColor: 'var(--bg-surface-2)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <Plus width={14} height={14} />
              </button>
            </div>
          </div>
        </div>

        {kind === 'frontend' && (
          <div className="space-y-2" style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--text-muted)' }}>
              Preview
            </h3>
            <ToggleRow
              id="setting-auto-update"
              label="Auto-Updating Preview"
              description="Refresh after 800 ms pause"
              checked={settings.autoUpdate}
              onChange={(autoUpdate) => onUpdate({ autoUpdate })}
            />
            <ToggleRow
              id="setting-disable-js"
              label="Disable JS in Preview"
              description="Pause script execution for this session"
              checked={settings.disableJs}
              onChange={(disableJs) => onUpdate({ disableJs })}
            />
          </div>
        )}
      </div>
    </div>
  );
}
