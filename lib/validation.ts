import type { LayoutPreset, PenVisibility, VisibleEditors } from './types';

export const MAX_TOTAL_CHARS = 1_000_000;
export const MAX_TITLE_LENGTH = 100;
export const MIN_EMBED_HEIGHT = 150;
export const MAX_EMBED_HEIGHT = 1200;
export const MIN_FONT_SIZE = 12;
export const MAX_FONT_SIZE = 20;

export interface PenPayloadInput {
  title?: unknown;
  html?: unknown;
  css?: unknown;
  js?: unknown;
  visibility?: unknown;
}

export interface ValidatedPenPayload {
  title: string;
  html: string;
  css: string;
  js: string;
  visibility: PenVisibility;
}

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: 'INVALID_TYPE' | 'LIMIT_EXCEEDED' | 'TITLE_TOO_LONG' };

export function validatePenPayload(input: PenPayloadInput): ValidationResult<ValidatedPenPayload> {
  const html = typeof input.html === 'string' ? input.html : '';
  const css = typeof input.css === 'string' ? input.css : '';
  const js = typeof input.js === 'string' ? input.js : '';

  if (
    (input.html !== undefined && typeof input.html !== 'string') ||
    (input.css !== undefined && typeof input.css !== 'string') ||
    (input.js !== undefined && typeof input.js !== 'string')
  ) {
    return { ok: false, error: 'Editor fields must be strings.', code: 'INVALID_TYPE' };
  }

  const rawTitle = typeof input.title === 'string' ? input.title.trim() : 'Untitled';
  const title = rawTitle.length > 0 ? rawTitle : 'Untitled';
  if (title.length > MAX_TITLE_LENGTH) {
    return {
      ok: false,
      error: `Title must be ${MAX_TITLE_LENGTH} characters or fewer.`,
      code: 'TITLE_TOO_LONG',
    };
  }

  const totalChars = html.length + css.length + js.length;
  if (totalChars > MAX_TOTAL_CHARS) {
    return {
      ok: false,
      error: `Total code length (${totalChars.toLocaleString('en-US')} characters) exceeds the ${MAX_TOTAL_CHARS.toLocaleString('en-US')} character limit.`,
      code: 'LIMIT_EXCEEDED',
    };
  }

  const visibility: PenVisibility =
    input.visibility === 'private' || input.visibility === 'secret-link'
      ? input.visibility
      : 'public';

  return {
    ok: true,
    data: { title, html, css, js, visibility },
  };
}

export function parseLayoutParam(value: string | string[] | null | undefined): LayoutPreset {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === 'top' || raw === 'right' || raw === 'left') {
    return raw;
  }
  return 'left';
}

export function parseEditorsParam(value: string | string[] | null | undefined): VisibleEditors {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^[01]{3,4}$/.test(raw)) {
    return { html: true, css: true, js: true };
  }
  return {
    html: raw[0] === '1',
    css: raw[1] === '1',
    js: raw[2] === '1',
  };
}

export function serializeEditorsParam(editors: VisibleEditors): string {
  return `${editors.html ? '1' : '0'}${editors.css ? '1' : '0'}${editors.js ? '1' : '0'}0`;
}

export function validateEmbedHeight(value: unknown): { ok: true; height: number } | { ok: false; error: string } {
  const num = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(num) || !Number.isInteger(num)) {
    return { ok: false, error: 'Height must be a whole number.' };
  }
  if (num < MIN_EMBED_HEIGHT || num > MAX_EMBED_HEIGHT) {
    return {
      ok: false,
      error: `Height must be between ${MIN_EMBED_HEIGHT} and ${MAX_EMBED_HEIGHT} pixels.`,
    };
  }
  return { ok: true, height: num };
}

export function validateEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && trimmed.length <= 254;
}

export function validatePassword(password: string): boolean {
  return password.length >= 8 && password.length <= 128;
}

export function clampFontSize(size: number): number {
  if (!Number.isFinite(size)) return 14;
  return Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Math.round(size)));
}
