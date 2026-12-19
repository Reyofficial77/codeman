import React from 'react';
import type { EditorLanguage } from '@/lib/types';

export function LanguageIcon({ panel, size = 16 }: { panel: EditorLanguage; size?: number }) {
  const className =
    panel === 'rust' ? 'shrink-0 object-contain lang-icon-mono' : 'shrink-0 object-contain';

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/icons/languages/${panel}.svg`}
      alt=""
      width={size}
      height={size}
      aria-hidden="true"
      decoding="async"
      className={className}
    />
  );
}
