const fs = require('fs');
const { execSync } = require('child_process');
const path = require('path');

const envPath = path.join(__dirname, '../.env.local');
if (!fs.existsSync(envPath)) {
  console.error('.env.local dosyası bulunamadı!');
  process.exit(1);
}

const content = fs.readFileSync(envPath, 'utf8');
const env = {};
content.split('\n').forEach((l) => {
  const [k, ...v] = l.split('=');
  if (k && v.length) env[k.trim()] = v.join('=').trim();
});

const keys = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'GOOGLE_SHEETS_SCRIPT_URL',
  'TELEGRAM_BOT_TOKEN',
  'TELEGRAM_CHAT_ID',
];

console.log('🚀 Vercel ortam değişkenleri ekleniyor...\n');

for (const k of keys) {
  if (env[k]) {
    console.log(`📌 Ekleniyor: ${k}`);
    try {
      execSync(`printf "%s" "${env[k]}" | npx vercel env add ${k} production,preview,development --yes`, {
        stdio: 'inherit',
      });
      console.log(`✅ ${k} başarıyla eklendi.\n`);
    } catch (err) {
      console.error(`⚠️ ${k} eklenirken hata:`, err.message);
    }
  }
}

console.log('🎉 Ortam değişkenleri tamamlandı! Şimdi canlıya (production) derleniyor...');
try {
  execSync('npx vercel --prod --yes', { stdio: 'inherit' });
  console.log('\n✅ CANLIYA ALINDI! Artık Supabase ve Google Sheets tam senkronize çalışıyor.');
} catch (err) {
  console.error('Vercel deploy hatası:', err.message);
}
