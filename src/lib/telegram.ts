import 'server-only';
import { Shipment } from './types';
import { formatCurrency, formatDate, normalizePersonnel } from './utils';

const MONTH_NAMES_UPPER = [
  'OCAK',
  'ŞUBAT',
  'MART',
  'NİSAN',
  'MAYIS',
  'HAZİRAN',
  'TEMMUZ',
  'AĞUSTOS',
  'EYLÜL',
  'EKİM',
  'KASIM',
  'ARALIK',
];

const TURKISH_DIACRITIC_REGEX = /[ÇĞİÖŞÜçğıöşü]/;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function aggregatePersonnel(
  list: Shipment[]
): Array<{ name: string; count: number; kar: number; satis: number }> {
  const map = new Map<string, { name: string; count: number; kar: number; satis: number }>();

  for (const s of list) {
    const rawName = (s.personel || 'DİĞER').trim().toLocaleUpperCase('tr-TR') || 'DİĞER';
    const key = normalizePersonnel(rawName) || 'DIGER';
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        name: rawName,
        count: 1,
        kar: Number(s.kar) || 0,
        satis: Number(s.satis) || 0,
      });
    } else {
      existing.count += 1;
      existing.kar += Number(s.kar) || 0;
      existing.satis += Number(s.satis) || 0;
      // Prefer a display label that preserves Turkish diacritics (e.g. ŞENOL over SENOL)
      if (!TURKISH_DIACRITIC_REGEX.test(existing.name) && TURKISH_DIACRITIC_REGEX.test(rawName)) {
        existing.name = rawName;
      }
    }
  }

  return Array.from(map.values())
    .sort((a, b) => {
      if (b.kar !== a.kar) return b.kar - a.kar;
      return b.count - a.count;
    })
    .slice(0, 5);
}

function formatPersonnelList(
  list: Array<{ name: string; count: number; kar: number; satis: number }>
): string {
  if (list.length === 0) return '  • Kayıt yok\n';
  return list
    .map(
      (stats) =>
        `  • <b>${escapeHtml(stats.name)}</b>: ${stats.count} sevkiyat | Kâr: <b>${formatCurrency(stats.kar)}</b>`
    )
    .join('\n')
    .concat('\n');
}

