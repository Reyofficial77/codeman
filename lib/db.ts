import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { nanoid } from 'nanoid';
import { hydrateBackendWorkspace } from './backend-files';
import { isBackendLanguage } from './languages';
import type { BackendFile, BackendLanguage, Pen, PenKind, PenVisibility, PublicPen, User } from './types';

interface LocalStore {
  pens: Pen[];
  users: User[];
}

const DATA_DIR = path.join(process.cwd(), '.codeman-data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

let writeQueue: Promise<unknown> = Promise.resolve();
let schemaPromise: Promise<void> | null = null;

function hasDatabaseUrl(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

async function ensureSchema(): Promise<void> {
  if (!hasDatabaseUrl()) {
    if (process.env.VERCEL === '1') {
      throw new Error('DATABASE_URL_MISSING: DATABASE_URL is required on Vercel.');
    }
    return;
  }

  if (!schemaPromise) {
    schemaPromise = (async () => {
      const sql = neon(process.env.DATABASE_URL!);
      await sql`
        create table if not exists users (
          id uuid primary key default gen_random_uuid(),
          email text unique not null,
          password_hash text,
          name text,
          avatar_url text,
          created_at timestamptz not null default now()
        )
      `;
      await sql`alter table users add column if not exists password_hash text`;
      await sql`
        create table if not exists pens (
          id text primary key,
          title text not null default 'Untitled',
          kind text not null default 'frontend',
          language text,
          html text not null default '',
          css text not null default '',
          js text not null default '',
          code text not null default '',
          files jsonb,
          folders jsonb,
          owner_key uuid not null,
          user_id uuid references users(id) on delete cascade,
          visibility text not null default 'public',
          created_at timestamptz not null default now(),
          updated_at timestamptz not null default now(),
          view_count integer not null default 0
        )
      `;
      await sql`alter table pens add column if not exists kind text not null default 'frontend'`;
      await sql`alter table pens add column if not exists language text`;
      await sql`alter table pens add column if not exists code text not null default ''`;
      await sql`alter table pens add column if not exists files jsonb`;
      await sql`alter table pens add column if not exists folders jsonb`;
      await sql`create index if not exists idx_pens_user_id on pens(user_id)`;
      await sql`create index if not exists idx_pens_created_at on pens(created_at desc)`;
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }

  return schemaPromise;
}

async function readLocalStore(): Promise<LocalStore> {
  if (process.env.VERCEL === '1') {
    throw new Error('DATABASE_URL_MISSING: DATABASE_URL is required on Vercel.');
  }
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalStore>;
    return {
      pens: Array.isArray(parsed.pens) ? parsed.pens : [],
      users: Array.isArray(parsed.users) ? parsed.users : [],
    };
  } catch {
    return { pens: [], users: [] };
  }
}

async function mutateLocalStore<T>(fn: (store: LocalStore) => T): Promise<T> {
  if (process.env.VERCEL === '1') {
    throw new Error('DATABASE_URL_MISSING: DATABASE_URL is required on Vercel.');
  }
  const next = writeQueue.then(async () => {
    const store = await readLocalStore();
    const result = fn(store);
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
    return result;
  });
  writeQueue = next.catch(() => undefined);
  return next;
}

function parseJsonArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (typeof value === 'string' && value.trim().length > 0) {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function normalizePen(raw: Pen): Pen {
  const kind: PenKind = raw.kind === 'backend' ? 'backend' : 'frontend';
  const language: BackendLanguage | null =
    kind === 'backend' && isBackendLanguage(raw.language) ? raw.language : null;
  const code = String(raw.code ?? '');
  const hydrated =
    kind === 'backend'
      ? hydrateBackendWorkspace({
          language,
          code,
          files: Array.isArray(raw.files) ? raw.files : null,
          folders: Array.isArray(raw.folders) ? raw.folders : null,
        })
      : { files: [] as BackendFile[], folders: [] as string[] };
  return {
    ...raw,
    kind,
    language: kind === 'backend' ? language ?? hydrated.files[0].language : null,
    html: String(raw.html ?? ''),
    css: String(raw.css ?? ''),
    js: String(raw.js ?? ''),
    code,
    files: hydrated.files,
    folders: hydrated.folders,
  };
}

function mapPenRow(row: Record<string, unknown>): Pen {
  const kind: PenKind = row.kind === 'backend' ? 'backend' : 'frontend';
  const language: BackendLanguage | null =
    kind === 'backend' && isBackendLanguage(row.language) ? row.language : null;
  const code = String(row.code ?? '');
  const rawFiles = parseJsonArray<BackendFile>(row.files);
  const rawFolders = parseJsonArray<string>(row.folders);
  const hydrated =
    kind === 'backend'
      ? hydrateBackendWorkspace({
          language,
          code,
          files: rawFiles,
          folders: rawFolders,
        })
      : { files: [] as BackendFile[], folders: [] as string[] };
  return {
    id: String(row.id),
    title: String(row.title ?? 'Untitled'),
    kind,
    language: kind === 'backend' ? language ?? hydrated.files[0].language : null,
    html: String(row.html ?? ''),
    css: String(row.css ?? ''),
    js: String(row.js ?? ''),
    code,
    files: hydrated.files,
    folders: hydrated.folders,
    ownerKey: String(row.owner_key),
    userId: row.user_id ? String(row.user_id) : null,
    visibility: (row.visibility as PenVisibility) ?? 'public',
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
    viewCount: Number(row.view_count ?? 0),
  };
}

function mapUserRow(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    email: String(row.email),
    passwordHash: row.password_hash ? String(row.password_hash) : null,
    name: row.name ? String(row.name) : null,
    avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

export function toPublicPen(pen: Pen): PublicPen {
  return {
    id: pen.id,
    title: pen.title,
    kind: pen.kind,
    language: pen.language,
    html: pen.html,
    css: pen.css,
    js: pen.js,
    code: pen.code,
    files: pen.files,
    folders: pen.folders,
    userId: pen.userId,
    visibility: pen.visibility,
    createdAt: pen.createdAt,
    updatedAt: pen.updatedAt,
    viewCount: pen.viewCount,
  };
}

export async function createPen(input: {
  title: string;
  kind?: PenKind;
  language?: BackendLanguage | null;
  html: string;
  css: string;
  js: string;
  code?: string;
  files?: BackendFile[];
  folders?: string[];
  userId?: string | null;
  visibility?: PenVisibility;
}): Promise<Pen> {
  await ensureSchema();
  const id = nanoid(10);
  const ownerKey = crypto.randomUUID();
  const visibility = input.visibility ?? 'public';
  const userId = input.userId ?? null;
  const kind: PenKind = input.kind === 'backend' ? 'backend' : 'frontend';
  const language: BackendLanguage | null =
    kind === 'backend' && isBackendLanguage(input.language) ? input.language : null;
  const code = input.code ?? '';
  const hydrated =
    kind === 'backend'
      ? hydrateBackendWorkspace({
          language,
          code,
          files: input.files ?? null,
          folders: input.folders ?? null,
        })
      : { files: [] as BackendFile[], folders: [] as string[] };
  const resolvedLanguage = kind === 'backend' ? language ?? hydrated.files[0].language : null;

  if (hasDatabaseUrl()) {
    const sql = neon(process.env.DATABASE_URL!);
    const filesJson = kind === 'backend' ? JSON.stringify(hydrated.files) : null;
    const foldersJson = kind === 'backend' ? JSON.stringify(hydrated.folders) : null;
    const rows = await sql`
      insert into pens (id, title, kind, language, html, css, js, code, files, folders, owner_key, user_id, visibility)
      values (${id}, ${input.title}, ${kind}, ${resolvedLanguage}, ${input.html}, ${input.css}, ${input.js}, ${code}, ${filesJson}::jsonb, ${foldersJson}::jsonb, ${ownerKey}, ${userId}, ${visibility})
      returning *
    `;
    return mapPenRow(rows[0] as Record<string, unknown>);
  }

  const now = new Date().toISOString();
  const pen: Pen = {
    id,
    title: input.title,
    kind,
    language: resolvedLanguage,
    html: input.html,
    css: input.css,
    js: input.js,
    code,
    files: hydrated.files,
    folders: hydrated.folders,
    ownerKey,
    userId,
    visibility,
    createdAt: now,
    updatedAt: now,
    viewCount: 0,
  };
  return mutateLocalStore((store) => {
    store.pens.push(pen);
    return pen;
  });
}

export async function getPenById(id: string): Promise<Pen | null> {
  await ensureSchema();
  if (hasDatabaseUrl()) {
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`select * from pens where id = ${id} limit 1`;
    return rows[0] ? mapPenRow(rows[0] as Record<string, unknown>) : null;
  }

  const store = await readLocalStore();
  const found = store.pens.find((p) => p.id === id);
  return found ? normalizePen(found) : null;
}

export async function updatePen(
  id: string,
  patch: Partial<
    Pick<Pen, 'title' | 'kind' | 'language' | 'html' | 'css' | 'js' | 'code' | 'files' | 'folders' | 'visibility'>
  >
): Promise<Pen | null> {
  await ensureSchema();
  if (hasDatabaseUrl()) {
    const existing = await getPenById(id);
    if (!existing) return null;
    const nextKind: PenKind = patch.kind ?? existing.kind;
    const nextLanguage: BackendLanguage | null =
      nextKind === 'backend'
        ? patch.language !== undefined
          ? patch.language
          : existing.language
        : null;
    const nextCode = patch.code ?? existing.code;
    const hydrated =
      nextKind === 'backend'
        ? hydrateBackendWorkspace({
            language: nextLanguage,
            code: nextCode,
            files: patch.files !== undefined ? patch.files : existing.files,
            folders: patch.folders !== undefined ? patch.folders : existing.folders,
          })
        : { files: [] as BackendFile[], folders: [] as string[] };
    const filesJson = nextKind === 'backend' ? JSON.stringify(hydrated.files) : null;
    const foldersJson = nextKind === 'backend' ? JSON.stringify(hydrated.folders) : null;
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      update pens
      set
        title = ${patch.title ?? existing.title},
        kind = ${nextKind},
        language = ${nextLanguage},
        html = ${patch.html ?? existing.html},
        css = ${patch.css ?? existing.css},
        js = ${patch.js ?? existing.js},
        code = ${nextCode},
        files = ${filesJson}::jsonb,
        folders = ${foldersJson}::jsonb,
        visibility = ${patch.visibility ?? existing.visibility},
        updated_at = now()
      where id = ${id}
      returning *
    `;
    return rows[0] ? mapPenRow(rows[0] as Record<string, unknown>) : null;
  }

  return mutateLocalStore((store) => {
    const idx = store.pens.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const updated = normalizePen({
      ...store.pens[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    });
    store.pens[idx] = updated;
    return updated;
  });
}

export async function deletePen(id: string): Promise<boolean> {
  await ensureSchema();
  if (hasDatabaseUrl()) {
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`delete from pens where id = ${id} returning id`;
    return rows.length > 0;
  }

  return mutateLocalStore((store) => {
    const before = store.pens.length;
    store.pens = store.pens.filter((p) => p.id !== id);
    return store.pens.length < before;
  });
}

export async function listPensByUserId(userId: string): Promise<PublicPen[]> {
  await ensureSchema();
  if (hasDatabaseUrl()) {
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      select * from pens
      where user_id = ${userId}
      order by updated_at desc
    `;
    return rows.map((r) => toPublicPen(mapPenRow(r as Record<string, unknown>)));
  }

  const store = await readLocalStore();
  return store.pens
    .filter((p) => p.userId === userId)
    .map(normalizePen)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map(toPublicPen);
}

export async function claimPensForUser(
  userId: string,
  claims: Array<{ id: string; ownerKey: string }>
): Promise<string[]> {
  await ensureSchema();
  if (claims.length === 0) return [];

  if (hasDatabaseUrl()) {
    const sql = neon(process.env.DATABASE_URL!);
    const claimedIds: string[] = [];
    for (const item of claims) {
      const rows = await sql`
        update pens
        set user_id = ${userId}, updated_at = now()
        where id = ${item.id}
          and owner_key = ${item.ownerKey}
          and user_id is null
        returning id
      `;
      if (rows[0]) {
        claimedIds.push(String((rows[0] as Record<string, unknown>).id));
      }
    }
    return claimedIds;
  }

  return mutateLocalStore((store) => {
    const claimedIds: string[] = [];
    for (const claim of claims) {
      const pen = store.pens.find(
        (p) => p.id === claim.id && p.ownerKey === claim.ownerKey && p.userId === null
      );
      if (pen) {
        pen.userId = userId;
        pen.updatedAt = new Date().toISOString();
        claimedIds.push(pen.id);
      }
    }
    return claimedIds;
  });
}

export async function findUserByEmail(email: string): Promise<User | null> {
  await ensureSchema();
  const normalized = email.trim().toLowerCase();
  if (hasDatabaseUrl()) {
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`select * from users where lower(email) = ${normalized} limit 1`;
    return rows[0] ? mapUserRow(rows[0] as Record<string, unknown>) : null;
  }

  const store = await readLocalStore();
  return store.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
}

export async function findUserById(id: string): Promise<User | null> {
  await ensureSchema();
  if (hasDatabaseUrl()) {
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`select * from users where id = ${id} limit 1`;
    return rows[0] ? mapUserRow(rows[0] as Record<string, unknown>) : null;
  }

  const store = await readLocalStore();
  return store.users.find((u) => u.id === id) ?? null;
}

export async function createUser(input: {
  email: string;
  passwordHash: string | null;
  name?: string | null;
  avatarUrl?: string | null;
}): Promise<User> {
  await ensureSchema();
  const email = input.email.trim().toLowerCase();
  const name = input.name?.trim() || null;
  const avatarUrl = input.avatarUrl ?? null;

  if (hasDatabaseUrl()) {
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      insert into users (email, password_hash, name, avatar_url)
      values (${email}, ${input.passwordHash}, ${name}, ${avatarUrl})
      returning *
    `;
    return mapUserRow(rows[0] as Record<string, unknown>);
  }

  const user: User = {
    id: crypto.randomUUID(),
    email,
    passwordHash: input.passwordHash,
    name,
    avatarUrl,
    createdAt: new Date().toISOString(),
  };
  return mutateLocalStore((store) => {
    store.users.push(user);
    return user;
  });
}

export async function upsertOAuthUser(input: {
  email: string;
  name: string | null;
  avatarUrl: string | null;
}): Promise<User> {
  await ensureSchema();
  const existing = await findUserByEmail(input.email);
  if (existing) {
    if (hasDatabaseUrl()) {
      const sql = neon(process.env.DATABASE_URL!);
      const rows = await sql`
        update users
        set
          name = coalesce(${input.name}, name),
          avatar_url = coalesce(${input.avatarUrl}, avatar_url)
        where id = ${existing.id}
        returning *
      `;
      return mapUserRow(rows[0] as Record<string, unknown>);
    }

    return mutateLocalStore((store) => {
      const user = store.users.find((u) => u.id === existing.id);
      if (user) {
        user.name = input.name ?? user.name;
        user.avatarUrl = input.avatarUrl ?? user.avatarUrl;
        return user;
      }
      return existing;
    });
  }

  return createUser({
    email: input.email,
    passwordHash: null,
    name: input.name,
    avatarUrl: input.avatarUrl,
  });
}
