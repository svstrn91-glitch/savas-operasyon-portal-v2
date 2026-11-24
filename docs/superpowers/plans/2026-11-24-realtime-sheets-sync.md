# Google Sheets Gerçek Zamanlı Otomatik Senkronizasyon Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Google Sheets ("2026 Salke Main List") üzerinde yapılan eklemelerin ve düzenlemelerin güvenli bir Webhook ve akıllı arka plan yenileme mekanizmasıyla portala butona basmaya gerek kalmadan anlık ve otomatik olarak akmasını sağlamak.

**Architecture:** `src/app/api/webhook/sheets/route.ts` üzerinde gizli anahtar korumalı (`secret`) bir Webhook uç noktası kurulur. Eşzamanlı istek yığılmasını önleyen bir kilit (in-flight lock) mekanizması eklenir. Google Sheet'e yapıştırılacak debounced Apps Script kodu hazırlanır ve portalda kullanıcı için kopyalanabilir bir rehber modalı (`SyncWebhookModal.tsx`) oluşturulur. Portal arayüzünde (`page.tsx`) sekme odağı (`visibilitychange`) ve periyodik sessiz arka plan kontrolü ile kullanıcıya kesintisiz canlı veri akışı sunulur.

**Tech Stack:** Next.js 16 (App Router), TypeScript, Google Apps Script, Supabase, Tailwind CSS, Lucide Icons.

**Spec:** `docs/superpowers/specs/2026-11-24-realtime-sheets-sync-design.md`

## Global Constraints
- Webhook uç noktası `POST` ve `GET` metotlarını desteklemelidir.
- Webhook gizli anahtarı `SHEETS_WEBHOOK_SECRET || 'salke2026_sync'` olarak yapılandırılmalı, yetkisiz isteklere `401 Unauthorized` dönmelidir.
- Google Sheets senkronizasyonu sırasında veri çakışmasını önlemek için in-flight kilit mekanizması bulunmalıdır.
- Arka plan kontrolü (soft refresh) kullanıcının mevcut filtrelerini veya sayfa konumunu bozmamalıdır.
- `npm run build` hatasız derlenmeli ve TypeScript tipleri eksiksiz olmalıdır.

## Review Focus
- Webhook'a yanlış secret ile istek atıldığında 401 hatası ve anlaşılır JSON mesajı dönmesi.
- Doğru secret ile tetiklendiğinde senkronizasyonun başlayıp tamamlanması ve toplam satır sayısının dönmesi.
- Google Sheets trigger kodunun 15 saniye aralıkla debounce yaparak gereksiz arka arkaya tetiklemeleri engellemesi.
- Kullanıcı sekmeden ayrılıp geri döndüğünde (`document.visibilityState === 'visible'`) verilerin otomatik kontrol edilmesi.
- Navbar üzerindeki "Canlı Eşitleme" durumu ve webhook modalının açık/koyu temayla tam uyumlu çalışması.

---

### Task 1: Webhook Endpoint (`src/app/api/webhook/sheets/route.ts`)

**Files:**
- Create: `src/app/api/webhook/sheets/route.ts`

**Interfaces:**
- Consumes: `syncGoogleSheetsToDatabase()` from `@/lib/sheets`
- Produces: `POST /api/webhook/sheets` and `GET /api/webhook/sheets` HTTP endpoints

- [ ] **Step 1: Webhook route dosyasını oluştur ve kilit mekanizmasını ekle**
  - Dosya yolu: `src/app/api/webhook/sheets/route.ts`
  - `export const maxDuration = 60;` tanımla.
  - `let isSyncInProgress = false;` ile eşzamanlı istekleri engelle.
  - Secret kontrolü: `req.nextUrl.searchParams.get('secret')` veya `x-webhook-secret` header'ı.
  - Eğer `secret !== (process.env.SHEETS_WEBHOOK_SECRET || 'salke2026_sync')` ise `401 Unauthorized` dön.

