import crypto from 'node:crypto';
import type { PublicUser, User } from './types';

export const SESSION_COOKIE_NAME = 'codeman_session';
export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export type OAuthProvider = 'github' | 'google' | 'discord';

export interface SessionPayload {
  sub: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  exp: number;
}

const DEV_FALLBACK_SECRET = 'codeman-local-dev-secret-change-in-production';
const DUMMY_SALT = '00000000000000000000000000000000';

export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim() ?? '';
  if (process.env.NODE_ENV === 'production') {
    if (secret.length < 32) {
      throw new Error('AUTH_SECRET must be configured with at least 32 characters in production.');
    }
    return secret;
  }
  return secret.length >= 16 ? secret : DEV_FALLBACK_SECRET;
}

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function sanitizeAvatarUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function verifyPasswordConstantTime(password: string, storedHash: string | null): boolean {
  if (!storedHash || !storedHash.includes(':')) {
    // Perform equivalent scrypt work to mitigate user enumeration via timing.
    crypto.scryptSync(password, DUMMY_SALT, 64);
    return false;
  }
  return verifyPassword(password, storedHash);
}

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  return Buffer.from(padded, 'base64');
}

function sign(data: string): string {
  return toBase64Url(crypto.createHmac('sha256', getAuthSecret()).update(data).digest());
}

