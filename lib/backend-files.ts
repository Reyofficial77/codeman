import { getBackendLanguage, isBackendLanguage } from './languages';
import type { BackendFile, BackendLanguage, BackendWorkspaceData } from './types';

export const MAX_BACKEND_FILES = 50;
export const MAX_BACKEND_FOLDERS = 50;
export const MAX_PATH_LENGTH = 180;
export const MAX_PATH_DEPTH = 8;

const INVALID_SEGMENT_CHARS = /[<>:"|?*\x00-\x1f]/;

export type FileTreeNode =
  | { type: 'folder'; path: string; name: string; children: FileTreeNode[] }
  | { type: 'file'; file: BackendFile; path: string; name: string };

export type WorkspaceOpResult =
  | {
      ok: true;
      data: BackendWorkspaceData;
      createdFile?: BackendFile;
      createdFolder?: string;
    }
  | { ok: false; error: string };

let idCounter = 1;

export function createBackendFileId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `f-${crypto.randomUUID().slice(0, 8)}`;
  }
  idCounter += 1;
  return `f-${Date.now().toString(36)}-${idCounter}`;
}

export function normalizeRelativePath(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const replaced = raw.replace(/\\/g, '/').trim();
  const stripped = replaced.replace(/^\/+|\/+$/g, '');
  if (!stripped || stripped.length > MAX_PATH_LENGTH) return null;

  const rawSegments = stripped.split('/');
  const cleanSegments: string[] = [];
  for (const seg of rawSegments) {
    const trimmed = seg.trim();
    if (!trimmed || trimmed === '.' || trimmed === '..') return null;
    if (INVALID_SEGMENT_CHARS.test(trimmed)) return null;
    cleanSegments.push(trimmed);
  }

  if (cleanSegments.length === 0 || cleanSegments.length > MAX_PATH_DEPTH) return null;
  const normalized = cleanSegments.join('/');
  return normalized.length <= MAX_PATH_LENGTH ? normalized : null;
}

export function getParentFolder(filePath: string): string {
  const idx = filePath.lastIndexOf('/');
  return idx === -1 ? '' : filePath.slice(0, idx);
}

export function getBaseName(filePath: string): string {
  const idx = filePath.lastIndexOf('/');
  return idx === -1 ? filePath : filePath.slice(idx + 1);
}

export function collectAncestorFolders(filePath: string): string[] {
  const segments = filePath.split('/');
  const ancestors: string[] = [];
  for (let i = 1; i < segments.length; i++) {
    ancestors.push(segments.slice(0, i).join('/'));
  }
  return ancestors;
}

export function inferBackendLanguageFromPath(
  filePath: string,
  fallback: BackendLanguage
): BackendLanguage {
  const base = getBaseName(filePath).toLowerCase();
  const dotIdx = base.lastIndexOf('.');
  if (dotIdx === -1) return fallback;
  const ext = base.slice(dotIdx + 1);

  switch (ext) {
    case 'py':
      return 'python';
    case 'java':
      return 'java';
    case 'cpp':
    case 'cc':
    case 'cxx':
    case 'hpp':
    case 'h':
      return 'cpp';
    case 'c':
      return 'c';
    case 'go':
      return 'go';
    case 'rs':
      return 'rust';
    case 'php':
      return 'php';
    case 'js':
    case 'mjs':
    case 'cjs':
      return 'nodejs';
    case 'ts':
    case 'mts':
    case 'cts':
      return 'typescript';
    default:
      return fallback;
  }
}

export function getFileExtension(filePath: string, fallbackLanguage: BackendLanguage): string {
  const base = getBaseName(filePath);
  const dotIdx = base.lastIndexOf('.');
  if (dotIdx > 0 && dotIdx < base.length - 1) {
    return base.slice(dotIdx + 1).toLowerCase();
  }
  return getBackendLanguage(fallbackLanguage).extension;
}

