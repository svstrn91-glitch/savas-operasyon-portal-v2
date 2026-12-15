import 'server-only';
import { createHash, scryptSync, timingSafeEqual } from 'node:crypto';
import { User } from './types';

const USER_DIRECTORY: User[] = [
  {
    id: 'usr-savas',
    username: 'savas',
    full_name: 'Savaş (Yönetici)',
    role: 'admin',
    avatar_color: '#2563EB',
  },
  {
    id: 'usr-bucak',
    username: 'bucak',
    full_name: 'Bucak',
    role: 'operator',
    avatar_color: '#059669',
  },
  {
    id: 'usr-mustafa',
    username: 'mustafa',
    full_name: 'Mustafa',
    role: 'operator',
    avatar_color: '#D97706',
  },
  {
    id: 'usr-berkay',
    username: 'berkay',
    full_name: 'Berkay',
    role: 'operator',
    avatar_color: '#DC2626',
  },
  {
    id: 'usr-hasan',
    username: 'hasan',
    full_name: 'Hasan',
    role: 'operator',
    avatar_color: '#7C3AED',
  },
  {
    id: 'usr-gamze',
    username: 'gamze',
    full_name: 'Gamze',
    role: 'operator',
    avatar_color: '#DB2777',
  },
  {
    id: 'usr-ozgur',
    username: 'ozgur',
    full_name: 'Özgür',
    role: 'operator',
    avatar_color: '#4B5563',
  },
  {
    id: 'usr-ayten',
    username: 'ayten',
    full_name: 'Ayten',
    role: 'operator',
    avatar_color: '#0891B2',
  },
  {
    id: 'usr-senol',
    username: 'senol',
    full_name: 'Şenol',
    role: 'operator',
    avatar_color: '#4F46E5',
  },
  {
    id: 'usr-omer',
    username: 'omer',
    full_name: 'Ömer',
    role: 'operator',
    avatar_color: '#16A34A',
  },
];

function parseAuthUsersJson(): Record<string, string> {
  const raw = process.env.AUTH_USERS_JSON?.trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, string> = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof val === 'string' && val.trim()) {
        result[key.trim().toLowerCase()] = val.trim();
      }
    }
    return result;
  } catch {
    return {};
  }
}

function getExpectedSecretForUser(username: string): string | null {
  const lower = username.toLowerCase();
  const envKey = `AUTH_PASSWORD_${lower.toUpperCase()}`;
  const perUser = process.env[envKey]?.trim();
  if (perUser) return perUser;

  const jsonUsers = parseAuthUsersJson();
  if (jsonUsers[lower]) return jsonUsers[lower];

  const sharedFallback = process.env.AUTH_DEFAULT_PASSWORD?.trim();
  if (sharedFallback) return sharedFallback;

  return null;
}

function verifyPasswordSecret(candidate: string, expected: string): boolean {
  // Supports scrypt hashed format: scrypt:<saltHex>:<derivedKeyHex>
  if (expected.startsWith('scrypt:')) {
    const parts = expected.split(':');
    if (parts.length !== 3) return false;
    const [, saltHex, hashHex] = parts;
    try {
      const salt = Buffer.from(saltHex, 'hex');
      const expectedKey = Buffer.from(hashHex, 'hex');
      if (salt.length === 0 || expectedKey.length === 0) return false;
      const derivedKey = scryptSync(candidate, salt, expectedKey.length);
      return (
        derivedKey.length === expectedKey.length &&
        timingSafeEqual(derivedKey, expectedKey)
      );
    } catch {
      return false;
    }
  }

  // Constant-time comparison via SHA-256 digest for env-configured plaintext secrets
  const candidateHash = createHash('sha256').update(candidate, 'utf8').digest();
  const expectedHash = createHash('sha256').update(expected, 'utf8').digest();
  return timingSafeEqual(candidateHash, expectedHash);
}

export function isAuthConfigured(): boolean {
  if (process.env.AUTH_DEFAULT_PASSWORD?.trim()) return true;
  if (Object.keys(parseAuthUsersJson()).length > 0) return true;
  return USER_DIRECTORY.some((u) =>
    Boolean(process.env[`AUTH_PASSWORD_${u.username.toUpperCase()}`]?.trim())
  );
}

export function authenticate(username: string, password: string): User | null {
  const cleanUsername = username.trim().toLowerCase();
  const cleanPassword = password.trim();
  if (!cleanUsername || !cleanPassword) return null;

  const user = USER_DIRECTORY.find((u) => u.username.toLowerCase() === cleanUsername);
  if (!user) return null;

  const expectedSecret = getExpectedSecretForUser(user.username);
  if (!expectedSecret) return null;

  if (!verifyPasswordSecret(cleanPassword, expectedSecret)) {
    return null;
  }

  return { ...user };
}

export function getAllUsers(): User[] {
  return USER_DIRECTORY.map((user) => ({ ...user }));
}