export function createSessionToken(
  user: Pick<User, 'id' | 'email' | 'name' | 'avatarUrl'>,
  nowMs = Date.now()
): string {
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: sanitizeAvatarUrl(user.avatarUrl),
    exp: Math.floor(nowMs / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const encoded = toBase64Url(JSON.stringify(payload));
  const sig = sign(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined | null,
  nowMs = Date.now()
): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  let expectedSig: string;
  try {
    expectedSig = sign(encoded);
  } catch {
    return null;
  }

  if (!safeEqual(sig, expectedSig)) {
    return null;
  }

  try {
    const payload = JSON.parse(fromBase64Url(encoded).toString('utf8')) as SessionPayload;
    if (!payload || typeof payload.sub !== 'string' || typeof payload.exp !== 'number') {
      return null;
    }
    if (payload.exp <= Math.floor(nowMs / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function toPublicUser(user: User | SessionPayload): PublicUser {
  if ('sub' in user) {
    return {
      id: user.sub,
      email: user.email,
      name: user.name,
      avatarUrl: sanitizeAvatarUrl(user.avatarUrl),
    };
  }
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: sanitizeAvatarUrl(user.avatarUrl),
  };
}

export function buildSessionCookieHeader(token: string): {
  name: string;
  value: string;
  httpOnly: boolean;
  sameSite: 'lax';
  path: string;
  maxAge: number;
  secure: boolean;
} {
  return {
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === 'production',
  };
}

export function isOAuthProvider(value: string): value is OAuthProvider {
  return value === 'github' || value === 'google' || value === 'discord';
}

export interface OAuthCredentials {
  clientId: string;
  clientSecret: string;
}

export function getOAuthCredentials(provider: OAuthProvider): OAuthCredentials | null {
  const map: Record<OAuthProvider, [string | undefined, string | undefined]> = {
    github: [process.env.AUTH_GITHUB_ID, process.env.AUTH_GITHUB_SECRET],
    google: [process.env.AUTH_GOOGLE_ID, process.env.AUTH_GOOGLE_SECRET],
    discord: [process.env.AUTH_DISCORD_ID, process.env.AUTH_DISCORD_SECRET],
  };
  const [clientId, clientSecret] = map[provider];
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function getOAuthAuthorizeUrl(
  provider: OAuthProvider,
  clientId: string,
  redirectUri: string,
  state: string
): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    state,
  });

  if (provider === 'github') {
    params.set('scope', 'read:user user:email');
    return `https://github.com/login/oauth/authorize?${params.toString()}`;
  }
  if (provider === 'google') {
    params.set('scope', 'openid email profile');
    params.set('access_type', 'online');
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }
  params.set('scope', 'identify email');
  return `https://discord.com/api/oauth2/authorize?${params.toString()}`;
}

export interface OAuthUserProfile {
  email: string;
  name: string | null;
  avatarUrl: string | null;
}

export async function exchangeOAuthCodeForProfile(
  provider: OAuthProvider,
  code: string,
  redirectUri: string,
  creds: OAuthCredentials
): Promise<OAuthUserProfile> {
  if (provider === 'github') {
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'User-Agent': 'CodeMan-OAuth',
      },
      body: JSON.stringify({
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        code,
        redirect_uri: redirectUri,
      }),
    });
    if (!tokenRes.ok) {
      throw new Error('GitHub token exchange failed');
    }
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      throw new Error('GitHub token exchange failed');
    }

    const [userRes, emailsRes] = await Promise.all([
      fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          Accept: 'application/json',
          'User-Agent': 'CodeMan-OAuth',
        },
      }),
      fetch('https://api.github.com/user/emails', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          Accept: 'application/json',
          'User-Agent': 'CodeMan-OAuth',
        },
      }),
    ]);

    if (!userRes.ok || !emailsRes.ok) {
      throw new Error('Failed to fetch GitHub user profile');
    }

    const userJson = (await userRes.json()) as {
      name?: string | null;
      login?: string;
      avatar_url?: string | null;
    };
    const emails = (await emailsRes.json()) as Array<{
      email: string;
      primary: boolean;
      verified: boolean;
    }>;

    const verifiedPrimary =
      emails.find((e) => e.primary && e.verified) ?? emails.find((e) => e.verified);
    if (!verifiedPrimary?.email) {
      throw new Error('No verified email available from GitHub account');
    }

    return {
      email: verifiedPrimary.email.toLowerCase(),
      name: (userJson.name || userJson.login || '').trim().slice(0, 60) || null,
      avatarUrl: sanitizeAvatarUrl(userJson.avatar_url),
    };
  }

  if (provider === 'google') {
    const body = new URLSearchParams({
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
    });
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    if (!tokenRes.ok) {
      throw new Error('Google token exchange failed');
    }
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      throw new Error('Google token exchange failed');
    }

    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!userRes.ok) {
      throw new Error('Failed to fetch Google user profile');
    }
    const userJson = (await userRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };
    if (!userJson.email || userJson.email_verified !== true) {
      throw new Error('No verified email available from Google account');
    }

    return {
      email: userJson.email.toLowerCase(),
      name: userJson.name ? userJson.name.trim().slice(0, 60) || null : null,
      avatarUrl: sanitizeAvatarUrl(userJson.picture),
    };
  }

  const body = new URLSearchParams({
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
    code,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
  });
  const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  if (!tokenRes.ok) {
    throw new Error('Discord token exchange failed');
  }
  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new Error('Discord token exchange failed');
  }

  const userRes = await fetch('https://discord.com/api/users/@me', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  if (!userRes.ok) {
    throw new Error('Failed to fetch Discord user profile');
  }
  const userJson = (await userRes.json()) as {
    id?: string;
    email?: string;
    verified?: boolean;
    global_name?: string | null;
    username?: string;
    avatar?: string | null;
  };
  if (!userJson.email || userJson.verified !== true) {
    throw new Error('No verified email available from Discord account');
  }

  const rawAvatarUrl =
    userJson.id && userJson.avatar && /^[A-Za-z0-9_]+$/.test(userJson.avatar)
      ? `https://cdn.discordapp.com/avatars/${encodeURIComponent(userJson.id)}/${userJson.avatar}.png`
      : null;

  return {
    email: userJson.email.toLowerCase(),
    name: (userJson.global_name || userJson.username || '').trim().slice(0, 60) || null,
    avatarUrl: sanitizeAvatarUrl(rawAvatarUrl),
  };
}