export function generateUniqueFilePath(
  language: BackendLanguage,
  existingPaths: Iterable<string>,
  folder?: string
): string {
  const spec = getBackendLanguage(language);
  const dotIdx = spec.filename.lastIndexOf('.');
  const stem = dotIdx === -1 ? spec.filename : spec.filename.slice(0, dotIdx);
  const ext = dotIdx === -1 ? '' : spec.filename.slice(dotIdx);
  const normalizedFolder = folder ? normalizeRelativePath(folder) : null;
  const prefix = normalizedFolder ? `${normalizedFolder}/` : '';

  const taken = new Set<string>();
  for (const p of existingPaths) {
    taken.add(p.toLowerCase());
  }

  let candidate = `${prefix}${stem}${ext}`;
  let suffix = 2;
  while (taken.has(candidate.toLowerCase())) {
    candidate = `${prefix}${stem}${suffix}${ext}`;
    suffix += 1;
  }
  return candidate;
}

function dedupeFolders(folders: Iterable<string>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of folders) {
    const normalized = normalizeRelativePath(raw);
    if (!normalized) continue;
    for (const part of [...collectAncestorFolders(normalized), normalized]) {
      const key = part.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        result.push(part);
      }
    }
  }
  return result.sort((a, b) => a.localeCompare(b));
}

export function hydrateBackendWorkspace(input: {
  language: BackendLanguage | null;
  code: string;
  files?: BackendFile[] | null;
  folders?: string[] | null;
}): BackendWorkspaceData {
  const fallbackLang: BackendLanguage =
    input.language && isBackendLanguage(input.language) ? input.language : 'python';

  const validFiles: BackendFile[] = [];
  const seenPaths = new Set<string>();
  const seenIds = new Set<string>();

  if (Array.isArray(input.files)) {
    for (const item of input.files) {
      if (!item || typeof item !== 'object') continue;
      const path = normalizeRelativePath(String(item.path ?? ''));
      if (!path) continue;
      const lowerPath = path.toLowerCase();
      if (seenPaths.has(lowerPath)) continue;
      const lang: BackendLanguage = isBackendLanguage(item.language)
        ? item.language
        : inferBackendLanguageFromPath(path, fallbackLang);
      let id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : createBackendFileId();
      if (seenIds.has(id)) id = createBackendFileId();
      seenPaths.add(lowerPath);
      seenIds.add(id);
      validFiles.push({
        id,
        path,
        language: lang,
        content: typeof item.content === 'string' ? item.content : '',
      });
    }
  }

  if (validFiles.length === 0) {
    const spec = getBackendLanguage(fallbackLang);
    validFiles.push({
      id: 'file-1',
      path: spec.filename,
      language: fallbackLang,
      content: typeof input.code === 'string' ? input.code : '',
    });
  }

  const allFolders: string[] = [];
  if (Array.isArray(input.folders)) {
    allFolders.push(...input.folders.filter((f): f is string => typeof f === 'string'));
  }
  for (const file of validFiles) {
    allFolders.push(...collectAncestorFolders(file.path));
  }

  return {
    files: validFiles,
    folders: dedupeFolders(allFolders),
  };
}

export function addBackendFile(
  ws: BackendWorkspaceData,
  options: {
    language: BackendLanguage;
    path?: string;
    folder?: string;
    content?: string;
  }
): WorkspaceOpResult {
  if (ws.files.length >= MAX_BACKEND_FILES) {
    return { ok: false, error: `Maximum ${MAX_BACKEND_FILES} files per pen reached.` };
  }

  let resolvedPath: string;
  if (options.path && options.path.trim().length > 0) {
    const normalized = normalizeRelativePath(options.path);
    if (!normalized) {
      return { ok: false, error: 'Invalid file name or path.' };
    }
    resolvedPath = normalized;
  } else {
    resolvedPath = generateUniqueFilePath(
      options.language,
      ws.files.map((f) => f.path),
      options.folder
    );
  }

  const lower = resolvedPath.toLowerCase();
  if (ws.files.some((f) => f.path.toLowerCase() === lower)) {
    return { ok: false, error: `A file named "${resolvedPath}" already exists.` };
  }
  if (ws.folders.some((d) => d.toLowerCase() === lower)) {
    return { ok: false, error: `A folder named "${resolvedPath}" already exists.` };
  }

  const inferredLang = options.path
    ? inferBackendLanguageFromPath(resolvedPath, options.language)
    : options.language;

  const createdFile: BackendFile = {
    id: createBackendFileId(),
    path: resolvedPath,
    language: inferredLang,
    content: options.content ?? '',
  };

  const folders = dedupeFolders([...ws.folders, ...collectAncestorFolders(resolvedPath)]);
  return {
    ok: true,
    data: {
      files: [...ws.files, createdFile],
      folders,
    },
    createdFile,
  };
}

