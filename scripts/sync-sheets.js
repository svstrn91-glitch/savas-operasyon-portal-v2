/**
 * SALKE LOJİSTİK - GOOGLE SHEETS ➔ SUPABASE OTOMATİK SENKRONİZASYON
 *
 * Google Sheets'teki "2026 Salke Main List" sekmesindeki tüm sevkiyatları çeker,
 * Supabase canlı veritabanına ve yerel JSON yedeklerine aktarır.
 *
 * Kullanım:
 * node scripts/sync-sheets.js
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// 1. .env.local dosyasını oku
function loadEnv() {
  const envPath = path.join(__dirname, '../.env.local');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf-8').split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...rest] = trimmed.split('=');
        if (key && rest.length > 0) {
          process.env[key.trim()] = rest.join('=').trim();
        }
      }
    }
  }
}

loadEnv();

const APPS_SCRIPT_URL =
  process.env.GOOGLE_SHEETS_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbxsPYatwC0wiWzCksT6vj-9FWnzfa91RoIV4mbR4FmjjIbHG33iOx8SlLay5AMdn7V_/exec';

let rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_URL = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function parseDate(rawDate) {
  if (!rawDate) return null;
  try {
    const d = new Date(rawDate);
    if (isNaN(d.getTime())) return null;
    return d.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
  } catch {
    return null;
  }
}

function parseNumber(val) {
  if (val === '' || val === null || val === undefined) return 0;
  const num = Number(val);
  return isNaN(num) ? 0 : num;
}

function parseShipmentRow(row, index) {
  const id = 'SEV-' + String(index).padStart(5, '0');
  const ay = parseNumber(row[0]) || 1;
  const tarih = parseDate(row[1]);
  const personel = String(row[2] || '').trim();
  const firma_ismi = String(row[3] || '').trim();
  const alinan_il = String(row[4] || '').trim();
  const alinan_ilce = String(row[5] || '').trim();
  const teslim_il = String(row[6] || '').trim();
  const teslim_ilce = String(row[7] || '').trim();
  const yuk_tipi = String(row[8] || '').trim();
  const arac_tipi = String(row[9] || '').trim();
  const plaka = String(row[10] || '').trim();
  const surucu = String(row[11] || '').trim();
  const tel = String(row[12] || '').trim();
  const tedarikci = String(row[13] || '').trim();
  const irs_fatura_detay = String(row[14] || '').trim();
  const alis = parseNumber(row[15]);
  const satis = parseNumber(row[16]);
  let kar = parseNumber(row[17]);
  let oran = parseNumber(row[18]);
  let arac_durumu = String(row[19] || '').trim();
  if (!arac_durumu) arac_durumu = 'FATURA KESİLEBİLİR';

  const komisyonlar = {
    ali: parseNumber(row[20]),
    senol: parseNumber(row[21]),
    berat: parseNumber(row[22]),
    cuneyt: parseNumber(row[23]),
    betul: parseNumber(row[24]),
    ayten: parseNumber(row[25]),
    gokhan: parseNumber(row[26]),
    murat: parseNumber(row[27]),
  };

  const totalCommissions = Object.values(komisyonlar).reduce((a, b) => a + b, 0);
  const netProfit = satis - alis - totalCommissions;
  if (!kar && (alis || satis)) {
    kar = Math.round(netProfit * 100) / 100;
  }
  if (!oran && alis > 0) {
    oran = Math.round((netProfit / alis) * 10000) / 10000;
  }

  return {
    id,
    ay,
    tarih,
    personel,
    firma_ismi,
    alinan_il,
    alinan_ilce,
    teslim_il,
    teslim_ilce,
    yuk_tipi,
    arac_tipi,
    plaka,
    surucu,
    tel,
    tedarikci,
    irs_fatura_detay,
    alis,
    satis,
    kar,
    oran,
    arac_durumu,
    komisyonlar,
  };
}

async function run() {
  console.log('🚀 Salke Lojistik - Google Sheets Senkronizasyonu Başlatılıyor...');
  console.log(`🔗 Kaynak URL: ${APPS_SCRIPT_URL}`);
  console.time('Toplam Süre');

  console.log('\n📥 1. Google Sheets üzerinden veriler çekiliyor...');
  console.time('Google Sheets Çekme');
  const res = await fetch(APPS_SCRIPT_URL);
  if (!res.ok) {
    throw new Error(`Google Apps Script bağlantı hatası: ${res.status} ${res.statusText}`);
  }
  const json = await res.json();
  console.timeEnd('Google Sheets Çekme');

  if (!json.success || !json.data) {
    throw new Error(json.error || 'Google Sheets verisi alınamadı.');
  }

  const rawRows = json.data;
  console.log(`📊 Toplam ${rawRows.length - 1} sevkiyat satırı alındı. Ayrıştırılıyor...`);

  const shipments = [];
  for (let i = 1; i < rawRows.length; i++) {
    shipments.push(parseShipmentRow(rawRows[i], i));
  }

  // 2. Yerel JSON dosyalarını güncelle
  console.log('\n💾 2. Yerel JSON dosyaları güncelleniyor (offline & fallback)...');
  const reversed = [...shipments].reverse();
  const allPath = path.join(__dirname, '../src/data/all-shipments.json');
  const initialPath = path.join(__dirname, '../src/data/initial-shipments.json');
  fs.writeFileSync(allPath, JSON.stringify(reversed, null, 2), 'utf-8');
  fs.writeFileSync(initialPath, JSON.stringify(reversed.slice(0, 1500), null, 2), 'utf-8');
  console.log('✅ Yerel JSON dosyaları başarıyla güncellendi.');

  // 3. Supabase Canlı Veritabanına Aktar
  if (SUPABASE_URL && SUPABASE_KEY) {
    console.log(`\n☁️ 3. Supabase canlı veritabanına aktarılıyor (${SUPABASE_URL})...`);
    console.time('Supabase Aktarım');
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

    const CHUNK_SIZE = 300;
    let imported = 0;
    for (let i = 0; i < shipments.length; i += CHUNK_SIZE) {
      const chunk = shipments.slice(i, i + CHUNK_SIZE);
      const { error } = await supabase.from('shipments').upsert(chunk, { onConflict: 'id' });
      if (error) {
        console.error(`\n❌ Chunk hatası (${i}-${i + chunk.length}):`, error.message);
      } else {
        imported += chunk.length;
        process.stdout.write(`\r⏳ Supabase Güncellenen: ${imported} / ${shipments.length} (%${Math.round((imported / shipments.length) * 100)})`);
      }
    }
    console.timeEnd('\nSupabase Aktarım');
  } else {
    console.log('⚠️ Supabase ortam değişkenleri bulunamadı, sadece yerel dosyalar güncellendi.');
  }

  console.timeEnd('Toplam Süre');
  console.log(`\n🎉 TAMAMLANDI! Toplam ${shipments.length} sevkiyat portala yansıtıldı.`);
}

run().catch((err) => {
  console.error('\n❌ Hata oluştu:', err);
  process.exit(1);
});
