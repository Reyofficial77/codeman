import { getBackendLanguage } from './languages';
import type { PenVisibility, PublicPen } from './types';

export type DashboardKindFilter = 'all' | 'frontend' | 'backend';
export type DashboardVisibilityFilter = 'all' | PenVisibility;
export type DashboardSortKey = 'updated' | 'created' | 'title';

export interface DashboardFilterOptions {
  query: string;
  kind: DashboardKindFilter;
  visibility: DashboardVisibilityFilter;
  sort: DashboardSortKey;
}

export interface DashboardStats {
  total: number;
  frontend: number;
  backend: number;
  publicCount: number;
  privateCount: number;
  secretCount: number;
}

function matchesQuery(pen: PublicPen, lowerQuery: string): boolean {
  if (!lowerQuery) return true;
  if (pen.title.toLowerCase().includes(lowerQuery)) return true;
  if (pen.id.toLowerCase().includes(lowerQuery)) return true;
  if (pen.kind.toLowerCase().includes(lowerQuery)) return true;
  if (pen.language) {
    if (pen.language.toLowerCase().includes(lowerQuery)) return true;
    try {
      const spec = getBackendLanguage(pen.language);
      if (spec.label.toLowerCase().includes(lowerQuery)) return true;
    } catch {
      // Ignore unknown language values.
    }
  }
  if (pen.files.some((file) => file.path.toLowerCase().includes(lowerQuery))) {
    return true;
  }
  return false;
}

export function filterAndSortPens(
  pens: readonly PublicPen[],
  options: DashboardFilterOptions
): PublicPen[] {
  const lowerQuery = options.query.trim().toLowerCase();

  const filtered = pens.filter((pen) => {
    if (options.kind !== 'all' && pen.kind !== options.kind) return false;
    if (options.visibility !== 'all' && pen.visibility !== options.visibility) return false;
    return matchesQuery(pen, lowerQuery);
  });

  return filtered.sort((a, b) => {
    if (options.sort === 'title') {
      const cmp = a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
      if (cmp !== 0) return cmp;
      return b.updatedAt.localeCompare(a.updatedAt);
    }
    if (options.sort === 'created') {
      return b.createdAt.localeCompare(a.createdAt);
    }
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export function computeDashboardStats(pens: readonly PublicPen[]): DashboardStats {
  let frontend = 0;
  let backend = 0;
  let publicCount = 0;
  let privateCount = 0;
  let secretCount = 0;

  for (const pen of pens) {
    if (pen.kind === 'backend') backend += 1;
    else frontend += 1;

    if (pen.visibility === 'private') privateCount += 1;
    else if (pen.visibility === 'secret-link') secretCount += 1;
    else publicCount += 1;
  }

  return {
    total: pens.length,
    frontend,
    backend,
    publicCount,
    privateCount,
    secretCount,
  };
}
