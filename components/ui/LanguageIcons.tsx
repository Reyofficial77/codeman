import React from 'react';
import type { EditorLanguage } from '@/lib/types';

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

function BadgeIcon({
  size = 16,
  bg,
  fg = '#FFFFFF',
  label,
  fontSize = 9,
}: {
  size?: number;
  bg: string;
  fg?: string;
  label: string;
  fontSize?: number;
}) {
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
      <rect x="2" y="2" width="20" height="20" rx="4" fill={bg} />
      <text
        x="12"
        y="12.5"
        textAnchor="middle"
        dominantBaseline="central"
        fill={fg}
        fontSize={fontSize}
        fontWeight="700"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        {label}
      </text>
    </svg>
  );
}

export function PythonIcon({ size = 16 }: { size?: number }) {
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
      <path
        d="M11.9 2.5C8.5 2.5 8.7 4 8.7 4V6.3H12.1V7H6.8C6.8 7 4 6.7 4 10.5C4 14.3 6.4 14.1 6.4 14.1H7.9V12.1C7.9 12.1 7.8 9.7 10.3 9.7H14C14 9.7 16.1 9.7 16.1 7.6V4.6C16.1 4.6 16.4 2.5 11.9 2.5ZM10 3.9C10.4 3.9 10.7 4.2 10.7 4.6C10.7 5 10.4 5.3 10 5.3C9.6 5.3 9.3 5 9.3 4.6C9.3 4.2 9.6 3.9 10 3.9Z"
        fill="#3776AB"
      />
      <path
        d="M12.1 21.5C15.5 21.5 15.3 20 15.3 20V17.7H11.9V17H17.2C17.2 17 20 17.3 20 13.5C20 9.7 17.6 9.9 17.6 9.9H16.1V11.9C16.1 11.9 16.2 14.3 13.7 14.3H10C10 14.3 7.9 14.3 7.9 16.4V19.4C7.9 19.4 7.6 21.5 12.1 21.5ZM14 20.1C13.6 20.1 13.3 19.8 13.3 19.4C13.3 19 13.6 18.7 14 18.7C14.4 18.7 14.7 19 14.7 19.4C14.7 19.8 14.4 20.1 14 20.1Z"
        fill="#FFD43B"
      />
    </svg>
  );
}

export function LanguageIcon({ panel, size = 16 }: { panel: EditorLanguage; size?: number }) {
  switch (panel) {
    case 'html':
      return <HtmlIcon size={size} />;
    case 'css':
      return <CssIcon size={size} />;
    case 'js':
      return <JsIcon size={size} />;
    case 'python':
      return <PythonIcon size={size} />;
    case 'java':
      return <BadgeIcon size={size} bg="#E76F00" label="JV" fontSize={9.5} />;
    case 'cpp':
      return <BadgeIcon size={size} bg="#00599C" label="C+" fontSize={9.5} />;
    case 'c':
      return <BadgeIcon size={size} bg="#5C6BC0" label="C" fontSize={11.5} />;
    case 'go':
      return <BadgeIcon size={size} bg="#00ADD8" label="GO" fontSize={9} />;
    case 'rust':
      return <BadgeIcon size={size} bg="#DE542C" label="RS" fontSize={9.5} />;
    case 'php':
      return <BadgeIcon size={size} bg="#777BB4" label="PHP" fontSize={7.2} />;
    case 'nodejs':
      return <BadgeIcon size={size} bg="#3C873A" label="JS" fontSize={9.5} />;
    case 'typescript':
      return <BadgeIcon size={size} bg="#3178C6" label="TS" fontSize={9.5} />;
  }
}