export function addBackendFolder(ws: BackendWorkspaceData, rawPath: string): WorkspaceOpResult {
  if (ws.folders.length >= MAX_BACKEND_FOLDERS) {
    return { ok: false, error: `Maximum ${MAX_BACKEND_FOLDERS} folders per pen reached.` };
  }

  const normalized = normalizeRelativePath(rawPath);
  if (!normalized) {
    return { ok: false, error: 'Invalid folder name or path.' };
  }

  const lower = normalized.toLowerCase();
  if (ws.files.some((f) => f.path.toLowerCase() === lower)) {
    return { ok: false, error: `A file named "${normalized}" already exists.` };
  }
  if (ws.folders.some((d) => d.toLowerCase() === lower)) {
    return { ok: false, error: `Folder "${normalized}" already exists.` };
  }

  const folders = dedupeFolders([...ws.folders, normalized]);
  if (folders.length > MAX_BACKEND_FOLDERS) {
    return { ok: false, error: `Maximum ${MAX_BACKEND_FOLDERS} folders per pen reached.` };
  }

  return {
    ok: true,
    data: {
      files: ws.files,
      folders,
    },
    createdFolder: normalized,
  };
}

export function renameBackendFile(
  ws: BackendWorkspaceData,
  fileId: string,
  rawNewPath: string
): WorkspaceOpResult {
  const target = ws.files.find((f) => f.id === fileId);
  if (!target) {
    return { ok: false, error: 'File not found.' };
  }

  const normalized = normalizeRelativePath(rawNewPath);
  if (!normalized) {
    return { ok: false, error: 'Invalid file name or path.' };
  }

  const lower = normalized.toLowerCase();
  if (ws.files.some((f) => f.id !== fileId && f.path.toLowerCase() === lower)) {
    return { ok: false, error: `A file named "${normalized}" already exists.` };
  }
  if (ws.folders.some((d) => d.toLowerCase() === lower)) {
    return { ok: false, error: `A folder named "${normalized}" already exists.` };
  }

  const nextLanguage = inferBackendLanguageFromPath(normalized, target.language);
  const files = ws.files.map((f) =>
    f.id === fileId ? { ...f, path: normalized, language: nextLanguage } : f
  );
  const folders = dedupeFolders([...ws.folders, ...collectAncestorFolders(normalized)]);

  return {
    ok: true,
    data: { files, folders },
  };
}

