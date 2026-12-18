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

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || 'codeman-local-dev-secret-change-in-production';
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

export function createSessionToken(user: Pick<User, 'id' | 'email' | 'name' | 'avatarUrl'>, nowMs = Date.now()): string {
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    exp: Math.floor(nowMs / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const encoded = toBase64Url(JSON.stringify(payload));
  const sig = sign(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null, nowMs = Date.now()): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = sign(encoded);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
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
      avatarUrl: user.avatarUrl,
    };
  }
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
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
      },
      body: JSON.stringify({
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        code,
        redirect_uri: redirectUri,
      }),
    });
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      throw new Error('GitHub token exchange failed');
    }

    const userRes = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/json',
      },
    });
    const userJson = (await userRes.json()) as {
      email?: string | null;
      name?: string | null;
      login?: string;
      avatar_url?: string | null;
    };

    let email = userJson.email ?? null;
    if (!email) {
      const emailsRes = await fetch('https://api.github.com/user/emails', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          Accept: 'application/json',
        },
      });
      const emails = (await emailsRes.json()) as Array<{
        email: string;
        primary: boolean;
        verified: boolean;
      }>;
      const primary = emails.find((e) => e.primary && e.verified) ?? emails.find((e) => e.verified) ?? emails[0];
      email = primary?.email ?? null;
    }

    if (!email) {
      throw new Error('No email available from GitHub account');
    }

    return {
      email: email.toLowerCase(),
      name: userJson.name || userJson.login || null,
      avatarUrl: userJson.avatar_url ?? null,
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
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      throw new Error('Google token exchange failed');
    }

    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const userJson = (await userRes.json()) as {
      email?: string;
      name?: string;
      picture?: string;
    };
    if (!userJson.email) {
      throw new Error('No email available from Google account');
    }

    return {
      email: userJson.email.toLowerCase(),
      name: userJson.name ?? null,
      avatarUrl: userJson.picture ?? null,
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
  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new Error('Discord token exchange failed');
  }

  const userRes = await fetch('https://discord.com/api/users/@me', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const userJson = (await userRes.json()) as {
    id?: string;
    email?: string;
    global_name?: string | null;
    username?: string;
    avatar?: string | null;
  };
  if (!userJson.email) {
    throw new Error('No email available from Discord account');
  }

  const avatarUrl =
    userJson.id && userJson.avatar
      ? `https://cdn.discordapp.com/avatars/${userJson.id}/${userJson.avatar}.png`
      : null;

  return {
    email: userJson.email.toLowerCase(),
    name: userJson.global_name || userJson.username || null,
    avatarUrl,
  };
}
