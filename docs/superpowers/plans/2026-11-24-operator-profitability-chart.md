# Operatör Kârlılık Dağılımı Grafiği Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dashboard içerisindeki grafikler bölümüne, mevcut "Operatör Sevkiyat Dağılımı" grafiğinin yanına her operatörün net kârlılık performansını gösteren "Operatör Kârlılık Dağılımı" çubuk grafiğini eklemek.

**Architecture:** `ChartsSection.tsx` bileşenine `personnelProfitChartData` ve `personnelProfitChartOptions` konfigürasyonları eklenir. `personnelData` dizisi net kâra göre (`b.kar - a.kar`) sıralanarak ilk 8 operatör zümrüt yeşili (`#10B981`) dikey bar grafik ile görselleştirilir. Grid yapısı, aylık trend geniş kartının altına iki eşit sütun (6-6) olarak yerleştirilir.

**Tech Stack:** Next.js 16 (App Router), React 19, Chart.js, react-chartjs-2, Tailwind CSS.

**Spec:** `docs/superpowers/specs/2026-11-24-operator-profitability-chart-design.md`

## Global Constraints
- `personnelData`'nın mevcut veri yapısı korunmalıdır: `{ name: string; count: number; satis: number; kar: number }[]`.
- Koyu ve açık tema (dark/light mode) uyumlu olmalıdır (`gridColor`, `textColor`, hover/tooltip stilleri).
- Sayılar Türkçe yerel formatında gösterilmelidir (`₺... TL`, `₺1.2M`, `₺850K`).
- Responsive mobil ve masaüstü grid düzeni korunmalıdır (`lg:col-span-6`).

## Review Focus
- Operatörün net kârı 0 veya negatif olduğunda grafiğin çökmemesi ve doğru eksen çizmesi.
- Operatör isimleri uzun olduğunda etiketlerin taşmaması.
- Tooltip üzerinde hem toplam net kârın hem de işlem başına düşen ortalama kârın görüntülenmesi.
- Aylık filtreleme değiştiğinde kârlılık grafiğinin de dinamik güncellenmesi.
- `npm run build` hatasız derlenmesi.

---

### Task 1: Operatör Kârlılık Dağılımı Grafiğini ve Grid Düzenini Eklemek

**Files:**
- Modify: `src/components/ChartsSection.tsx`

**Interfaces:**
- Consumes: `personnelData: { name: string; count: number; satis: number; kar: number }[]`
- Produces: `personnelProfitChartData`, `personnelProfitChartOptions`, and JSX card for "Operatör Kârlılık Dağılımı"

- [x] **Step 1: `ChartsSection.tsx` içinde kârlılık verisi ve seçeneklerini tanımla**
  - `personnelData`'yı kâra göre sıralayan `sortedByProfit = [...personnelData].sort((a, b) => b.kar - a.kar).slice(0, 8)` türet.
  - Emerald yeşili (`#10B981`, `#059669`, `#047857`) tonlarında dikey bar veri kümesi (`personnelProfitChartData`) oluştur.
  - Tooltip'te hem toplam net kârı hem de ortalama kârı (`₺(kar / count).toFixed(0)`) gösteren callback ekle.
  - Y ekseni callback fonksiyonunda `₺${(val / 1000).toFixed(0)}K` / `₺${(val / 1000000).toFixed(1)}M` formatlayıcı tanımla.

- [x] **Step 2: JSX Grid Düzenini Güncelle**
  - Aylık Ciro ve Kâr Grafiği: `lg:col-span-12` (Geniş görünüm).
  - Operatör Sevkiyat Dağılımı (Adet): `lg:col-span-6`.
  - Operatör Kârlılık Dağılımı (Kâr TL): `lg:col-span-6`.
  - İlk 7 Müşteri: `lg:col-span-6`.
  - Popüler Rotalar: `lg:col-span-6`.

- [x] **Step 3: Projeyi derleyerek (`npm run build`) TypeScript ve JSX kontrollerini yap**
  Run: `npm run build`
  Expected: Compiled successfully with zero errors.

- [x] **Step 4: Git commit oluştur**
  ```bash
  git add src/components/ChartsSection.tsx docs/superpowers/
  git commit -m "feat(dashboard): add operator profitability distribution chart"
  ```
