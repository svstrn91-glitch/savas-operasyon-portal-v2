# Kurumsal Aylık Faaliyet Raporu PDF Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Seçilen dönemin (veya tüm yılın) operasyonel KPI'larını, rota kârlılıklarını, müşteri hacimlerini ve personel sıralamasını içeren 2 sayfalık kurumsal A4 renkli PDF faaliyet raporu çıktısı ve önizleme ekranı sağlamak.

**Architecture:** Kurumsal Önizleme Modalı (`MonthlyReportModal.tsx`) içinde A4 ölçülerinde (`210mm x 297mm`) iki sayfalık renkli rapor kartı oluşturulur. CSS `@media print` ve `@page { size: A4 portrait; margin: 10mm; }` kurallarıyla `window.print()` tetiklendiğinde tarayıcı arayüzü gizlenip sadece rapor sayfası %100 vektörel netlikte ve Türkçe karakter desteğiyle PDF'e yazdırılır.

**Tech Stack:** Next.js 16 (App Router), React 19, Tailwind CSS, Lucide React Icons.

**Spec:** `docs/superpowers/specs/2026-11-24-monthly-report-pdf-design.md`

## Global Constraints
- Türkçe karakter desteği (`ğ, ş, ı, İ, ö, ü, ç`) hiçbir bozulma olmadan vektörel basılmalıdır.
- Sayfa 1 ve Sayfa 2 `page-break-after: always` kuralı ile net 2 sayfa A4 olarak sınırlandırılmalıdır.
- Salke kurumsal kimliğine uygun lacivert-mavi (`#1E3A8A`, `#2563EB`) ve zümrüt yeşili kâr tonları kullanılmalıdır.

---

### Task 1: Create `MonthlyReportModal.tsx` Component

**Files:**
- Create: `src/components/MonthlyReportModal.tsx`

**Interfaces:**
- Consumes:
  ```typescript
  interface MonthlyReportModalProps {
    isOpen: boolean;
    onClose: () => void;
    selectedMonthName: string; // Örn: 'KASIM 2026' veya 'TÜM YIL 2026'
    shipments: Shipment[];
    stats: DashboardStats;
    personnelData: Array<{ name: string; count: number; satis: number; kar: number }>;
    topRoutes: Array<{ route: string; count: number }>;
    topCompanies: Array<{ name: string; count: number }>;
  }
  ```
- Produces:
  A modal displaying a 2-page A4 corporate report with Print/Save PDF action button.

- [ ] **Step 1: Implement `MonthlyReportModal.tsx` with Page 1 and Page 2 layout and print styles**
- [ ] **Step 2: Add `@media print` CSS block ensuring exact A4 sizing and hiding background modals during print**
- [ ] **Step 3: Verify TypeScript compilation**

---

### Task 2: Integrate Report Button in `Navbar.tsx`

**Files:**
- Modify: `src/components/Navbar.tsx`

**Interfaces:**
- Consumes: `onOpenReportModal?: () => void` in `NavbarProps`
- Produces: A new action button with `FileText` icon titled "Faaliyet Raporu (PDF)" in the desktop and mobile header.

- [ ] **Step 1: Add `onOpenReportModal?: () => void;` to `NavbarProps`**
- [ ] **Step 2: Insert the "Faaliyet Raporu" button in `Navbar.tsx` adjacent to the "Excel İndir" button**
- [ ] **Step 3: Verify TypeScript compilation**

---

### Task 3: Wire State and Data in `src/app/page.tsx`

**Files:**
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `MonthlyReportModal` from `@/components/MonthlyReportModal`
- Produces: State `isReportModalOpen`, month label resolver, and renders `<MonthlyReportModal />` passing filtered shipments and stats.

- [ ] **Step 1: Import `MonthlyReportModal` in `src/app/page.tsx`**
- [ ] **Step 2: Add state `const [isReportModalOpen, setIsReportModalOpen] = useState(false);`**
- [ ] **Step 3: Calculate `selectedMonthLabel` based on `filters.ay`**
- [ ] **Step 4: Pass `onOpenReportModal={() => setIsReportModalOpen(true)}` to `Navbar`**
- [ ] **Step 5: Render `<MonthlyReportModal ... />` passing active stats, personnel, routes, and shipments**
- [ ] **Step 6: Run `npm run build` to verify clean compilation**

---

### Task 4: Deployment & Verification

- [ ] **Step 1: Run `npm run build`**
- [ ] **Step 2: Commit changes to Git and push to GitHub**
- [ ] **Step 3: Deploy to Vercel Production via `npx vercel --prod --yes`**
- [ ] **Step 4: Verify the report on the live portal**
