import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session-server';
import { AuthForm } from '@/components/auth/AuthForm';
import { BrandMark } from '@/components/ui/BrandMark';

export const dynamic = 'force-dynamic';

function mapAuthError(code: string | undefined, provider: string | undefined): string | null {
  if (!code) return null;
  const label = provider ? provider.charAt(0).toUpperCase() + provider.slice(1) : 'provider';
  switch (code) {
    case 'oauth_unconfigured':
      return `Sign-in with ${label} is not configured on this server yet. Use email or another provider.`;
    case 'oauth_state':
      return `Your ${label} sign-in session expired or crossed domains. Try signing in again.`;
    case 'oauth_email_unverified':
      return `Your ${label} account must have a verified email address to sign in.`;
    case 'oauth_token_failed':
      return `Could not verify ${label} credentials. Check provider settings and try again.`;
    case 'oauth_db_unconfigured':
      return 'Server database is not configured (DATABASE_URL missing).';
    case 'oauth_db_error':
      return 'Database error while saving your account. Please try again.';
    case 'oauth_secret_missing':
      return 'Server session secret is not configured (AUTH_SECRET missing or too short).';
    case 'oauth_failed':
      return `Sign-in with ${label} did not complete. Try again or use email.`;
    default:
      return 'Authentication failed. Please try again.';
  }
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getServerSession();
  if (session) {
    redirect('/dashboard');
  }

  const params = await searchParams;
  const errorCode = Array.isArray(params.error) ? params.error[0] : params.error;
  const provider = Array.isArray(params.provider) ? params.provider[0] : params.provider;
  const initialError = mapAuthError(errorCode, provider);

  return (
    <div
      className="min-h-dvh flex items-center justify-center px-4 py-10"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <main
        className="w-full max-w-[400px] rounded-[10px] p-6"
        style={{
          backgroundColor: 'var(--bg-surface-1)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <Link href="/" className="rounded-[4px] py-1">
            <BrandMark />
          </Link>
          <Link
            href="/editor"
            className="text-[12px] font-medium hover:underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            Back to Editor
          </Link>
        </div>

        <h1 className="mb-5 text-[22px] font-semibold leading-[1.25] tracking-[-0.015em]">
          Sign in to CodeMan
        </h1>

        <AuthForm initialError={initialError} />
      </main>
    </div>
  );
}
