import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { User } from '@/lib/types';

export const SESSION_COOKIE_NAME = 'salke_user_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

interface SessionPayload {
  user: User;
  expiresAt: number;
}

function getSessionSecret(): string | null {
  const secret =
    process.env.SESSION_SECRET ||
    (process.env.NODE_ENV !== 'production'
      ? 'local-development-session-secret-do-not-use-in-production'
      : '');
  return secret.length >= 32 ? secret : null;
}

function isUser(value: unknown): value is User {
  if (!value || typeof value !== 'object') return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.id === 'string' &&
    typeof user.username === 'string' &&
    typeof user.full_name === 'string' &&
    typeof user.avatar_color === 'string' &&
    (user.role === 'admin' || user.role === 'operator')
  );
}

export function createSessionToken(user: User): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;

  const payload = Buffer.from(
    JSON.stringify({
      user,
      expiresAt: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
    } satisfies SessionPayload)
  ).toString('base64url');
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string): User | null {
  const secret = getSessionSecret();
  if (!secret) return null;

  const [payload, signature, ...extraParts] = token.split('.');
  if (!payload || !signature || extraParts.length > 0) return null;

  const expectedSignature = createHmac('sha256', secret).update(payload).digest();
  let actualSignature: Buffer;
  try {
    actualSignature = Buffer.from(signature, 'base64url');
  } catch {
    return null;
  }
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as unknown;
    if (!decoded || typeof decoded !== 'object') return null;
    const session = decoded as Partial<SessionPayload>;
    if (
      !isUser(session.user) ||
      typeof session.expiresAt !== 'number' ||
      session.expiresAt <= Date.now()
    ) {
      return null;
    }
    return session.user;
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<User | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    return token ? verifySessionToken(token) : null;
  } catch {
    return null;
  }
}
