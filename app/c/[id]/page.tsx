import React from 'react';
import { SavedPenPage } from '@/components/editor/SavedPenPage';

export const dynamic = 'force-dynamic';

export default async function CodeEditorPenPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <SavedPenPage id={id} query={query} />;
}
