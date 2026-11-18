import { User } from './types';

export const USERS: (User & { password: string })[] = [
  {
    id: 'usr-savas',
    username: 'savas',
    password: 'salke2026*',
    full_name: 'Savaş (Yönetici)',
    role: 'admin',
    avatar_color: '#2563EB',
  },
  {
    id: 'usr-bucak',
    username: 'bucak',
    password: 'salke2026*',
    full_name: 'Bucak',
    role: 'operator',
    avatar_color: '#059669',
  },
  {
    id: 'usr-mustafa',
    username: 'mustafa',
    password: 'salke2026*',
    full_name: 'Mustafa',
    role: 'operator',
    avatar_color: '#D97706',
  },
  {
    id: 'usr-berkay',
    username: 'berkay',
    password: 'salke2026*',
    full_name: 'Berkay',
    role: 'operator',
    avatar_color: '#DC2626',
  },
  {
    id: 'usr-hasan',
    username: 'hasan',
    password: 'salke2026*',
    full_name: 'Hasan',
    role: 'operator',
    avatar_color: '#7C3AED',
  },
  {
    id: 'usr-gamze',
    username: 'gamze',
    password: 'salke2026*',
    full_name: 'Gamze',
    role: 'operator',
    avatar_color: '#DB2777',
  },
  {
    id: 'usr-ozgur',
    username: 'ozgur',
    password: 'salke2026*',
    full_name: 'Özgür',
    role: 'operator',
    avatar_color: '#4B5563',
  },
  {
    id: 'usr-ayten',
    username: 'ayten',
    password: 'salke2026*',
    full_name: 'Ayten',
    role: 'operator',
    avatar_color: '#0891B2',
  },
  {
    id: 'usr-senol',
    username: 'senol',
    password: 'salke2026*',
    full_name: 'Şenol',
    role: 'operator',
    avatar_color: '#4F46E5',
  },
  {
    id: 'usr-omer',
    username: 'omer',
    password: 'salke2026*',
    full_name: 'Ömer',
    role: 'operator',
    avatar_color: '#16A34A',
  },
];

export function authenticate(username: string, password: string): User | null {
  const cleanUsername = username.trim().toLowerCase();
  const cleanPassword = password.trim();

  const user = USERS.find(
    (u) => u.username.toLowerCase() === cleanUsername && u.password === cleanPassword
  );

  if (!user) return null;

  // Return user without password
  const { password: _, ...safeUser } = user;
  return safeUser;
}

export function getAllUsers(): User[] {
  return USERS.map(({ password: _, ...user }) => user);
}
