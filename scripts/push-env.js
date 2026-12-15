const fs = require('fs');
const { execFileSync } = require('child_process');
const path = require('path');

const envPath = path.join(__dirname, '../.env.local');
if (!fs.existsSync(envPath)) {
  console.error('.env.local dosyası bulunamadı!');
  process.exit(1);
}

const content = fs.readFileSync(envPath, 'utf8');
const env = {};
content.split('\n').forEach((line) => {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) return;
  const idx = trimmed.indexOf('=');
  if (idx > 0) {
    const k = trimmed.slice(0, idx).trim();
    const v = trimmed.slice(idx + 1).trim();
    if (k && v) env[k] = v;
  }
});

const keys = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'SESSION_SECRET',
  'AUTH_USERS_JSON',
  'GOOGLE_SHEETS_SCRIPT_URL',
  'SHEETS_WEBHOOK_SECRET',
  'CRON_SECRET',
  'TELEGRAM_BOT_TOKEN',
  'TELEGRAM_CHAT_ID',
];

console.log('🚀 Vercel ortam değişkenleri ekleniyor...\n');

for (const k of keys) {
  if (env[k]) {
    console.log(`📌 Ekleniyor: ${k}`);
    try {
      execFileSync(
        'npx',
        ['vercel', 'env', 'add', k, 'production,preview,development', '--yes'],
        {
          input: env[k],
          stdio: ['pipe', 'inherit', 'inherit'],
        }
      );
      console.log(`✅ ${k} başarıyla eklendi.\n`);
    } catch (err) {
      console.error(`⚠️ ${k} eklenirken hata:`, err.message);
    }
  }
}

console.log('🎉 Ortam değişkenleri tamamlandı! Şimdi canlıya (production) derleniyor...');
try {
  execFileSync('npx', ['vercel', '--prod', '--yes'], { stdio: 'inherit' });
  console.log('\n✅ CANLIYA ALINDI! Artık Supabase ve Google Sheets tam senkronize çalışıyor.');
} catch (err) {
  console.error('Vercel deploy hatası:', err.message);
}