- [ ] **Step 2: POST işleyicisini yaz ve `syncGoogleSheetsToDatabase`'e bağla**
  - Kilit kontrolü: `if (isSyncInProgress) return NextResponse.json({ status: 'busy', message: 'Senkronizasyon zaten devam ediyor.' }, { status: 429 });`
  - Senkronizasyonu başlat, tamamlanınca `{ success: true, totalRows, durationMs, timestamp }` dön.

- [ ] **Step 3: GET işleyicisi ekle (Ping / Sağlık Kontrolü)**
  - Webhook adresinin ve secret'ın aktif olduğunu doğrulayan test yanıtı döndür.

---

### Task 2: Google Apps Script Kurulum Modalı (`src/components/SyncWebhookModal.tsx`)

**Files:**
- Create: `src/components/SyncWebhookModal.tsx`

**Interfaces:**
- Consumes: `isOpen: boolean`, `onClose: () => void`, `webhookUrl: string`
- Produces: Modal with one-click copyable Google Apps Script code and step-by-step setup guide

- [ ] **Step 1: Google Apps Script kodunu hazırla (Debounced onEdit Trigger)**
  - Script içeriğinde:
    - 15 saniyelik debounce kontrolü (CacheService veya PropertiesService).
    - `UrlFetchApp.fetch(webhookUrl, { method: 'post', muteHttpExceptions: true })`.
    - Hata yakalama ve loglama.

- [ ] **Step 2: `SyncWebhookModal.tsx` bileşenini kodla**
  - Modern, şık modal tasarımı.
  - "Google E-Tablolar > Uzantılar > Apps Script" adım adım kurulum adımları.
  - "Kodu Kopyala" butonu (tıklandığında panoya kopyalama ve "Kopyalandı!" onayı).
  - Webhook URL'si ve Test Et butonu.

---

### Task 3: Navbar Entegrasyonu ve Arka Plan Canlı Yenileme (`Navbar.tsx` & `page.tsx`)

**Files:**
- Modify: `src/components/Navbar.tsx`
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `onOpenWebhookModal: () => void`, `isSyncing: boolean`, `lastSyncTime: string | null`
- Produces: Live sync indicator with pulse dot, periodic auto-refresh, and tab focus re-validation

- [ ] **Step 1: `Navbar.tsx` içerisine "Canlı Otomasyon" durumu ve buton ekle**
  - Sheets Eşitle butonunun yanında veya üzerine tıklandığında kurulum rehberini açan ayar/bilgi ikonu ekle.
  - Canlı durumu belli eden yeşil nabız göstergesi (`animate-ping`).

- [ ] **Step 2: `src/app/page.tsx` içerisine canlı arka plan kontrolü ekle**
  - `document.addEventListener('visibilitychange', ...)`: Kullanıcı portala geri döndüğünde sessizce `fetchShipments()` çalıştır.
  - `setInterval(..., 3 * 60 * 1000)`: Portal açıkken 3 dakikada bir sessiz arka plan kontrolü yap.
  - `SyncWebhookModal` bileşenini sayfaya ekle ve state ile açılıp kapanmasını sağla.

---

### Task 4: Derleme, Doğrulama ve Canlıya Alma

**Files:**
- Build verification and deployment

- [ ] **Step 1: `npm run build` ile projeyi derle**
  - Run: `npm run build`
  - Expected: Sıfır hata ile `/api/webhook/sheets` dahil tüm sayfaların derlenmesi.

- [ ] **Step 2: Webhook endpoint'ini yerel olarak test et**
  - Run: `curl -s "http://localhost:3000/api/webhook/sheets?secret=salke2026_sync"` veya ping kontrolü.

- [ ] **Step 3: Git'e commit et ve GitHub'a pushla**
  - Run: `git add . && git commit -m "feat: real-time google sheets webhook automation & background sync" && git push`

- [ ] **Step 4: Vercel Production dağıtımını gerçekleştir**
  - Production URL'sinde webhook ve canlı göstergenin çalıştığını doğrula.
