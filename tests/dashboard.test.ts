import { describe, expect, it } from 'vitest';
import { computeDashboardStats, filterAndSortPens } from '@/lib/dashboard';
import type { PublicPen } from '@/lib/types';

const SAMPLE_PENS: PublicPen[] = [
  {
    id: 'pen-alpha',
    title: 'Landing Card',
    kind: 'frontend',
    language: null,
    html: '<div></div>',
    css: '',
    js: '',
    code: '',
    files: [],
    folders: [],
    userId: 'u1',
    visibility: 'public',
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-03T10:00:00.000Z',
    viewCount: 10,
  },
  {
    id: 'pen-beta',
    title: 'Binary Search Solver',
    kind: 'backend',
    language: 'cpp',
    html: '',
    css: '',
    js: '',
    code: 'int main() {}',
    files: [
      { id: 'f1', path: 'src/solver.cpp', language: 'cpp', content: 'int main() {}' },
    ],
    folders: ['src'],
    userId: 'u1',
    visibility: 'private',
    createdAt: '2026-01-04T10:00:00.000Z',
    updatedAt: '2026-01-04T12:00:00.000Z',
    viewCount: 2,
  },
  {
    id: 'pen-gamma',
    title: 'API Helper',
    kind: 'backend',
    language: 'python',
    html: '',
    css: '',
    js: '',
    code: 'print("hi")',
    files: [
      { id: 'f2', path: 'main.py', language: 'python', content: 'print("hi")' },
    ],
    folders: [],
    userId: 'u1',
    visibility: 'secret-link',
    createdAt: '2026-01-02T10:00:00.000Z',
    updatedAt: '2026-01-05T10:00:00.000Z',
    viewCount: 5,
  },
];

describe('dashboard helpers', () => {
  it('computes stats across kinds and visibilities', () => {
    expect(computeDashboardStats(SAMPLE_PENS)).toEqual({
      total: 3,
      frontend: 1,
      backend: 2,
      publicCount: 1,
      privateCount: 1,
      secretCount: 1,
    });
    expect(computeDashboardStats([])).toEqual({
      total: 0,
      frontend: 0,
      backend: 0,
      publicCount: 0,
      privateCount: 0,
      secretCount: 0,
    });
  });

  it('filters by query against title, ID, language label, and file path', () => {
    expect(
      filterAndSortPens(SAMPLE_PENS, {
        query: 'landing',
        kind: 'all',
        visibility: 'all',
        sort: 'updated',
      }).map((p) => p.id)
    ).toEqual(['pen-alpha']);

    expect(
      filterAndSortPens(SAMPLE_PENS, {
        query: 'pen-gamma',
        kind: 'all',
        visibility: 'all',
        sort: 'updated',
      }).map((p) => p.id)
    ).toEqual(['pen-gamma']);

    expect(
      filterAndSortPens(SAMPLE_PENS, {
        query: 'c++',
        kind: 'all',
        visibility: 'all',
        sort: 'updated',
      }).map((p) => p.id)
    ).toEqual(['pen-beta']);

    expect(
      filterAndSortPens(SAMPLE_PENS, {
        query: 'src/solver.cpp',
        kind: 'all',
        visibility: 'all',
        sort: 'updated',
      }).map((p) => p.id)
    ).toEqual(['pen-beta']);
  });

  it('filters by kind and visibility', () => {
    expect(
      filterAndSortPens(SAMPLE_PENS, {
        query: '',
        kind: 'frontend',
        visibility: 'all',
        sort: 'updated',
      }).map((p) => p.id)
    ).toEqual(['pen-alpha']);

    expect(
      filterAndSortPens(SAMPLE_PENS, {
        query: '',
        kind: 'backend',
        visibility: 'private',
        sort: 'updated',
      }).map((p) => p.id)
    ).toEqual(['pen-beta']);

    expect(
      filterAndSortPens(SAMPLE_PENS, {
        query: '',
        kind: 'all',
        visibility: 'secret-link',
        sort: 'updated',
      }).map((p) => p.id)
    ).toEqual(['pen-gamma']);
  });

  it('sorts by updated, created, and title', () => {
    expect(
      filterAndSortPens(SAMPLE_PENS, {
        query: '',
        kind: 'all',
        visibility: 'all',
        sort: 'updated',
      }).map((p) => p.id)
    ).toEqual(['pen-gamma', 'pen-beta', 'pen-alpha']);

    expect(
      filterAndSortPens(SAMPLE_PENS, {
        query: '',
        kind: 'all',
        visibility: 'all',
        sort: 'created',
      }).map((p) => p.id)
    ).toEqual(['pen-beta', 'pen-gamma', 'pen-alpha']);

    expect(
      filterAndSortPens(SAMPLE_PENS, {
        query: '',
        kind: 'all',
        visibility: 'all',
        sort: 'title',
      }).map((p) => p.title)
    ).toEqual(['API Helper', 'Binary Search Solver', 'Landing Card']);
  });
});
