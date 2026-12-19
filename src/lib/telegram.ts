import 'server-only';
import { Shipment } from './types';
import { formatCurrency } from './utils';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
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
    const sorted = [...shipments].sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''));
    if (sorted[0]?.tarih) {
      displayDateStr = sorted[0].tarih;
      dayShipments = shipments.filter((s) => s.tarih === displayDateStr);
    }
  }

  const count = dayShipments.length;
  let totalAlis = 0;
  let totalSatis = 0;
  let totalKar = 0;
  let faturaKesilebilir = 0;
  let yolda = 0;
  let teslimEdildi = 0;

  const personnelMap: Record<string, { count: number; kar: number; satis: number }> = {};
  const riskyShipments: Shipment[] = [];

  for (const s of dayShipments) {
    totalAlis += s.alis || 0;
    totalSatis += s.satis || 0;
    totalKar += s.kar || 0;

    if (s.arac_durumu === 'FATURA KESİLEBİLİR') faturaKesilebilir++;
    else if (s.arac_durumu === 'YOLDA') yolda++;
    else if (s.arac_durumu === 'TESLİM EDİLDİ') teslimEdildi++;

    const p = (s.personel || 'DİĞER').toLocaleUpperCase('tr-TR');
    if (!personnelMap[p]) {
      personnelMap[p] = { count: 0, kar: 0, satis: 0 };
    }
    personnelMap[p].count++;
    personnelMap[p].kar += s.kar || 0;
    personnelMap[p].satis += s.satis || 0;

    if ((s.kar || 0) < 0 || ((s.satis || 0) > 0 && (s.oran || 0) < 0.03)) {
      riskyShipments.push(s);
    }
  }

  const margin = totalAlis > 0 ? totalKar / totalAlis : 0;

  const personnelList = Object.entries(personnelMap)
    .sort((a, b) => b[1].kar - a[1].kar)
    .slice(0, 5);

  let pSummary = '';
  for (const [name, stats] of personnelList) {
    pSummary += `  • <b>${escapeHtml(name)}</b>: ${stats.count} sevkiyat | Kâr: <b>${formatCurrency(stats.kar)}</b>\n`;
  }

  let riskySummary = '';
  if (riskyShipments.length > 0) {
    const totalRiskLoss = riskyShipments.reduce((acc, s) => acc + (s.kar || 0), 0);
    riskySummary =
      `\n🚨 <b>RİSKLİ / ZARARLI İŞ ALARMI:</b>\n` +
      `  • <b>${riskyShipments.length} adet</b> düşük marjlı/zararlı sevkiyat!\n` +
      `  • Net Kâr/Zarar: <b>${formatCurrency(totalRiskLoss)}</b>\n`;
  } else {
    riskySummary = `\n✅ <i>Bugün zararlı veya riskli sevkiyat bulunmuyor.</i>\n`;
  }

  return `📊 <b>SALKE LOJİSTİK — GÜNLÜK YÖNETİCİ ÖZETİ</b>
🗓️ <b>Tarih:</b> ${escapeHtml(displayDateStr)}

━━━━━━━━━━━━━━━━━━━━━
🚚 <b>Operasyon Hacmi:</b> <b>${count}</b> Sevkiyat
💰 <b>Toplam Ciro:</b> ${formatCurrency(totalSatis)}
📉 <b>Taşıma Maliyeti:</b> ${formatCurrency(totalAlis)}
📈 <b>Net Kâr:</b> <b>${formatCurrency(totalKar)}</b> (%${(margin * 100).toFixed(1)} marj)
━━━━━━━━━━━━━━━━━━━━━

👥 <b>Personel Performansı (İlk 5):</b>
${pSummary || '  • Kayıt yok\n'}
🚦 <b>Araç Durumları:</b>
  • Fatura Kesilebilir: <b>${faturaKesilebilir}</b>
  • Yolda: <b>${yolda}</b>
  • Teslim Edildi: <b>${teslimEdildi}</b>
${riskySummary}
🔗 <a href="https://savas-operasyon-portal-v2.vercel.app">Salke Portala Git →</a>`;
}
