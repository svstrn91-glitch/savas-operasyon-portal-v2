# Tasarım Dokümanı: Müşteri Kârlılığı ve Risk/Zarar Erken Uyarı Modülü

**Tarih:** 2026-11-24  
**Kapsam:** Finans & Kârlılık Analizleri (Seçenek 1)  
**Durum:** Onaylandı

---

## 1. Amaç & Gerekçe
Şirkete en çok kâr kazandıran değerli müşterileri tespit etmek, yüksek iş hacmine rağmen düşük kâr bırakan müşterileri analiz etmek ve zarar eden / kritik düşük marjlı sevkiyatları yöneticinin anında fark edip filtreleyebilmesini sağlamak.

## 2. Hedefler & Kapsam
1. **En Yüksek Net Kâr Sağlayan Müşteriler Grafiği:**
   - `page.tsx` içinde `topCompaniesByProfit` verisini hesaplamak (`{ name, count, satis, kar }`).
   - `ChartsSection.tsx` bileşeninde yatay veya dikey çubuk grafik ile ilk 7 kârlı müşteriyi zümrüt yeşili paletle göstermek.
   - Tooltip'te toplam kâr, toplam ciro ve ortalama kâr marjını göstermek.
2. **Zarar / Risk Erken Uyarı Filtresi:**
   - `FilterState` içine `onlyRisky?: boolean` alanı eklemek (`kar < 0` veya `oran < 0.03`).
   - `FilterBar.tsx` bileşenine hızlı toggle butonu eklemek ("⚠️ Zarar / Riskli İşler").
   - `ShipmentTable.tsx` içinde kârı negatif olan veya marjı <%3 olan satırlarda belirgin risk rozeti göstermek.
3. **Kapsam Dışı:**
   - Veritabanı şema değişikliği yapılmayacaktır (mevcut `kar`, `oran`, `alis`, `satis` alanları kullanılır).

## 3. Mimari & Teknik Detaylar
- `src/lib/types.ts`: `FilterState` arayüzüne `onlyRisky?: boolean` eklenir.
- `src/app/page.tsx`:
  - `topCompaniesByProfit` hesaplanır ve `ChartsSection`'a prop olarak aktarılır.
  - `filteredShipments` mantığına `filters.onlyRisky` filtresi entegre edilir.
- `src/components/ChartsSection.tsx`:
  - `topCompaniesByProfit` grafiği eklenir.
  - Grid düzeni: Müşteri Adet (6) + Müşteri Kâr (6) yan yana sunulur.
- `src/components/FilterBar.tsx`: "Zarar / Riskli İşler" toggle butonu eklenir.
- `src/components/ShipmentTable.tsx`: Kâr sütununda kırmızı uyarı rozeti eklenir.
