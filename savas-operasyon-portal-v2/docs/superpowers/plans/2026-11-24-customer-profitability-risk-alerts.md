# Müşteri Kârlılığı ve Risk/Zarar Erken Uyarı Modülü Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dashboard'a en kârlı müşterileri gösteren grafik eklemek ve zarar eden / kritik derecede düşük marjlı sevkiyatları filtreleyip tabloda uyaran erken uyarı sistemini entegre etmek.

**Architecture:** `src/lib/types.ts` içerisindeki `FilterState`'e `onlyRisky?: boolean` alanı eklenir. `src/app/page.tsx`'te `topCompaniesByProfit` hesaplanarak `ChartsSection.tsx`'e aktarılır ve yatay bar grafik olarak görselleştirilir. `FilterBar.tsx`'e tek tıkla zarar eden / düşük marjlı işleri getiren "⚠️ Zarar / Riskli İşler" butonu ve `ShipmentTable.tsx`'e risk rozeti yerleştirilir.

**Tech Stack:** Next.js 16 (App Router), React 19, Chart.js, react-chartjs-2, Tailwind CSS, Lucide Icons.

**Spec:** `docs/superpowers/specs/2026-11-24-customer-profitability-risk-alerts-design.md`

## Global Constraints
- `FilterState` arayüzünün geriye dönük uyumluluğu korunmalıdır (`onlyRisky?: boolean`).
- Şirket isimleri yatay çubuk grafikte taşma yapmayacak şekilde (max 18-20 karakter) kısaltılmalı, tooltip başlığında tam isim gösterilmelidir.
- Zarar kriteri: `kar < 0` veya `(satis > 0 && oran < 0.03)` (kâr marjı %3'ten küçük veya negatif olan işlemler).
- Açık ve koyu tema stilleri eksiksiz korunmalıdır.
- `npm run build` hatasız derlenmelidir.

## Review Focus
- Filtre sıfırlandığında (`onResetFilters`) `onlyRisky` filtresinin de sıfırlanması.
- Zarar eden müşterilerde (negatif kâr) grafiğin çökmemesi ve eksi yönde çizilebilmesi.
- Aktif risk filtresi açıkken butonun dikkat çekici bir amber/kırmızı arka plan ile aktifliğini belli etmesi.
- Mobil görünümde kırılma veya yatay taşma olmaması.

---

### Task 1: Tipler ve Filtreleme Mantığı (`src/lib/types.ts` & `src/app/page.tsx`)

**Files:**
- Modify: `src/lib/types.ts`
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `FilterState`, `Shipment`
- Produces: `onlyRisky` filtering in `filteredShipments`, `topCompaniesByProfit` array

- [x] **Step 1: `src/lib/types.ts` içinde `FilterState`'i güncelle**
  - `onlyRisky?: boolean;` alanını `FilterState` arayüzüne ekle.

- [x] **Step 2: `src/app/page.tsx` içinde `topCompaniesByProfit` hesapla**
  - `filteredShipments` üzerinden firma bazında `satis`, `kar`, `count` toplayan ve kâra göre (`b.kar - a.kar`) azalan sırada dizen `useMemo` ekle.

- [x] **Step 3: `filteredShipments` içine `onlyRisky` filtresini ekle**
  - Eğer `filters.onlyRisky` aktifse, `(s.kar < 0 || (s.satis > 0 && s.oran < 0.03))` koşulunu sağlayan sevkiyatları listele.

---

### Task 2: En Yüksek Kâr Sağlayan Müşteriler Grafiği (`src/components/ChartsSection.tsx`)

**Files:**
- Modify: `src/components/ChartsSection.tsx`

**Interfaces:**
- Consumes: `topCompaniesByProfit: { name: string; count: number; satis: number; kar: number }[]`
- Produces: `topCompaniesProfitChartData`, `topCompaniesProfitChartOptions`, and JSX card for "En Çok Kâr Sağlayan İlk 7 Müşteri"

- [x] **Step 1: `ChartsSectionProps` ve veri modelini güncelle**
  - `topCompaniesByProfit` prop'unu al.
  - Yatay çubuk grafik (`indexAxis: 'y'`) için Zümrüt Yeşili (`#10B981`) bar konfigürasyonunu tanımla.
  - Tooltip üzerinde Toplam Net Kâr, Ciro ve Ortalama Marj bilgisini formatla.

- [x] **Step 2: JSX Grid Düzeninde Müşteri Grafiğini Eşle**
  - Sol: "En Çok Sevkiyat Yapılan İlk 7 Müşteri (Adet)" (`lg:col-span-6`).
  - Sağ: "En Yüksek Net Kâr Sağlayan İlk 7 Müşteri (TL)" (`lg:col-span-6`).
  - Alt Satır: "En Yoğun Sevkiyat Güzergahları" (`lg:col-span-12`).

---

### Task 3: Risk Filtre Butonu ve Tablo Risk Rozetleri (`FilterBar.tsx` & `ShipmentTable.tsx`)

**Files:**
- Modify: `src/components/FilterBar.tsx`
- Modify: `src/components/ShipmentTable.tsx`

**Interfaces:**
- Consumes: `filters.onlyRisky`, `onFilterChange`
- Produces: Quick toggle button in `FilterBar`, Risk warning badge in `ShipmentTable`

- [x] **Step 1: `FilterBar.tsx` içine "Zarar / Riskli İşler" Butonu Ekle**
  - `AlertTriangle` ikonu ile `onlyRisky` durumuna göre kırmızı/amber aktifleşen buton ekle.

- [x] **Step 2: `ShipmentTable.tsx` içine Risk Rozeti Ekle**
  - `s.kar < 0` veya `(s.satis > 0 && s.oran < 0.03)` olan satırlarda kâr hücresinin yanına veya altına mini `⚠️ Zarar / Düşük Marj` rozeti koy.

---

### Task 4: Derleme, Doğrulama ve Canlıya Alma

- [x] **Step 1: `npm run build` çalıştırarak tam derleme kontrolü yap**
- [x] **Step 2: Değişiklikleri Git'e commit et ve GitHub'a pushla**
- [x] **Step 3: Vercel Production'a deploy et (`npx vercel --prod --yes`)**
