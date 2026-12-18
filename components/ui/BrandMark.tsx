import React from 'react';

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <svg
        width="18"
        height="18"
        viewBox="0 0 18 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="16"
          height="16"
          rx="4"
          stroke="var(--accent)"
          strokeWidth="1.5"
        />
        <path
          d="M6.75 6.25L4 9L6.75 11.75M11.25 6.25L14 9L11.25 11.75"
          stroke="var(--text-primary)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <span
          className="text-[14px] font-semibold tracking-[-0.01em]"
          style={{ color: 'var(--text-primary)' }}
        >
          CodeMan
        </span>
      )}
    </span>
  );
}
