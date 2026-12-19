import {
  MAX_BACKEND_FILES,
  MAX_BACKEND_FOLDERS,
  collectAncestorFolders,
  createBackendFileId,
  normalizeRelativePath,
} from './backend-files';
import { getBackendLanguage, isBackendLanguage } from './languages';
import type {
  BackendFile,
  BackendLanguage,
  LayoutPreset,
  PenKind,
  PenVisibility,
  VisibleEditors,
} from './types';

export const MAX_TOTAL_CHARS = 1_000_000;
export const MAX_TITLE_LENGTH = 100;
export const MIN_EMBED_HEIGHT = 150;
export const MAX_EMBED_HEIGHT = 1200;
export const MIN_FONT_SIZE = 12;
export const MAX_FONT_SIZE = 20;

export interface PenPayloadInput {
  title?: unknown;
  kind?: unknown;
  language?: unknown;
  html?: unknown;
  css?: unknown;
  js?: unknown;
  code?: unknown;
  files?: unknown;
  folders?: unknown;
  visibility?: unknown;
}

export interface ValidatedPenPayload {
  title: string;
  kind: PenKind;
  language: BackendLanguage | null;
  html: string;
  css: string;
  js: string;
  code: string;
  files: BackendFile[];
  folders: string[];
  visibility: PenVisibility;
}

export type ValidationResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: string;
      code:
        | 'INVALID_TYPE'
        | 'LIMIT_EXCEEDED'
        | 'TITLE_TOO_LONG'
        | 'INVALID_LANGUAGE'
        | 'INVALID_FILES';
    };

