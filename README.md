# 🚛 SALKE LOJİSTİK - OPERASYON & SEVKİYAT YÖNETİM PORTALI

Bu web uygulaması, **Salke Lojistik**'in Google Sheets ve Excel üzerinde takip ettiği **10.179 sevkiyatlık 2026 Ana İş Listesini (`2026 Salke MAIN LIST`)** çok kullanıcılı, şifreli, canlı filtrelemeli ve modern bir bulut operasyon paneline dönüştürmek amacıyla geliştirilmiştir.

---

## 🌟 Öne Çıkan Özellikler

1. **Kullanıcı Bazlı Yetkilendirme (Rol & Personel Girişi):**
   - **Yönetici (Admin - Savaş):** Tüm personellerin sevkiyatlarını, cirolarını, net kâr ve komisyon dağılımlarını görebilir. Herhangi bir sevkiyatı silebilir/düzenleyebilir.
   - **Operasyon Sorumluları (Bucak, Mustafa, Berkay, Hasan, Gamze, Özgür, Ayten, Şenol, Ömer):** Kendi kullanıcı adlarıyla giriş yaptıklarında varsayılan olarak kendi sevkiyatlarını görür, kendi adlarına sevkiyat ekler ve düzenlerler.
   - Varsayılan Giriş Şifresi: `salke2026*`

2. **Excel / Sheets Mantığı ve Canlı Kâr/Marj Hesabı:**
   - Excel'deki tüm formüller birebir koda aktarılmıştır:
     - `Brüt Kâr = Satış - Alış`
     - `Net Kâr = (Satış - Alış) - (Ali + Şenol + Berat + Cüneyt + Betül + Ayten + Gökhan + Murat Komisyonları)`
     - `Kâr Marjı % = (Net Kâr / Alış) * 100`
   - Yeni bir sevkiyat eklerken veya düzenlerken Alış, Satış ve Komisyon tutarları yazıldığı an **Net Kâr ve Kâr Marjı anında hesaplanır**.

3. **Gelişmiş Üst Filtreleme Barı (Master Filters):**
   - **Personel Seçimi:** Tümü, Savaş, Bucak, Mustafa, Berkay, Hasan, Gamze...
   - **Müşteri Firma:** 380 firma arasından hızlı arama ve filtreleme.
   - **Tarih Filtresi:** Tüm Zamanlar, Bugün, Bu Hafta, Bu Ay, Özel Tarih Aralığı.
   - **Sevkiyat Durumu:** Fatura Kesilebilir, Teslim Edildi, Yolda, Yükleme Yerinde, Beklesin Faturası.
   - **Güzergah Filtresi:** Alınan İl ve Teslim İl (İstanbul, Kocaeli, Ankara, İzmir, Bursa...).
   - **Araç & Yük Tipi:** TIR, Kamyon, Kamyonet / Komple, Parsiyel.
   - **Canlı Arama:** Plaka, sürücü adı, irsaliye no veya müşteri adına göre anında arama.

4. **Finansal KPI Kartları & İstatistikler:**
   - Toplam Sevkiyat Sayısı
   - Toplam Ciro (Satış Bedeli)
   - Toplam Maliyet (Alış Bedeli)
   - Toplam Net Kâr ve Ortalama Marj %
   - Faturalanabilir Sevkiyat Sayısı & Açık Ciro
   - Yoldaki & Teslim Edilen Araç Sayısı

5. **Görsel Grafikler (Chart.js):**
   - 2026 Aylık Ciro ve Net Kâr Trend Grafiği (Ocak - Kasım)
   - Operatör (Personel) Bazlı Sevkiyat Adedi Dağılımı
   - En Çok Sevkiyat Yapılan İlk 7 Müşteri
   - En Yoğun Rotalar Dağılımı (Alınan İl ➔ Teslim İl)

6. **Sevkiyat CRUD (Ekleme, Düzenleme, Silme, Detay):**
   - **Yeni Sevkiyat Ekleme:** Müşteri firma otomatik tamamlama, il/ilçe seçimi, sürücü, plaka ve finansal değerler.
   - **Hızlı Durum Güncelleme:** Tablo üzerinde tek tıkla durumu `FATURA KESİLEBİLİR`, `YOLDA`, `TESLİM EDİLDİ` vb. yapabilme.
   - **Sürücüye Tek Tıkla WhatsApp:** Sürücünün telefonuna sevkiyat detaylarını içeren hazır mesaj gönderme.
   - **Excel / CSV İndirme:** Filtrelenmiş listeyi tek tıkla Excel uyumlu `.csv` formatında dışa aktarma.