export async function sendTelegramMessage(text: string): Promise<{ success: boolean; error?: string }> {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const targetChatId = (process.env.TELEGRAM_CHAT_ID || '').trim();

  if (!token || !targetChatId) {
    const missing = [
      !token ? 'TELEGRAM_BOT_TOKEN' : null,
      !targetChatId ? 'TELEGRAM_CHAT_ID' : null,
    ]
      .filter(Boolean)
      .join(' ve ');
    return { success: false, error: `${missing} ortam değişkeni eksik.` };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: targetChatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: false,
      }),
    });

    const data = (await res.json()) as { ok?: boolean; description?: string };
    if (!data.ok) {
      return { success: false, error: data.description || 'Telegram API hatası' };
    }

    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export function generateDailyExecutiveSummary(shipments: Shipment[], targetDateStr?: string): string {
  const now = new Date();
  const todayStr = targetDateStr || now.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });

  let dayShipments = shipments.filter((s) => s.tarih === todayStr);
  let displayDateStr = todayStr;

  if (dayShipments.length === 0 && shipments.length > 0) {
    const upToToday = shipments.filter((s) => s.tarih && s.tarih <= todayStr);
    const pool = upToToday.length > 0 ? upToToday : shipments;
    const sorted = [...pool].sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''));
    if (sorted[0]?.tarih) {
      displayDateStr = sorted[0].tarih;
      dayShipments = shipments.filter((s) => s.tarih === displayDateStr);
    }
  }

  // 1. Günlük hesaplamalar
  const count = dayShipments.length;
  let totalAlis = 0;
  let totalSatis = 0;
  let totalKar = 0;
  const riskyShipments: Shipment[] = [];

  for (const s of dayShipments) {
    totalAlis += Number(s.alis) || 0;
    totalSatis += Number(s.satis) || 0;
    totalKar += Number(s.kar) || 0;

    if ((s.kar || 0) < 0 || ((s.satis || 0) > 0 && (s.oran || 0) < 0.03)) {
      riskyShipments.push(s);
    }
  }

  const margin = totalAlis > 0 ? totalKar / totalAlis : 0;
  const dailyPersonnel = aggregatePersonnel(dayShipments);
  const dailyPersonnelSummary = formatPersonnelList(dailyPersonnel);

  // 2. Aylık hesaplamalar
  const yearMonthPrefix = displayDateStr.slice(0, 7);
  const monthNum = Number(displayDateStr.slice(5, 7));
  const yearStr = displayDateStr.slice(0, 4) || '2026';
  const monthShipments = shipments.filter((s) => {
    const ayVal = Number(s.ay);
    if (monthNum >= 1 && monthNum <= 12 && Number.isFinite(ayVal) && ayVal > 0) {
      return ayVal === monthNum;
    }
    return Boolean(yearMonthPrefix && (s.tarih || '').startsWith(yearMonthPrefix));
  });

  const monthCount = monthShipments.length;
  let monthAlis = 0;
  let monthSatis = 0;
  let monthKar = 0;

  for (const s of monthShipments) {
    monthAlis += Number(s.alis) || 0;
    monthSatis += Number(s.satis) || 0;
    monthKar += Number(s.kar) || 0;
  }

  const monthMargin = monthAlis > 0 ? monthKar / monthAlis : 0;
  const monthlyPersonnel = aggregatePersonnel(monthShipments);
  const monthlyPersonnelSummary = formatPersonnelList(monthlyPersonnel);
  const monthTitle =
    monthNum >= 1 && monthNum <= 12 ? `${MONTH_NAMES_UPPER[monthNum - 1]} ${yearStr}` : yearStr;

  // 3. Riskli iş alarmı (günlük)
  let riskySummary = '';
  if (riskyShipments.length > 0) {
    const totalRiskLoss = riskyShipments.reduce((acc, s) => acc + (Number(s.kar) || 0), 0);
    riskySummary =
      `\n🚨 <b>RİSKLİ / ZARARLI İŞ ALARMI:</b>\n` +
      `  • <b>${riskyShipments.length} adet</b> düşük marjlı/zararlı sevkiyat!\n` +
      `  • Net Kâr/Zarar: <b>${formatCurrency(totalRiskLoss)}</b>\n`;
  } else {
    riskySummary = `\n✅ <i>Bugün zararlı veya riskli sevkiyat bulunmuyor.</i>\n`;
  }

  return `📊 <b>SALKE LOJİSTİK — YÖNETİCİ ÖZETİ</b>
🗓️ <b>Tarih:</b> ${escapeHtml(formatDate(displayDateStr))}

━━━━━━━━━━━━━━━━━━━━━
📌 <b>GÜNLÜK ÖZET</b>
🚚 <b>Operasyon Hacmi:</b> <b>${count}</b> Sevkiyat
💰 <b>Toplam Ciro:</b> ${formatCurrency(totalSatis)}
📉 <b>Taşıma Maliyeti:</b> ${formatCurrency(totalAlis)}
📈 <b>Net Kâr:</b> <b>${formatCurrency(totalKar)}</b> (%${(margin * 100).toFixed(1)} marj)

👥 <b>Günlük Personel Performansı (İlk 5):</b>
${dailyPersonnelSummary}
━━━━━━━━━━━━━━━━━━━━━
📅 <b>AYLIK ÖZET (${escapeHtml(monthTitle)})</b>
🚚 <b>Toplam Sevkiyat:</b> <b>${monthCount}</b> Sevkiyat
💰 <b>Aylık Ciro:</b> ${formatCurrency(monthSatis)}
📉 <b>Aylık Maliyet:</b> ${formatCurrency(monthAlis)}
📈 <b>Aylık Net Kâr:</b> <b>${formatCurrency(monthKar)}</b> (%${(monthMargin * 100).toFixed(1)} marj)

🏆 <b>Aylık Personel Performansı (İlk 5):</b>
${monthlyPersonnelSummary}━━━━━━━━━━━━━━━━━━━━━
${riskySummary}
🔗 <a href="https://savas-operasyon-portal-v2.vercel.app">Salke Portala Git →</a>`;
}
