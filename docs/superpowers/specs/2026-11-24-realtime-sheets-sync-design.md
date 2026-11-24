# Tasarım Dokümanı: Google Sheets Gerçek Zamanlı Otomatik Senkronizasyon (Webhook & Canlı Veri Akışı)

**Tarih:** 2026-11-24  
**Kapsam:** Gerçek Zamanlı Otomasyon (Seçenek A)  
**Durum:** Taslak (Kullanıcı Onayına Sunuldu)

---

## 1. Amaç & Gerekçe
Operatörler Google Sheets tablosuna ("2026 Salke Main List") yeni bir sevkiyat satırı eklediğinde, plaka/firma güncellediğinde veya nakliyeci/müşteri fiyatı girdiğinde; portaldaki *"Sheets Eşitle"* butonuna basmaya gerek kalmadan, verilerin arka planda otomatik olarak Supabase ve portala akmasını sağlamak. Ayrıca açık olan portal ekranlarının otomatik olarak güncel kalarak F5 yenileme ihtiyacını ortadan kaldırması.

## 2. Mimari Bileşenler

### A. Güvenli Webhook Endpoint'i (`/api/webhook/sheets`)
- **Dosya:** `src/app/api/webhook/sheets/route.ts`
- **Metot:** `POST` ve `GET` (ping kontrolü için)
- **Güvenlik:** URL parametresi veya Header ile gizli anahtar doğrulaması (`?secret=salke2026_sync` veya `x-webhook-secret`).
- **İşleyiş:**
  - Google Sheets tarafından tetiklendiğinde `syncGoogleSheetsToDatabase()` fonksiyonunu çalıştırır.
  - Güncel satırları Google Apps Script endpoint'inden çeker, Supabase'e yazar ve güncel senkronizasyon zaman damgasını kaydeder.
  - Başarılı yanıt döner: `{ success: true, totalRows: 1250, timestamp: "..." }`.

### B. Google Apps Script Otomasyon Kodu (onEdit / onChange Trigger)
- Google Sheet içine yapıştırılacak hazır script:
  - `onSpreadsheetChange(e)`: Tabloda bir satır eklendiğinde, silindiğinde veya hücre düzenlendiğinde çalışır.
  - **Debounce (Korumalı Kuyruk):** Operatör art arda hücreler doldururken her hücrede ayrı ayrı istek atıp sunucuyu yormaması için 15 saniyelik toplu tetikleme (debounced sync) mekanizması.
  - Portal içine bu scripti kolayca kopyalayıp kurabilmeleri için bilgilendirme/kurulum rehberi butonu.

### C. Portal İçi Canlı Arka Plan Güncellemesi (Auto-Refresh on Focus & Interval)
- Portal sekmesi kullanıcının ekranında açıkken:
  - Sayfa odaklandığında (`document.visibilityState === 'visible'` - kullanıcı başka sekmeden portala döndüğünde) son senkronizasyon kontrol edilir.
  - Arka planda 3 dakikada bir sessizce veri kontrolü yapılır (soft refresh - ekran titremesi olmadan veriler güncellenir).
  - Üst menüde "Canlı Senkronize" durumu göstergesi (yeşil canlı nabız ikonu).

---

## 3. Güvenlik & Hata Yönetimi
- Webhook secret eşleşmediğinde `401 Unauthorized` döner.
- Google Sheets senkronizasyonu sürerken aynı anda birden fazla tetikleme gelirse çakışmayı önleyen kilit (mutex / in-flight check).
- Vercel sunucusuz fonksiyon zaman aşımı `maxDuration = 60` olarak korunur.

---

## 4. Kullanıcı Arayüzü Dokunuşları
- `Navbar.tsx`'teki Sheets Eşitle butonu hem manuel eşitleme yapmaya devam eder, hem de üzerine gelindiğinde "Otomatik Eşitleme Aktif (Webhook)" rozetini gösterir.
- Kullanıcı dilediğinde webhooks kılavuzunu açıp Google Sheet'e kurulan kodu görebilir.