export function renameBackendFolder(
  ws: BackendWorkspaceData,
  oldFolder: string,
  rawNewFolder: string
): WorkspaceOpResult {
  const normalizedOld = normalizeRelativePath(oldFolder);
  const normalizedNew = normalizeRelativePath(rawNewFolder);
  if (!normalizedOld || !normalizedNew) {
    return { ok: false, error: 'Invalid folder name or path.' };
  }

  if (normalizedOld.toLowerCase() === normalizedNew.toLowerCase() && normalizedOld === normalizedNew) {
    return { ok: true, data: ws };
  }

  const oldLower = normalizedOld.toLowerCase();
  const newLower = normalizedNew.toLowerCase();
  if (newLower.startsWith(`${oldLower}/`)) {
    return { ok: false, error: 'Cannot move a folder into itself.' };
  }

  const prefix = `${normalizedOld}/`;
  const isInsideOld = (p: string) =>
    p.toLowerCase() === oldLower || p.toLowerCase().startsWith(`${oldLower}/`);

  if (ws.files.some((f) => !isInsideOld(f.path) && f.path.toLowerCase() === newLower)) {
    return { ok: false, error: `A file named "${normalizedNew}" already exists.` };
  }
  if (ws.folders.some((d) => !isInsideOld(d) && d.toLowerCase() === newLower)) {
    return { ok: false, error: `Folder "${normalizedNew}" already exists.` };
  }

  const renamePrefix = (p: string) => {
    if (p.toLowerCase() === oldLower) return normalizedNew;
    if (p.toLowerCase().startsWith(`${oldLower}/`)) {
      return `${normalizedNew}/${p.slice(prefix.length)}`;
    }
    return p;
  };

  const files = ws.files.map((f) => ({ ...f, path: renamePrefix(f.path) }));
  const renamedFolders = ws.folders.map(renamePrefix);
  const folders = dedupeFolders([
    ...renamedFolders,
    ...files.flatMap((f) => collectAncestorFolders(f.path)),
  ]);

  return {
    ok: true,
    data: { files, folders },
  };
}

export function deleteBackendFile(ws: BackendWorkspaceData, fileId: string): WorkspaceOpResult {
  if (ws.files.length <= 1) {
    return { ok: false, error: 'At least one file must remain in the pen.' };
  }
  const files = ws.files.filter((f) => f.id !== fileId);
  if (files.length === ws.files.length) {
    return { ok: false, error: 'File not found.' };
  }
  return {
    ok: true,
    data: { files, folders: ws.folders },
  };
}

export function deleteBackendFolder(
  ws: BackendWorkspaceData,
  folderPath: string
): WorkspaceOpResult {
  const normalized = normalizeRelativePath(folderPath);
  if (!normalized) {
    return { ok: false, error: 'Invalid folder path.' };
  }
  const lower = normalized.toLowerCase();
  const isInside = (p: string) => p.toLowerCase() === lower || p.toLowerCase().startsWith(`${lower}/`);

  const files = ws.files.filter((f) => !isInside(f.path));
  if (files.length === 0) {
    return { ok: false, error: 'Cannot delete this folder because at least one file must remain.' };
  }
  const folders = ws.folders.filter((d) => !isInside(d));

  return {
    ok: true,
    data: { files, folders },
  };
}

export function buildFileTree(files: BackendFile[], folders: string[]): FileTreeNode[] {
  interface MutableFolder {
    path: string;
    name: string;
    folders: Map<string, MutableFolder>;
    files: BackendFile[];
  }

  const root: MutableFolder = {
    path: '',
    name: '',
    folders: new Map(),
    files: [],
  };

  function ensureFolder(folderPath: string): MutableFolder {
    let current = root;
    const segments = folderPath.split('/').filter(Boolean);
    let built = '';
    for (const seg of segments) {
      built = built ? `${built}/${seg}` : seg;
      let next = current.folders.get(seg.toLowerCase());
      if (!next) {
        next = { path: built, name: seg, folders: new Map(), files: [] };
        current.folders.set(seg.toLowerCase(), next);
      }
      current = next;
    }
    return current;
  }

  for (const folder of folders) {
    ensureFolder(folder);
  }

  for (const file of files) {
    const parent = getParentFolder(file.path);
    const target = parent ? ensureFolder(parent) : root;
    target.files.push(file);
  }

  function toNodes(node: MutableFolder): FileTreeNode[] {
    const folderNodes: FileTreeNode[] = Array.from(node.folders.values())
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((sub) => ({
        type: 'folder',
        path: sub.path,
        name: sub.name,
        children: toNodes(sub),
      }));

    const fileNodes: FileTreeNode[] = [...node.files]
      .sort((a, b) => getBaseName(a.path).localeCompare(getBaseName(b.path)))
      .map((file) => ({
        type: 'file',
        file,
        path: file.path,
        name: getBaseName(file.path),
      }));

    return [...folderNodes, ...fileNodes];
  }

  return toNodes(root);
}
