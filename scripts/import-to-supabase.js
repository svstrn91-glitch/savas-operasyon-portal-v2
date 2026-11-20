/**
 * SALKE LOJİSTİK - SUPABASE TOPLU AKTARIM SCRIPTI
 * Excel'deki 10.179 sevkiyatı Supabase veritabanınıza aktarır.
 *
 * Kullanım:
 * node scripts/import-to-supabase.js
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// .env.local dosyasını bağımlılıksız (native) oku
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

let rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
// Temizleme: /rest/v1 ve sondaki slash'leri kaldır
const SUPABASE_URL = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('\n❌ HATA: .env.local dosyasında NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_ANON_KEY tanımlanmamış!');
  console.log('Lütfen .env.local dosyanıza Supabase bilgilerinizi ekleyin:\n');
  console.log('NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co');
  console.log('NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...\n');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function runImport() {
  console.log('🚀 Salke Lojistik Supabase Aktarımı Başlatılıyor...');
  console.log(`🔗 Supabase URL: ${SUPABASE_URL}`);

  // Önce tablonun var olup olmadığını kontrol et
  const { data: testData, error: testError } = await supabase.from('shipments').select('id').limit(1);

  if (testError) {
    if (testError.code === '42P01') {
      console.error('\n❌ HATA: Supabase üzerinde "shipments" tablosu bulunamadı!');
      console.log('👉 Çözüm: Lütfen Supabase panelinizde sol menüdeki "SQL Editor" sekmesine gidin,');
      console.log('   "supabase-schema.sql" dosyasındaki kodları yapıştırıp "RUN" butonuna basarak tabloları oluşturun.');
      console.log('   Ardından bu komutu tekrar çalıştırın.\n');
      process.exit(1);
    } else {
      console.error('\n❌ Supabase bağlantı hatası:', testError.message);
      process.exit(1);
    }
  }

  const dataPath = path.join(__dirname, '../src/data/all-shipments.json');
  if (!fs.existsSync(dataPath)) {
    console.error(`❌ Veri dosyası bulunamadı: ${dataPath}`);
    process.exit(1);
  }

  const rawData = fs.readFileSync(dataPath, 'utf-8');
  const shipments = JSON.parse(rawData);
  console.log(`📦 Toplam ${shipments.length} adet sevkiyat aktarılacak.\n`);

  const CHUNK_SIZE = 250;
  let totalImported = 0;

  for (let i = 0; i < shipments.length; i += CHUNK_SIZE) {
    const chunk = shipments.slice(i, i + CHUNK_SIZE);

    const records = chunk.map((s) => ({
      id: s.id,
      ay: s.ay,
      tarih: s.tarih || null,
      personel: s.personel,
      firma_ismi: s.firma_ismi,
      alinan_il: s.alinan_il,
      alinan_ilce: s.alinan_ilce,
      teslim_il: s.teslim_il,
      teslim_ilce: s.teslim_ilce,
      yuk_tipi: s.yuk_tipi,
      arac_tipi: s.arac_tipi,
      plaka: s.plaka,
      surucu: s.surucu,
      tel: s.tel,
      tedarikci: s.tedarikci,
      irs_fatura_detay: s.irs_fatura_detay,
      alis: s.alis,
      satis: s.satis,
      kar: s.kar,
      oran: s.oran,
      arac_durumu: s.arac_durumu,
      komisyonlar: s.komisyonlar,
    }));

    const { error } = await supabase.from('shipments').upsert(records, { onConflict: 'id' });

    if (error) {
      console.error(`\n❌ Hata (${i} - ${i + chunk.length}):`, error.message);
    } else {
      totalImported += chunk.length;
      process.stdout.write(`\r⏳ Aktarılan: ${totalImported} / ${shipments.length} (%${Math.round((totalImported / shipments.length) * 100)})`);
    }
  }

  console.log(`\n\n✅ Aktarım başarıyla tamamlandı! Tüm ${shipments.length} sevkiyat Supabase veritabanınızda.`);
}

runImport().catch((err) => {
  console.error('\n❌ Beklenmeyen bir hata oluştu:', err);
});
