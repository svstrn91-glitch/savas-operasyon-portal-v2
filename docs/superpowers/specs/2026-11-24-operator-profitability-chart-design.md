# Tasarım Dokümanı: Operatör Kârlılık Dağılımı Grafiği

**Tarih:** 2026-11-24  
**Kapsam:** Küçük Değişiklik (Dashboard Görselleştirme)  
**Durum:** Onaylandı (Seçenek 1)

---

## 1. Amaç & Gerekçe
Operasyon yöneticilerinin ve kullanıcıların, personelin sadece tamamladığı sevkiyat adedini değil, şirkete sağladığı net kâr tutarlarını da tek bakışta görerek kârlılık performansını analiz edebilmesi.

## 2. Hedefler & Kapsam
- **Hedef:** Dashboard'daki grafikler alanına "Operatör Kârlılık Dağılımı" başlıklı yeni bir kart eklemek.
- **Kapsam İçi:**
  - Operatörleri sağladıkları net kâr tutarına göre (`b.kar - a.kar`) azalan sırada dizmek.
  - İlk 8 operatörü dikey çubuk grafikte (Bar Chart) finansal kâr göstergesi olarak zümrüt yeşili (`#10B981` / emerald) tonlarında göstermek.
  - Tooltip'te toplam net kârı ve sevkiyat başına düşen ortalama kârı formatlı (₺, TL) olarak göstermek.
  - Y ekseni formatını milyon/bin TL cinsinden okunaklı kılmak (`₺1.2M`, `₺500K`).
  - Açık ve koyu tema (dark/light mode) uyumluluğu.
  - Grid düzenini 2x2 veya dengeli kolon yapısına ayarlamak.
- **Kapsam Dışı:** Veritabanı şema değişikliği veya yeni API uç noktası oluşturulması (mevcut `personnelData` kullanılacaktır).

## 3. Yaklaşımlar (Değerlendirilen Alternatifler)
1. **Seçenek 1 (Seçilen):** "Operatör Sevkiyat Dağılımı" kartının yanına bağımsız "Operatör Kârlılık Dağılımı" kartı ekleme. Adet ve kârı yan yana kıyaslama imkanı sunar.
2. **Seçenek 2:** Tek kart içinde Tab/Toggle ile adet ve kâr arasında geçiş yapma.

## 4. Teknik Detaylar
- **Dosya:** `src/components/ChartsSection.tsx`
- **Veri Kaynağı:** `personnelData` (`{ name: string; count: number; satis: number; kar: number }[]`)
- **Grid Düzeni:**
  - 1. Satır: 2026 Aylık Ciro ve Kârlılık Trendi (Tam veya 12 kolon)
  - 2. Satır: Operatör Sevkiyat Dağılımı (6 kolon) + Operatör Kârlılık Dağılımı (6 kolon)
  - 3. Satır: En Çok Sevkiyat Yapılan Müşteriler (6 kolon) + En Yoğun Güzergahlar (6 kolon)
