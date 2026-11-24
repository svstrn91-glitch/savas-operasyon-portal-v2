# Tasarım Dokümanı: Dashboard ve Sevkiyat İş Listesi Sekmeli Sayfa Mimarisi

**Tarih:** 2026-11-24  
**Kapsam:** Sayfa Düzeni ve Kullanıcı Deneyimi (Navigasyon Ayrımı)  
**Durum:** Onaylandı (Seçenek 1)

---

## 1. Amaç & Gerekçe
Kullanıcının KPI kartları, trend grafikleri ve kârlılık analizlerini tek bir ekranda ("Dashboard"); operasyonel arama, filtreleme ve sevkiyat tablosunu ise ayrı bir sayfada ("Sevkiyat Listesi") görerek ekran karmaşasından kurtulması ve odaklı çalışabilmesi.

## 2. Hedefler & Kapsam
- **Ana Sekmeler:**
  - `📊 Dashboard`:
    - Dönem/Ay seçici (Dashboard üzerinde hangi dönemin verilerinin analiz edileceği)
    - Finansal & Operasyonel KPI Kartları (`KpiCards`)
    - Görsel Grafikler & Trend Analizleri (`ChartsSection`)
  - `📋 Sevkiyat Listesi`:
    - Detaylı Arama & Filtreleme Barı (`FilterBar` - plaka, firma, güzergah, zarar/riskli işler)
    - Sayfalama, durum güncelleme, düzenleme, silme ve Excel dışa aktarım özellikli Sevkiyat Tablosu (`ShipmentTable`)
- **Navigasyon Çubuğu:**
  - `Navbar.tsx` içerisine sol/orta alanda şık, modern iki sekme anahtarı eklenir:
    - `[📊 Dashboard]`
    - `[📋 Sevkiyat İş Listesi (badge: filtrelenmiş adet)]`
- **Senkronizasyon:**
  - İki sekme arasında geçiş yapıldığında mevcut veriler veya filtreler sıfırlanmaz, anında geçiş sağlanır.
  - İsteğe bağlı olarak URL query parametresi (`?tab=dashboard` / `?tab=shipments`) desteklenir.

## 3. Teknik Detaylar
- `src/components/Navbar.tsx`: `activeTab: 'dashboard' | 'shipments'`, `onTabChange: (tab: 'dashboard' | 'shipments') => void` prop'ları eklenir.
- `src/app/page.tsx`:
  - `activeTab` state'i (`'dashboard' | 'shipments'`) tanımlanır (varsayılan: `'dashboard'`).
  - `activeTab === 'dashboard'` olduğunda KPI kartları ve Grafikler render edilir.
  - `activeTab === 'shipments'` olduğunda FilterBar ve ShipmentTable render edilir.
  - Sayfa başlığında veya FilterBar'da dönem/ay filtreleyicisinin Dashboard sekmesinde de kullanılabilmesi sağlanır.
