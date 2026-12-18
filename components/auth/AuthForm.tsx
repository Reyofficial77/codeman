'use client';

import React, { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { PublicUser } from '@/lib/types';
import { validateEmail, validatePassword } from '@/lib/validation';
import { DiscordIcon, GitHubIcon, GoogleIcon } from '../ui/ProviderIcons';

interface AuthFormProps {
  initialMode?: 'login' | 'register';
  initialError?: string | null;
  onSuccess?: (user: PublicUser) => void;
}

export function AuthForm({
  initialMode = 'login',
  initialError = null,
  onSuccess,
}: AuthFormProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(initialError);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const emailErrorId = useId();
  const passwordErrorId = useId();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    setEmailError(null);
    setPasswordError(null);

    let invalid = false;
    if (!validateEmail(email)) {
      setEmailError('Enter a valid email address.');
      invalid = true;
    }
    if (!validatePassword(password)) {
      setPasswordError('Password must be at least 8 characters.');
      invalid = true;
    }
    if (invalid) return;

    setSubmitting(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : { email, password, name: name.trim() || undefined };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        user?: PublicUser;
        error?: string;
        field?: 'email' | 'password';
      };

      if (!res.ok || !data.user) {
        if (data.field === 'email') {
          setEmailError(data.error ?? 'Enter a valid email address.');
        } else if (data.field === 'password') {
          setPasswordError(data.error ?? 'Password must be at least 8 characters.');
        } else {
          setFormError(data.error ?? 'Unable to complete sign-in. Try again.');
        }
        return;
      }

      if (onSuccess) {
        onSuccess(data.user);
      } else {
        window.location.href = '/dashboard';
      }
    } catch {
      setFormError('Unable to reach the server. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <a
          href="/api/auth/oauth/github"
          className="ui-transition flex h-11 md:h-10 w-full items-center justify-center gap-2.5 rounded-[6px] px-3 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <GitHubIcon />
          <span>Continue with GitHub</span>
        </a>
        <a
          href="/api/auth/oauth/google"
          className="ui-transition flex h-11 md:h-10 w-full items-center justify-center gap-2.5 rounded-[6px] px-3 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <GoogleIcon />
          <span>Continue with Google</span>
        </a>
        <a
          href="/api/auth/oauth/discord"
          className="ui-transition flex h-11 md:h-10 w-full items-center justify-center gap-2.5 rounded-[6px] px-3 text-[13px] font-medium hover:bg-[var(--bg-surface-3)]"
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <DiscordIcon />
          <span>Continue with Discord</span>
        </a>
      </div>

      <div className="flex items-center gap-3">
        <div className="h-px flex-1" style={{ backgroundColor: 'var(--border-subtle)' }} />
        <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
          or continue with email
        </span>
        <div className="h-px flex-1" style={{ backgroundColor: 'var(--border-subtle)' }} />
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-[6px] px-3 py-2 text-[13px] leading-[1.4]"
          style={{
            backgroundColor: 'var(--status-error-bg)',
            border: '1px solid var(--status-error)',
            color: 'var(--status-error)',
          }}
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        {mode === 'register' && (
          <div>
            <label
              htmlFor="auth-name"
              className="mb-1 block text-[12px] font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              Name (optional)
            </label>
            <input
              id="auth-name"
              type="text"
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              autoComplete="name"
              className="ui-transition h-11 md:h-10 w-full rounded-[6px] px-3 text-[14px]"
              style={{
                backgroundColor: 'var(--bg-surface-1)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            />
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="mb-1 block text-[12px] font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError(null);
            }}
            autoComplete="email"
            aria-invalid={emailError ? 'true' : 'false'}
            aria-describedby={emailError ? emailErrorId : undefined}
            className="ui-transition h-11 md:h-10 w-full rounded-[6px] px-3 text-[14px]"
            style={{
              backgroundColor: 'var(--bg-surface-1)',
              color: 'var(--text-primary)',
              border: `1px solid ${emailError ? 'var(--status-error)' : 'var(--border-subtle)'}`,
            }}
          />
          {emailError && (
            <p id={emailErrorId} className="mt-1 text-[12px]" style={{ color: 'var(--status-error)' }}>
              {emailError}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="mb-1 block text-[12px] font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Password
          </label>
          <div className="relative">
            <input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (passwordError) setPasswordError(null);
              }}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              aria-invalid={passwordError ? 'true' : 'false'}
              aria-describedby={passwordError ? passwordErrorId : undefined}
              className="ui-transition h-11 md:h-10 w-full rounded-[6px] pl-3 pr-10 text-[14px]"
              style={{
                backgroundColor: 'var(--bg-surface-1)',
                color: 'var(--text-primary)',
                border: `1px solid ${passwordError ? 'var(--status-error)' : 'var(--border-subtle)'}`,
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-[4px] hover:bg-[var(--bg-surface-3)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {showPassword ? <EyeOff width={16} height={16} /> : <Eye width={16} height={16} />}
            </button>
          </div>
          {passwordError ? (
            <p
              id={passwordErrorId}
              className="mt-1 text-[12px]"
              style={{ color: 'var(--status-error)' }}
            >
              {passwordError}
            </p>
          ) : (
            mode === 'register' && (
              <p className="mt-1 text-[12px]" style={{ color: 'var(--text-muted)' }}>
                At least 8 characters
              </p>
            )
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="ui-transition h-11 md:h-10 w-full rounded-[6px] px-4 text-[13px] font-medium disabled:opacity-45 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-on-solid)',
          }}
        >
          {submitting
            ? mode === 'login'
              ? 'Signing in...'
              : 'Creating account...'
            : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
        </button>
      </form>

      <div className="pt-1 text-center text-[13px]" style={{ color: 'var(--text-secondary)' }}>
        {mode === 'login' ? (
          <>
            Need an account?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setFormError(null);
                setEmailError(null);
                setPasswordError(null);
              }}
              className="font-medium underline-offset-2 hover:underline"
              style={{ color: 'var(--accent-text)' }}
            >
              Create account
            </button>
          </>
        ) : (
          <>
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setFormError(null);
                setEmailError(null);
                setPasswordError(null);
              }}
              className="font-medium underline-offset-2 hover:underline"
              style={{ color: 'var(--accent-text)' }}
            >
              Sign in
            </button>
          </>
        )}
      </div>
    </div>
  );
}
