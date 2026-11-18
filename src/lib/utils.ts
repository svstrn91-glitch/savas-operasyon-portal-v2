import { Commissions, ShipmentStatus } from './types';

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
        bg: 'bg-emerald-50 dark:bg-emerald-950/40',
        text: 'text-emerald-700 dark:text-emerald-300',
        border: 'border-emerald-200 dark:border-emerald-800',
        dot: 'bg-emerald-500',
        label: 'Fatura Kesilebilir',
      };
    case 'TESLİM EDİLDİ':
      return {
        bg: 'bg-blue-50 dark:bg-blue-950/40',
        text: 'text-blue-700 dark:text-blue-300',
        border: 'border-blue-200 dark:border-blue-800',
        dot: 'bg-blue-500',
        label: 'Teslim Edildi',
      };
    case 'YOLDA':
      return {
        bg: 'bg-amber-50 dark:bg-amber-950/40',
        text: 'text-amber-700 dark:text-amber-300',
        border: 'border-amber-200 dark:border-amber-800',
        dot: 'bg-amber-500 animate-pulse',
        label: 'Yolda',
      };
    case 'YÜKLEME YERİNDE':
      return {
        bg: 'bg-purple-50 dark:bg-purple-950/40',
        text: 'text-purple-700 dark:text-purple-300',
        border: 'border-purple-200 dark:border-purple-800',
        dot: 'bg-purple-500',
        label: 'Yükleme Yerinde',
      };
    case 'BEKLESİN FATURASI':
      return {
        bg: 'bg-rose-50 dark:bg-rose-950/40',
        text: 'text-rose-700 dark:text-rose-300',
        border: 'border-rose-200 dark:border-rose-800',
        dot: 'bg-rose-500',
        label: 'Beklesin Faturası',
      };
    default:
      return {
        bg: 'bg-slate-50 dark:bg-slate-800/40',
        text: 'text-slate-700 dark:text-slate-300',
        border: 'border-slate-200 dark:border-slate-700',
        dot: 'bg-slate-400',
        label: status || 'Belirtilmedi',
      };
  }
}
