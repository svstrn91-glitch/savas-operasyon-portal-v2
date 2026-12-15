import { Commissions, ShipmentStatus, User } from './types';

export function normalizePersonnel(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .trim()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .toUpperCase();
}

export function getCanonicalPersonnelName(
  user: Pick<User, 'username' | 'full_name'> | null | undefined,
  personnelList?: string[]
): string {
  if (!user) return 'SAVAŞ';
  const normalizedTarget = normalizePersonnel(user.username);
  if (personnelList && personnelList.length > 0) {
    const matched = personnelList.find((p) => normalizePersonnel(p) === normalizedTarget);
    if (matched) return matched;
  }
  const cleanedFullName = (user.full_name || user.username)
    .replace(/\s*\(.*?\)\s*/g, '')
    .trim();
  return cleanedFullName.toLocaleUpperCase('tr-TR');
}

export function getIstanbulDateString(date: Date = new Date()): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
}

export function getIstanbulWeekStartDateString(now: Date = new Date()): string {
  const todayIso = getIstanbulDateString(now);
  const [year, month, day] = todayIso.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, (month || 1) - 1, day || 1));
  const dayOfWeek = utcDate.getUTCDay() || 7; // Monday = 1 .. Sunday = 7
  utcDate.setUTCDate(utcDate.getUTCDate() - (dayOfWeek - 1));
  return utcDate.toISOString().slice(0, 10);
}

export function formatCurrency(amount: number | string | undefined | null): string {
  const num = typeof amount === 'number' ? amount : parseFloat(String(amount || 0));
  if (isNaN(num)) return '₺0,00';
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatNumber(num: number | undefined | null): string {
  if (num === undefined || num === null) return '0';
  return new Intl.NumberFormat('tr-TR').format(num);
}

export function formatDate(dateStr: string | undefined | null): string {
  if (!dateStr) return '-';
  try {
    const [year, month, day] = dateStr.split('-');
    if (year && month && day) {
      return `${day}.${month}.${year}`;
    }
    const d = new Date(dateStr);
    return isNaN(d.getTime())
      ? dateStr
      : d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

export function calculateProfit(
  alis: number,
  satis: number,
  commissions?: Partial<Commissions>
): { kar: number; oran: number; totalCommissions: number } {
  const a = Number(alis) || 0;
  const s = Number(satis) || 0;

  let commSum = 0;
  if (commissions) {
    commSum = Object.values(commissions).reduce((acc: number, val) => acc + (Number(val) || 0), 0);
  }

  const grossProfit = s - a;
  const netProfit = grossProfit - commSum;
  const oran = a > 0 ? (netProfit / a) : 0;

  return {
    kar: Math.round(netProfit * 100) / 100,
    oran: Math.round(oran * 10000) / 10000,
    totalCommissions: Math.round(commSum * 100) / 100,
  };
}

export function getStatusBadge(status: ShipmentStatus | string): {
  bg: string;
  text: string;
  border: string;
  dot: string;
  label: string;
} {
  switch (status) {
    case 'FATURA KESİLEBİLİR':
      return {
        bg: 'bg-emerald-500/10',
        text: 'text-emerald-700 dark:text-emerald-400',
        border: 'border-emerald-500/25',
        dot: 'bg-emerald-500',
        label: 'Fatura Kesilebilir',
      };
    case 'TESLİM EDİLDİ':
      return {
        bg: 'bg-indigo-500/10',
        text: 'text-indigo-700 dark:text-indigo-400',
        border: 'border-indigo-500/25',
        dot: 'bg-indigo-500',
        label: 'Teslim Edildi',
      };
    case 'YOLDA':
      return {
        bg: 'bg-sky-500/10',
        text: 'text-sky-700 dark:text-sky-400',
        border: 'border-sky-500/25',
        dot: 'bg-sky-500 animate-pulse',
        label: 'Yolda',
      };
    case 'YÜKLEME YERİNDE':
      return {
        bg: 'bg-amber-500/10',
        text: 'text-amber-700 dark:text-amber-400',
        border: 'border-amber-500/25',
        dot: 'bg-amber-500',
        label: 'Yükleme Yerinde',
      };
    case 'BEKLESİN FATURASI':
      return {
        bg: 'bg-rose-500/10',
        text: 'text-rose-700 dark:text-rose-400',
        border: 'border-rose-500/25',
        dot: 'bg-rose-500',
        label: 'Beklesin Faturası',
      };
    default:
      return {
        bg: 'bg-slate-500/10',
        text: 'text-slate-700 dark:text-slate-300',
        border: 'border-slate-500/20',
        dot: 'bg-slate-400',
        label: status || 'Belirtilmedi',
      };
  }
}
