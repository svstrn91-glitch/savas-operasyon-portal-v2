import { DriverDocument } from './types';

export interface PlateRegistryEntry {
  plate: string;
  documents: DriverDocument[];
  driver?: string;
  phone?: string;
  updatedAt: string;
}

const STORAGE_KEY = 'salke_plate_documents_registry_v1';

/**
 * Plaka metnini standartlaştırır (büyük harf, boşluksuz).
 * Örn: "34 frs 097" -> "34FRS097"
 */
export function normalizePlate(plate: string | null | undefined): string {
  if (!plate) return '';
  return plate
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9ÇĞİÖŞÜ]/gi, '');
}

/**
 * Plaka hafızasındaki tüm kayıtları döner.
 */
export function getPlateRegistry(): Record<string, PlateRegistryEntry> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) || {};
  } catch (err) {
    console.warn('Plaka evrak hafızası okunamadı:', err);
    return {};
  }
}

/**
 * Belirli bir plakaya ait hafıza kaydını döner.
 */
export function getPlateEntry(plate: string | null | undefined): PlateRegistryEntry | null {
  const norm = normalizePlate(plate);
  if (!norm) return null;
  const registry = getPlateRegistry();
  return registry[norm] || null;
}

/**
 * Belirli bir plakaya ait kayıtlı evrakları döner.
 */
export function getDocumentsForPlate(plate: string | null | undefined): DriverDocument[] {
  const entry = getPlateEntry(plate);
  return entry?.documents || [];
}

/**
 * Verilen plakaya ait geçmiş sevkiyat kayıtlarından evrak ve şoför bilgilerini bulur.
 * Bu sayede farklı bilgisayar veya cihazlardan giriş yapıldığında bile ortak veritabanından
 * otomatik doldurma ve evrak eşleşmesi sağlanır.
 */
export function findPlateInfoFromShipments(
  plate: string | null | undefined,
  shipments?: { plaka?: string; surucu?: string; tel?: string; evraklar?: DriverDocument[] }[]
): { documents: DriverDocument[]; driver: string; phone: string } | null {
  const norm = normalizePlate(plate);
  if (!norm || !shipments || shipments.length === 0) return null;

  for (const s of shipments) {
    if (normalizePlate(s.plaka) === norm) {
      if ((s.evraklar && s.evraklar.length > 0) || s.surucu || s.tel) {
        return {
          documents: s.evraklar || [],
          driver: s.surucu || '',
          phone: s.tel || '',
        };
      }
    }
  }

  return null;
}

/**
 * Bir plakaya ait evrakları ve şoför bilgilerini hafızaya kaydeder.
 */
export function savePlateEntry(
  plate: string,
  documents: DriverDocument[],
  driverInfo?: { surucu?: string; tel?: string }
): void {
  if (typeof window === 'undefined') return;
  const norm = normalizePlate(plate);
  if (!norm) return;

  try {
    const registry = getPlateRegistry();
    const existing = registry[norm];

    registry[norm] = {
      plate: plate.trim().toUpperCase(),
      documents,
      driver: driverInfo?.surucu || existing?.driver || '',
      phone: driverInfo?.tel || existing?.phone || '',
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(registry));
  } catch (err) {
    console.warn('Plaka evrak hafızası kaydedilemedi:', err);
  }
}

/**
 * Bir plakaya tek bir evrak ekler ve güncellenmiş evrak listesini döner.
 */
export function addDocumentToPlate(
  plate: string,
  doc: DriverDocument,
  driverInfo?: { surucu?: string; tel?: string }
): DriverDocument[] {
  const norm = normalizePlate(plate);
  if (!norm) return [];

  const entry = getPlateEntry(plate);
  const existingDocs = entry?.documents || [];

  // Eğer aynı id'li doküman varsa güncelle, yoksa ekle
  const filtered = existingDocs.filter((d) => d.id !== doc.id);
  const updatedDocs = [doc, ...filtered];

  savePlateEntry(plate, updatedDocs, driverInfo);
  return updatedDocs;
}

/**
 * Bir plakadan belirli bir evrakı siler.
 */
export function removeDocumentFromPlate(plate: string, docId: string): DriverDocument[] {
  const norm = normalizePlate(plate);
  if (!norm) return [];

  const entry = getPlateEntry(plate);
  if (!entry) return [];

  const updatedDocs = entry.documents.filter((d) => d.id !== docId);
  savePlateEntry(plate, updatedDocs, { surucu: entry.driver, tel: entry.phone });
  return updatedDocs;
}
