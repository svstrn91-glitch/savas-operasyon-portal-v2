# Dashboard ve Sevkiyat İş Listesi Sekmeli Navigasyon Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dashboard (KPI kartları ve analiz grafikleri) ile Sevkiyat İş Listesini (arama, filtreleme ve detaylı veri tablosu) sekmeli (tab-based) iki ayrı sayfaya bölerek sade, odaklı ve performanslı bir operasyonel deneyim sunmak.

**Architecture:** `src/components/Navbar.tsx` içerisine modern sekme anahtarı (`activeTab: 'dashboard' | 'shipments'`) eklenir. `src/app/page.tsx` içinde `activeTab` state'i yönetilir. Dashboard sekmesinde dönem/personel filtreleyicisi, KPI kartları (`KpiCards`) ve grafikler (`ChartsSection`) gösterilir. Sevkiyat Listesi sekmesinde ise arama/filtreleme çubuğu (`FilterBar`) ve tablo (`ShipmentTable`) yer alır. Sekmeler arası geçişte filtre durumları ve sayfalama hafızası korunur.

**Tech Stack:** Next.js 16 (App Router), React 19, Tailwind CSS, Lucide Icons, Chart.js.

**Spec:** `docs/superpowers/specs/2026-11-24-tabbed-navigation-dashboard-shipments-design.md`

## Global Constraints
- Sekme geçişlerinde filtre durumları (`filters`) sıfırlanmamalı, anlık senkronizasyon korunmalıdır.
- Mobil ekranlarda (küçük ekranlar) sekme butonları yatay taşma yapmamalı, esnek veya alt satıra uyumlu yerleşmelidir.
- Açık ve koyu tema (dark/light mode) uyumluluğu tüm yeni sekme bileşenlerinde eksiksiz uygulanmalıdır.
- Sevkiyat Listesi sekmesinde filtreli toplam adet rozet (badge) olarak sekme üzerinde gerçek zamanlı gösterilmelidir.
- `npm run build` hatasız derlenmeli ve TypeScript tip hataları bulunmamalıdır.

## Review Focus
- Sekme değiştirildiğinde grafiğin ve tablonun yeniden render olurken bozulmaması / titrememesi.
- Mobil cihaz genişliklerinde (360px - 768px) navbar ve sekme butonlarının taşmaması veya üst üste binmemesi.
- Dashboard sekmesindeyken dönem (ay) değiştirildiğinde KPI kartlarının ve grafiklerin anında seçili döneme göre güncellenmesi.
- Sevkiyat Listesi sekmesinde arama veya filtreleme yapıldığında sekmedeki sayaç rozetinin de güncellenmesi.
- Sayfa ilk açıldığında varsayılan sekmenin `'dashboard'` olması ve kullanıcı deneyiminin akıcı kalması.

---

### Task 1: Navbar Sekme Butonları (`src/components/Navbar.tsx`)

**Files:**
- Modify: `src/components/Navbar.tsx`

**Interfaces:**
- Consumes: `activeTab: 'dashboard' | 'shipments'`, `onTabChange: (tab: 'dashboard' | 'shipments') => void`, `totalFilteredCount: number`
- Produces: Responsive Tab Switcher UI with badges in `Navbar`

- [ ] **Step 1: `NavbarProps` arayüzüne `activeTab` ve `onTabChange` ekle**
  - `activeTab: 'dashboard' | 'shipments';`
  - `onTabChange: (tab: 'dashboard' | 'shipments') => void;`

- [ ] **Step 2: Sekme butonlarını logo ile sağ butonlar arasına (orta/sol) ekle**
  - Masaüstü ve mobil ekranlar için `LayoutDashboard` ve `ClipboardList` ikonlu iki sekme:
    - `📊 Dashboard`
    - `📋 Sevkiyat Listesi` (içerisinde `totalFilteredCount` rozeti)
  - Aktif sekme için `bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm font-semibold` stili.
  - Pasif sekme için `text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200` stili.

- [ ] **Step 3: Mobil ekranlar için duyarlı (responsive) alt sekme barı veya esnek yerleşim ekle**
  - Küçük ekranlarda taşmayı önlemek için butonların `sm:flex` veya kompakt ikon+yazı düzenine sahip olmasını sağla.

---

### Task 2: Sayfa Durumu ve Dashboard Görünümü (`src/app/page.tsx`)

**Files:**
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `activeTab`, `filters`, `monthlyData`, `personnelData`, `topCompanies`, `topCompaniesByProfit`, `topRoutes`
- Produces: Conditional rendering for `activeTab === 'dashboard'`, sleek period/filter controller for Dashboard

- [ ] **Step 1: `src/app/page.tsx` içine `activeTab` state'ini tanımla**
  - `const [activeTab, setActiveTab] = useState<'dashboard' | 'shipments'>('dashboard');`

- [ ] **Step 2: `Navbar` bileşenine `activeTab` ve `setActiveTab` prop'larını bağla**
  - `<Navbar ... activeTab={activeTab} onTabChange={setActiveTab} />`

- [ ] **Step 3: Dashboard sekmesi görünümünü izole et**
  - `activeTab === 'dashboard'` olduğunda:
    - Şık bir Dashboard üst kontrol çubuğu (Dönem/Ay seçimi, personel hızlı filtresi ve dönem KPI özeti).
    - `KpiCards` (Finansal & Operasyonel Özet).
    - `ChartsSection` (Grafikler: Operatör Sevkiyat Dağılımı, Operatör Kârlılık Dağılımı, Müşteri Hacmi, Müşteri Kârlılığı, Güzergahlar).

---

### Task 3: Sevkiyat Listesi Sekmesi Entegrasyonu (`src/app/page.tsx`)

**Files:**
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `activeTab === 'shipments'`, `filters`, `filteredShipments`, `paginatedShipments`, `currentUser`
- Produces: Dedicated operational shipments workspace containing `FilterBar` and `ShipmentTable`

- [ ] **Step 1: Sevkiyat Listesi sekmesini izole et**
  - `activeTab === 'shipments'` olduğunda:
    - `FilterBar` (Detaylı arama, güzergah filtreleri, plaka/firma/personel filtreleri, Zarar/Riskli işler uyarısı).
    - `ShipmentTable` (Sayfalama, Excel dışa aktarım, durum güncelleme, düzenleme ve silme aksiyonları).

- [ ] **Step 2: Sekmeler arası geçişlerde geçiş yumuşatması (transition/animation) ekle**
  - `animate-fadeIn` veya yumuşak opaklık geçişi ile sekmeler arası geçişin pürüzsüz görünmesini sağla.

---

### Task 4: Derleme, Doğrulama ve Canlıya Alma

**Files:**
- Build verification and deployment

- [ ] **Step 1: `npm run build` çalıştırarak tam derleme kontrolü yap**
  - Run: `npm run build`
  - Expected: `Route (app) / 200` ve sıfır TypeScript derleme hatası.

- [ ] **Step 2: Değişiklikleri Git'e kaydet ve remote'a pushla**
  - Run: `git status && git add . && git commit -m "feat: split dashboard and shipment table into dedicated tabs" && git push`

- [ ] **Step 3: Vercel Production dağıtımını gerçekleştir**
  - Run: `npx vercel --prod --yes`
  - Production URL'sinde sekmelerin çalıştığını doğrula.