7. **Sevkiyat CRM Panosu:**
   - Sevkiyatları talep, onay, araç atama, yükleme, taşıma, teslim ve faturalama aşamalarında Kanban panosuyla takip etme.
   - Firma geçmişini, toplam sevkiyat/ciro/kâr özetini, notları, görevleri ve aktivite kayıtlarını görüntüleme.
   - CRM aşaması, mevcut operasyonel `arac_durumu` alanından bağımsızdır.

---

## 🚀 Yerel Çalıştırma (Local Development)

Proje dizininde terminali açın:

```bash
cd /Users/savas/salke-operasyon-portal

# Geliştirici sunucusunu başlatın:
npm run dev
```

Tarayıcınızda açın: **`http://localhost:3000`**

### Test Giriş Bilgileri:
- **Yönetici:** Kullanıcı Adı: `savas`, Şifre: `salke2026*`
- **Operatörler:** `bucak`, `mustafa`, `berkay`, `hasan`, `gamze`, `ozgur`, `ayten`, `senol`, `omer` (Şifre hepsi için `salke2026*`)

---

## ☁️ %100 ÜCRETSİZ CANLI YAYINA ALMA (Vercel + Supabase)

Bu mimari sayesinde **0 TL maliyetle** sitenizi ömür boyu canlıda tutabilirsiniz.

### 1. Adım: Ücretsiz Supabase Veritabanını Kurma (2 Dakika)
1. [supabase.com](https://supabase.com) adresine gidip ücretsiz hesap açın ve **"New Project"** diyerek bir proje oluşturun (örn: `salke-db`).
2. Sol menüdeki **SQL Editor** sekmesine tıklayın.
3. Proje klasöründeki `supabase-schema.sql` dosyasının içeriğini kopyalayıp buraya yapıştırın ve **"RUN"** butonuna basın. (Tablolarınız ve indeksleriniz 1 saniyede kurulur).
4. Sol alttaki **Project Settings > API** sekmesinden:
   - **Project URL**
   - **anon public key**
   bilgilerini alın.
5. CRM panosunun kalıcı kayıtları için `supabase/migrations/20261214_shipment_crm.sql` dosyasını Supabase SQL Editor'de çalıştırın. Bu migration, mevcut sevkiyatları değiştirmeden CRM tablosunu ekler ve `anon`/`authenticated` erişimini kapatır. Uygulama CRM'e yalnızca yetkilendirilmiş sunucu API'si üzerinden erişir.

### 2. Adım: Excel'deki 10.179 Sevkiyatı Supabase'e Aktarma
Supabase bilgilerinizi `.env.local` dosyanıza yazın:
```env
NEXT_PUBLIC_SUPABASE_URL=https://sizinprojeniz.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi... # yalnızca sunucu tarafında kullanın
SESSION_SECRET=uzun-ve-rastgele-en-az-32-karakterlik-bir-deger
```
`SUPABASE_SERVICE_ROLE_KEY` ve `SESSION_SECRET` değerlerini Vercel'de **Environment Variables** alanına da ekleyin. Servis anahtarını istemci koduna, Supabase kurulum modalına veya `NEXT_PUBLIC_` değişkenine koymayın. Güvenli bir oturum anahtarı üretmek için `openssl rand -base64 32` kullanabilirsiniz. CRM API'si oturumları bu anahtarla imzalar ve operatörlere yalnızca kendi sevkiyatlarının CRM kayıtlarını döndürür.
Ardından terminalde tek komutla aktarın:
```bash
node scripts/import-to-supabase.js
```
*Tüm 10.179 sevkiyat otomatik olarak Supabase bulut veritabanınıza yazılır.*

### 3. Adım: Web Sitesini Vercel ile Canlıya Alma (1 Dakika)
1. Bu klasörü GitHub hesabınıza `git push` ile yükleyin.
2. [vercel.com](https://vercel.com) adresine gidin ve GitHub deponuzu seçin.
3. **Environment Variables** kısmına şunları ekleyin:
   - `NEXT_PUBLIC_SUPABASE_URL`: *(Supabase URL'niz)*
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: *(Supabase Anon Key)*
   - `SUPABASE_SERVICE_ROLE_KEY`: *(Supabase Project Settings > API'deki service_role/secret key; sunucu tarafında kalmalı)*
   - `SESSION_SECRET`: *(en az 32 karakterlik rastgele bir değer; `openssl rand -base64 32` ile üretilebilir)*
4. **Deploy** butonuna basın!

Artık sisteminiz `https://salke-lojistik.vercel.app` gibi bir adreste SSL sertifikalı, şifre korumalı ve mobil uyumlu olarak 7/24 yayındadır!
# salke-operasyon-portal