export function validatePenPayload(input: PenPayloadInput): ValidationResult<ValidatedPenPayload> {
  const rawTitle = typeof input.title === 'string' ? input.title.trim() : 'Untitled';
  const title = rawTitle.length > 0 ? rawTitle : 'Untitled';
  if (title.length > MAX_TITLE_LENGTH) {
    return {
      ok: false,
      error: `Title must be ${MAX_TITLE_LENGTH} characters or fewer.`,
      code: 'TITLE_TOO_LONG',
    };
  }

  const visibility: PenVisibility =
    input.visibility === 'private' || input.visibility === 'secret-link'
      ? input.visibility
      : 'public';

  const kind: PenKind = input.kind === 'backend' ? 'backend' : 'frontend';

  if (kind === 'backend') {
    if (Array.isArray(input.files)) {
      if (input.files.length === 0) {
        return {
          ok: false,
          error: 'At least one file is required.',
          code: 'INVALID_FILES',
        };
      }
      if (input.files.length > MAX_BACKEND_FILES) {
        return {
          ok: false,
          error: `Maximum ${MAX_BACKEND_FILES} files per pen allowed.`,
          code: 'INVALID_FILES',
        };
      }

      const validatedFiles: BackendFile[] = [];
      const seenPaths = new Set<string>();
      const seenIds = new Set<string>();
      let totalChars = 0;

      for (const rawItem of input.files) {
        if (!rawItem || typeof rawItem !== 'object') {
          return { ok: false, error: 'Invalid file entry.', code: 'INVALID_FILES' };
        }
        const item = rawItem as Record<string, unknown>;
        const path = typeof item.path === 'string' ? normalizeRelativePath(item.path) : null;
        if (!path) {
          return { ok: false, error: 'Invalid file path.', code: 'INVALID_FILES' };
        }
        const lowerPath = path.toLowerCase();
        if (seenPaths.has(lowerPath)) {
          return {
            ok: false,
            error: `Duplicate file path: ${path}.`,
            code: 'INVALID_FILES',
          };
        }
        if (!isBackendLanguage(item.language)) {
          return {
            ok: false,
            error: `Unsupported backend language for ${path}.`,
            code: 'INVALID_LANGUAGE',
          };
        }
        if (item.content !== undefined && typeof item.content !== 'string') {
          return { ok: false, error: 'File content must be a string.', code: 'INVALID_TYPE' };
        }
        const content = typeof item.content === 'string' ? item.content : '';
        totalChars += content.length;
        let id =
          typeof item.id === 'string' && item.id.trim().length > 0 && item.id.trim().length <= 64
            ? item.id.trim()
            : createBackendFileId();
        if (seenIds.has(id)) {
          id = createBackendFileId();
        }
        seenPaths.add(lowerPath);
        seenIds.add(id);
        validatedFiles.push({ id, path, language: item.language, content });
      }

      if (totalChars > MAX_TOTAL_CHARS) {
        return {
          ok: false,
          error: `Total code length (${totalChars.toLocaleString('en-US')} characters) exceeds the ${MAX_TOTAL_CHARS.toLocaleString('en-US')} character limit.`,
          code: 'LIMIT_EXCEEDED',
        };
      }

      const folderSet = new Set<string>();
      const validatedFolders: string[] = [];
      const addFolder = (rawFolder: string): boolean => {
        const normalized = normalizeRelativePath(rawFolder);
        if (!normalized) return false;
        for (const candidate of [...collectAncestorFolders(normalized), normalized]) {
          const key = candidate.toLowerCase();
          if (!folderSet.has(key)) {
            folderSet.add(key);
            validatedFolders.push(candidate);
          }
        }
        return true;
      };

      if (input.folders !== undefined) {
        if (!Array.isArray(input.folders)) {
          return { ok: false, error: 'Folders must be an array.', code: 'INVALID_FILES' };
        }
        if (input.folders.length > MAX_BACKEND_FOLDERS) {
          return {
            ok: false,
            error: `Maximum ${MAX_BACKEND_FOLDERS} folders per pen allowed.`,
            code: 'INVALID_FILES',
          };
        }
        for (const rawFolder of input.folders) {
          if (typeof rawFolder !== 'string' || !addFolder(rawFolder)) {
            return { ok: false, error: 'Invalid folder path.', code: 'INVALID_FILES' };
          }
        }
      }

      for (const file of validatedFiles) {
        for (const ancestor of collectAncestorFolders(file.path)) {
          addFolder(ancestor);
        }
      }

      if (validatedFolders.length > MAX_BACKEND_FOLDERS) {
        return {
          ok: false,
          error: `Maximum ${MAX_BACKEND_FOLDERS} folders per pen allowed.`,
          code: 'INVALID_FILES',
        };
      }

      const primaryLanguage: BackendLanguage = isBackendLanguage(input.language)
        ? input.language
        : validatedFiles[0].language;
      const primaryFile =
        validatedFiles.find((f) => f.language === primaryLanguage) ?? validatedFiles[0];

      return {
        ok: true,
        data: {
          title,
          kind: 'backend',
          language: primaryLanguage,
          html: '',
          css: '',
          js: '',
          code: primaryFile.content,
          files: validatedFiles,
          folders: validatedFolders.sort((a, b) => a.localeCompare(b)),
          visibility,
        },
      };
    }

    if (input.files !== undefined) {
      return { ok: false, error: 'Files must be an array.', code: 'INVALID_FILES' };
    }

    if (!isBackendLanguage(input.language)) {
      return {
        ok: false,
        error: 'Unsupported backend language.',
        code: 'INVALID_LANGUAGE',
      };
    }
    if (input.code !== undefined && typeof input.code !== 'string') {
      return { ok: false, error: 'Code field must be a string.', code: 'INVALID_TYPE' };
    }
    const code = typeof input.code === 'string' ? input.code : '';
    if (code.length > MAX_TOTAL_CHARS) {
      return {
        ok: false,
        error: `Total code length (${code.length.toLocaleString('en-US')} characters) exceeds the ${MAX_TOTAL_CHARS.toLocaleString('en-US')} character limit.`,
        code: 'LIMIT_EXCEEDED',
      };
    }
    const spec = getBackendLanguage(input.language);
    return {
      ok: true,
      data: {
        title,
        kind: 'backend',
        language: input.language,
        html: '',
        css: '',
        js: '',
        code,
        files: [
          {
            id: 'file-1',
            path: spec.filename,
            language: input.language,
            content: code,
          },
        ],
        folders: [],
        visibility,
      },
    };
  }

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

  const totalChars = html.length + css.length + js.length;
  if (totalChars > MAX_TOTAL_CHARS) {
    return {
      ok: false,
      error: `Total code length (${totalChars.toLocaleString('en-US')} characters) exceeds the ${MAX_TOTAL_CHARS.toLocaleString('en-US')} character limit.`,
      code: 'LIMIT_EXCEEDED',
    };
  }

  return {
    ok: true,
    data: {
      title,
      kind: 'frontend',
      language: null,
      html,
      css,
      js,
      code: '',
      files: [],
      folders: [],
      visibility,
    },
  };
}

export function parsePenTypeParam(
  value: string | string[] | null | undefined
): PenKind | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === 'frontend' || raw === 'backend') {
    return raw;
  }
  return undefined;
}

export function parseBackendLanguageParam(
  value: string | string[] | null | undefined
): BackendLanguage | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (isBackendLanguage(raw)) {
    return raw;
  }
  return undefined;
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
