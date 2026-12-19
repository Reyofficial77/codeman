export type LayoutPreset = 'left' | 'top' | 'right';
export type ThemeMode = 'dark' | 'light';
export type PanelKey = 'html' | 'css' | 'js';
export type MobileTab = PanelKey | 'result';
export type PenVisibility = 'public' | 'private' | 'secret-link';
export type PenKind = 'frontend' | 'backend';
export type BackendLanguage =
  | 'python'
  | 'java'
  | 'cpp'
  | 'c'
  | 'go'
  | 'rust'
  | 'php'
  | 'nodejs'
  | 'typescript';
export type EditorLanguage = PanelKey | BackendLanguage;

export interface BackendRunResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  compileOutput: string;
  statusId: number;
  statusDescription: string;
  timeSec: string | null;
  memoryKb: number | null;
  runtime: string;
}

export interface VisibleEditors {
  html: boolean;
  css: boolean;
  js: boolean;
}

export interface EditorSettings {
  theme: ThemeMode;
  wordWrap: boolean;
  fontSize: number;
  autoUpdate: boolean;
  disableJs: boolean;
}

export interface BackendFile {
  id: string;
  path: string;
  language: BackendLanguage;
  content: string;
}

export interface BackendWorkspaceData {
  files: BackendFile[];
  folders: string[];
}

export interface Pen {
  id: string;
  title: string;
  kind: PenKind;
  language: BackendLanguage | null;
  html: string;
  css: string;
  js: string;
  code: string;
  files: BackendFile[];
  folders: string[];
  ownerKey: string;
  userId: string | null;
  visibility: PenVisibility;
  createdAt: string;
  updatedAt: string;
  viewCount: number;
}

export interface PublicPen {
  id: string;
  title: string;
  kind: PenKind;
  language: BackendLanguage | null;
  html: string;
  css: string;
  js: string;
  code: string;
  files: BackendFile[];
  folders: string[];
  userId: string | null;
  visibility: PenVisibility;
  createdAt: string;
  updatedAt: string;
  viewCount: number;
}

export interface User {
  id: string;
  email: string;
  passwordHash: string | null;
  name: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
}

export interface RuntimeErrorItem {
  id: string;
  message: string;
  line: number;
}

export interface SyntaxErrorInfo {
  message: string;
  line: number | null;
}
