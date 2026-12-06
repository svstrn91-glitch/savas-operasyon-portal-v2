# Kurumsal Yönetim Özeti (Aylık Faaliyet Raporu PDF) Tasarım Belgesi

**Hedef:** Seçilen ayın (veya tüm yılın) kilit finansal KPI'larını, en kârlı rotalarını, müşteri hacmini ve personel başarı sıralamasını içeren 1-2 sayfalık kurumsal A4 renkli PDF faaliyet raporu çıktısı sunmak.

## 1. Mimari & Yaklaşım
* **Seçilen Yaklaşım:** Kurumsal Önizleme Modalı + CSS Paged Media `@media print` Vektörel PDF Çıktısı (Yaklaşım 1).
* **Neden Bu Yaklaşım:**
  - Türkçe karakterler (`ğ, ş, ı, İ, ö, ü, ç`) %100 vektörel netlikte ve bozulmadan basılır.
  - Harici 5MB+ boyutlu ağır PDF kütüphanelerine ihtiyaç duymaz, Next.js / Turbopack derlemesini şişirmez.
  - Kullanıcı yazdırmadan veya PDF kaydetmeden önce raporu ekranda canlı görebilir, ay/dönem filtresine göre anında güncellenir.
  - A4 sayfa sınırları (`page-break-after: always; min-height: 297mm; width: 210mm;`) ile tam 2 sayfa olarak düzenlenir.

## 2. Rapor İçeriği & Sayfa Düzeni

### Sayfa 1: Yönetici & Finansal Performans Özeti
* **Kurumsal Üst Bant:** SALKE LOJİSTİK kurumsal logosu, seçilen dönem (Örn: *KASIM 2026 Faaliyet Raporu*), raporlama tarihi ve "Gizli & Şirket İçi" ibaresi.
* **Finansal KPI Kartları (4'lü Grid):**
  1. Toplam Ciro (Satış)
  2. Taşıma Maliyeti (Alış)
  3. Net Operasyonel Kâr
  4. Ortalama Kâr Marjı (%) & Sevkiyat Adedi
* **Filo ve Fatura Durumu:** Fatura Kesilebilir araç adedi & tutarı, Yoldaki araçlar, Teslim Edilen araçlar.
* **Personel Başarı Tablosu:** Seçilen ayda en yüksek kâr üreten operasyon personelleri sıralaması (Sevkiyat Sayısı, Ciro, Net Kâr, Kâr Katkı Yüzdesi).

### Sayfa 2: Stratejik Rotalar, Müşteriler & Risk Analizi
* **En Kârlı 5 Güzergâh (Rota Analizi):** Çıkış İli ⇄ Varış İli bazında en yüksek kâr ve marj sağlayan rotalar.
* **En Yüksek Hacimli Müşteriler (İlk 5 Firma):** En çok sevkiyat gerçekleştirilen kurumsal müşteriler.
* **Risk & Düşük Marj Analizi:** Zarar eden veya %3 marjın altında kalan riskli sevkiyatların toplamı ve risk uyarısı.
* **Yönetici İmza & Onay Alanı:** Rapor hazırlayan ve onaylayan yönetici kutuları.

## 3. Bileşenler & Arayüz Değişiklikleri
* `src/components/MonthlyReportModal.tsx`: Rapor önizleme, yazdırma ve A4 düzen bileşeni.
* `src/components/Navbar.tsx`: Üst çubuğa "Faaliyet Raporu (PDF)" butonu (`FileText` ikonu).
* `src/app/page.tsx`: Modal durum kontrolü ve aktif filtreli ayın verilerinin rapora aktarılması.
