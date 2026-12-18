import React from 'react';
import type { PanelKey } from '@/lib/types';

export function HtmlIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M4 3L5.45 19.35L12 21.2L18.55 19.35L20 3H4Z" fill="#E44D26" />
      <path d="M12 4.35V19.8L17.3 18.3L18.55 4.35H12Z" fill="#F16529" />
      <path
        d="M12 9.4H8.65L8.45 7.2H12V5.1H6.2L6.8 11.5H12V9.4ZM12 15.1L9.6 14.45L9.45 12.7H7.35L7.65 16.1L12 17.3V15.1Z"
        fill="#EBEBEB"
      />
      <path
        d="M12 9.4V11.5H14.95L14.65 14.45L12 15.1V17.3L16.35 16.1L17.05 9.4H12ZM12 5.1V7.2H17.25L17.45 5.1H12Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function CssIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M4 3L5.45 19.35L12 21.2L18.55 19.35L20 3H4Z" fill="#264DE4" />
      <path d="M12 4.35V19.8L17.3 18.3L18.55 4.35H12Z" fill="#2965F1" />
      <path
        d="M12 9.4H7.25L7.45 11.5H12V9.4ZM12 5.1H6.85L7.05 7.2H12V5.1ZM12 15.1L9.6 14.45L9.45 12.7H7.35L7.65 16.1L12 17.3V15.1Z"
        fill="#EBEBEB"
      />
      <path
        d="M12 9.4V11.5H14.95L14.65 14.45L12 15.1V17.3L16.35 16.1L17.25 5.1H12V7.2H15.15L14.95 9.4H12Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function JsIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="2" y="2" width="20" height="20" rx="3" fill="#F7DF1E" />
      <path
        d="M10.8 14.7C10.8 16.35 9.85 17.2 8.4 17.2C7.45 17.2 6.8 16.75 6.4 16.15L7.55 15.35C7.75 15.7 8 15.9 8.35 15.9C8.85 15.9 9.15 15.6 9.15 14.75V10.4H10.8V14.7ZM14.65 17.25C13.3 17.25 12.35 16.65 11.85 15.8L13.05 15C13.4 15.5 13.85 15.9 14.65 15.9C15.3 15.9 15.7 15.6 15.7 15.15C15.7 14.65 15.3 14.45 14.35 14.05L13.85 13.85C12.65 13.35 11.95 12.7 11.95 11.45C11.95 10.25 12.85 9.35 14.3 9.35C15.35 9.35 16.1 9.75 16.65 10.5L15.45 11.25C15.15 10.8 14.8 10.6 14.3 10.6C13.8 10.6 13.5 10.9 13.5 11.25C13.5 11.7 13.85 11.9 14.75 12.3L15.25 12.5C16.6 13.05 17.35 13.65 17.35 15.05C17.35 16.45 16.25 17.25 14.65 17.25Z"
        fill="#141922"
      />
    </svg>
  );
}

export function LanguageIcon({ panel, size = 16 }: { panel: PanelKey; size?: number }) {
  if (panel === 'html') return <HtmlIcon size={size} />;
  if (panel === 'css') return <CssIcon size={size} />;
  return <JsIcon size={size} />;
}
