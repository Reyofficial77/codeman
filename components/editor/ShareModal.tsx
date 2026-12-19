'use client';

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { getFileExtension } from '@/lib/backend-files';
import { getBackendLanguage } from '@/lib/languages';
import type { BackendFile, BackendLanguage, PenKind } from '@/lib/types';
import { validateEmbedHeight } from '@/lib/validation';
import { Modal } from '../ui/Modal';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  penId: string | null;
  kind?: PenKind;
  language?: BackendLanguage | null;
  files?: BackendFile[];
}

export function ShareModal({
  open,
  onClose,
  penId,
  kind = 'frontend',
  language = null,
  files = [],
}: ShareModalProps) {
  const [tab, setTab] = useState<'share' | 'embed'>('share');
  const [copiedKey, setCopiedKey] = useState<'link' | 'embed' | null>(null);
  const [defaultTab, setDefaultTab] = useState<'result' | 'html' | 'css' | 'js' | 'code'>(
    kind === 'backend' ? 'code' : 'result'
  );
  const [heightInput, setHeightInput] = useState('300');
  const [heightError, setHeightError] = useState<string | null>(null);

  if (!penId) return null;

  const backendSpec = kind === 'backend' && language ? getBackendLanguage(language) : null;
  const effectiveDefaultTab = kind === 'backend' ? 'code' : defaultTab;
  const canonicalUrl = `https://codeman.web.id/s/${penId}`;
  const heightCheck = validateEmbedHeight(heightInput);
  const effectiveHeight = heightCheck.ok ? heightCheck.height : 300;
  const embedSnippet = `<p class="codeman" data-id="${penId}" data-default-tab="${effectiveDefaultTab}" data-height="${effectiveHeight}"><a href="${canonicalUrl}">View Pen on CodeMan</a></p>\n<script async src="https://codeman.web.id/embed.js"></script>`;

  async function copyText(text: string, key: 'link' | 'embed') {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // Clipboard API unavailable in non-secure context.
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Share & Embed" maxWidth="520px">
      <div className="space-y-4">
        <div
          className="grid grid-cols-2 gap-1 rounded-[6px] p-1"
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {(['share', 'embed'] as const).map((item) => {
            const active = tab === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                className="ui-transition h-8 rounded-[4px] text-[13px] font-medium capitalize"
                style={{
                  backgroundColor: active ? 'var(--bg-surface-3)' : 'transparent',
                  color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                {item === 'share' ? 'Share Link' : 'Embed'}
              </button>
            );
          })}
        </div>

        {tab === 'share' ? (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="share-url-input"
                className="mb-1.5 block text-[12px] font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Permanent URL
              </label>
              <div className="flex gap-2">
                <input
                  id="share-url-input"
                  type="text"
                  readOnly
                  value={canonicalUrl}
                  onFocus={(e) => e.target.select()}
                  className="h-10 flex-1 rounded-[6px] px-3 text-[13px]"
                  style={{
                    backgroundColor: 'var(--bg-surface-1)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => copyText(canonicalUrl, 'link')}
                  className="ui-transition inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-on-solid)',
                  }}
                >
                  {copiedKey === 'link' ? (
                    <>
                      <Check width={15} height={15} />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy width={15} height={15} />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div>
              <h3 className="mb-1.5 text-[13px] font-semibold">Raw Panel URLs</h3>
              <div className="flex flex-wrap gap-2">
                {kind === 'backend' && files.length > 1 ? (
                  files.map((file) => {
                    const ext = getFileExtension(file.path, file.language);
                    return (
                      <a
                        key={file.id}
                        href={`/s/${penId}.${ext}?file=${encodeURIComponent(file.path)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-[6px] px-2.5 py-1.5 font-mono text-[12px] font-medium hover:underline"
                        style={{
                          backgroundColor: 'var(--bg-surface-2)',
                          color: 'var(--accent-text)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        {file.path}
                      </a>
                    );
                  })
                ) : backendSpec ? (
                  <a
                    href={`/s/${penId}.${backendSpec.extension}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium hover:underline"
                    style={{
                      backgroundColor: 'var(--bg-surface-2)',
                      color: 'var(--accent-text)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    /s/{penId}.{backendSpec.extension}
                  </a>
                ) : (
                  (['html', 'css', 'js'] as const).map((ext) => (
                    <a
                      key={ext}
                      href={`/s/${penId}.${ext}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium hover:underline"
                      style={{
                        backgroundColor: 'var(--bg-surface-2)',
                        color: 'var(--accent-text)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      /s/{penId}.{ext}
                    </a>
                  ))
                )}
              </div>
              <p className="mt-1.5 text-[12px]" style={{ color: 'var(--text-muted)' }}>
                Raw files - not for production use.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="embed-default-tab"
                  className="mb-1 block text-[12px] font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Default Tab
                </label>
                <select
                  id="embed-default-tab"
                  value={effectiveDefaultTab}
                  disabled={kind === 'backend'}
                  onChange={(e) =>
                    setDefaultTab(e.target.value as 'result' | 'html' | 'css' | 'js' | 'code')
                  }
                  className="h-10 w-full rounded-[6px] px-2.5 text-[13px] disabled:opacity-65"
                  style={{
                    backgroundColor: 'var(--bg-surface-1)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {kind === 'backend' ? (
                    <option value="code">Code ({backendSpec?.filename ?? 'source'})</option>
                  ) : (
                    <>
                      <option value="result">Result</option>
                      <option value="html">HTML</option>
                      <option value="css">CSS</option>
                      <option value="js">JS</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="embed-height"
                  className="mb-1 block text-[12px] font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Height (px)
                </label>
                <input
                  id="embed-height"
                  type="number"
                  min={150}
                  max={1200}
                  value={heightInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setHeightInput(val);
                    const check = validateEmbedHeight(val);
                    setHeightError(check.ok ? null : check.error);
                  }}
                  aria-invalid={heightError ? 'true' : 'false'}
                  className="h-10 w-full rounded-[6px] px-3 text-[13px] tabular-nums"
                  style={{
                    backgroundColor: 'var(--bg-surface-1)',
                    color: 'var(--text-primary)',
                    border: `1px solid ${heightError ? 'var(--status-error)' : 'var(--border-subtle)'}`,
                  }}
                />
                {heightError && (
                  <p className="mt-1 text-[12px]" style={{ color: 'var(--status-error)' }}>
                    {heightError}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="embed-snippet"
                className="mb-1.5 block text-[12px] font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Embed Snippet
              </label>
              <textarea
                id="embed-snippet"
                readOnly
                rows={4}
                value={embedSnippet}
                onFocus={(e) => e.target.select()}
                className="w-full rounded-[6px] p-3 font-mono text-[12px] leading-[1.5]"
                style={{
                  backgroundColor: 'var(--bg-surface-1)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={Boolean(heightError)}
                onClick={() => copyText(embedSnippet, 'embed')}
                className="ui-transition inline-flex h-10 items-center gap-1.5 rounded-[6px] px-4 text-[13px] font-medium disabled:opacity-45"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-on-solid)',
                }}
              >
                {copiedKey === 'embed' ? (
                  <>
                    <Check width={15} height={15} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy width={15} height={15} />
                    <span>Copy Embed Code</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
