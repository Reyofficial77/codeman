import Link from 'next/link';
import { BrandMark } from '@/components/ui/BrandMark';

export default function NotFound() {
  return (
    <div
      className="min-h-dvh flex items-center justify-center px-6 py-12"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <main
        className="w-full max-w-[480px] rounded-[10px] p-6"
        style={{
          backgroundColor: 'var(--bg-surface-1)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <div className="mb-4 flex items-center gap-2">
          <BrandMark />
        </div>
        <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] mb-2">
          Pen not found
        </h1>
        <p className="text-[14px] leading-[1.5] mb-6" style={{ color: 'var(--text-secondary)' }}>
          This pen does not exist, was removed by its author, or is set to private.
        </p>
        <Link
          href="/editor"
          className="ui-transition inline-flex h-10 items-center justify-center rounded-[6px] px-4 text-[13px] font-medium"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-on-solid)',
          }}
        >
          Open New Editor
        </Link>
      </main>
    </div>
  );
}
