'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Shipment, DriverDocument } from '@/lib/types';
import {
  getDocumentsForPlate,
  savePlateEntry,
  normalizePlate,
} from '@/lib/documents';
import {
  X,
  FileText,
  Upload,
  Eye,
  Download,
  Trash2,
  Share2,
  FileCheck,
  Sparkles,
  Phone,
  ShieldCheck,
  CheckCircle2,
  File,
  Cloud,
  CloudUpload,
} from 'lucide-react';
import {
  uploadDriverDocument,
  deleteDriverDocumentFromStorage,
  toSecureDocumentUrl,
} from '@/lib/storage';
import { compressDocumentImage } from '@/lib/image-compression';

interface DriverDocumentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  shipment: Shipment | null;
  onSaveDocuments: (shipmentId: string, documents: DriverDocument[]) => Promise<void>;
  plateDocumentsMap?: Map<string, DriverDocument[]>;
}

function getInitialDocuments(
  shipment: Shipment,
  plateDocumentsMap?: Map<string, DriverDocument[]>
): DriverDocument[] {
  const norm = normalizePlate(shipment.plaka);
  if (!norm) return [];
  const globalDocs = plateDocumentsMap?.get(norm) || [];
  const plateDocs = getDocumentsForPlate(shipment.plaka);

  const combinedMap = new Map<string, DriverDocument>();
  for (const d of globalDocs) combinedMap.set(d.id, d);
  for (const d of plateDocs) combinedMap.set(d.id, d);
  return Array.from(combinedMap.values());
}

function stripTransientPreviewUrls(docs: DriverDocument[]): DriverDocument[] {
  return docs.map((doc) => {
    if (!doc.preview_url) return doc;
    const copy = { ...doc };
    delete copy.preview_url;
    return copy;
  });
}

function resolveDocUrl(doc: DriverDocument): string {
  return doc.preview_url || toSecureDocumentUrl(doc.file_url);
}

export default function DriverDocumentsModal(props: DriverDocumentsModalProps) {
  if (!props.isOpen || !props.shipment) return null;
  return (
    <DriverDocumentsModalContent
      key={props.shipment.id}
      shipment={props.shipment}
      onClose={props.onClose}
      onSaveDocuments={props.onSaveDocuments}
      plateDocumentsMap={props.plateDocumentsMap}
    />
  );
}

function DriverDocumentsModalContent({
  onClose,
  shipment,
  onSaveDocuments,
  plateDocumentsMap,
}: {
  onClose: () => void;
  shipment: Shipment;
  onSaveDocuments: (shipmentId: string, documents: DriverDocument[]) => Promise<void>;
  plateDocumentsMap?: Map<string, DriverDocument[]>;
}) {
  // Show cached plate documents immediately (0ms paint), then silently sync with server
  const [documents, setDocuments] = useState<DriverDocument[]>(() =>
    getInitialDocuments(shipment, plateDocumentsMap)
  );
  const [docType, setDocType] = useState<DriverDocument['type']>('ehliyet');
  const [docName, setDocName] = useState('Sürücü Ehliyeti');
  const [selectedFile, setSelectedFile] = useState<{
    file: File;
    objectUrl: string;
    fileType: string;
    fileSize: number;
    fileName: string;
    originalSize: number;
    wasCompressed: boolean;
    savingsPercent: number;
  } | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSyncingDocs, setIsSyncingDocs] = useState(true);
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DriverDocument | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);
  const fileSelectionIdRef = useRef(0);
  const isLoadingDocuments = isSyncingDocs;

  // Revoke selected file object URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  const updateDefaultDocName = (type: DriverDocument['type']) => {
    switch (type) {
      case 'ehliyet':
        setDocName('Sürücü Ehliyeti');
        break;
      case 'ruhsat':
        setDocName('Araç Ruhsatı (Çekici / Dorse)');
        break;
      case 'src':
        setDocName('SRC Belgesi (SRC 3/4)');
        break;
      case 'psikoteknik':
        setDocName('Psikoteknik Değerlendirme Raporu');
        break;
      case 'diger':
        setDocName('K1 Yetki / Taşıma Belgesi');
        break;
    }
  };

  // Modal açıldığında sunucudan güncel plaka evraklarını + toplu imzalı CDN URL'lerini çek (yalnızca shipment.id başına 1 kez)
  useEffect(() => {
    let active = true;
    const plateParam = shipment.plaka
      ? `?plaka=${encodeURIComponent(shipment.plaka)}`
      : '';
    fetch(`/api/shipments/${shipment.id}${plateParam}`, { cache: 'no-store' })
      .then(async (response) => {
        const result: { success?: boolean; documents?: DriverDocument[]; error?: string } =
          await response.json();
        if (!response.ok || !result.success || !Array.isArray(result.documents)) {
          throw new Error(result.error || 'Plaka evrakları yüklenemedi.');
        }
        if (active) {
          setDocuments(result.documents);
          setDocumentsError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setDocumentsError(err instanceof Error ? err.message : 'Plaka evrakları yüklenemedi.');
        }
      })
      .finally(() => {
        if (active) setIsSyncingDocs(false);
      });

    return () => {
      active = false;
    };
  }, [shipment.id, shipment.plaka]);

  const handleTypeChange = (newType: DriverDocument['type']) => {
    setDocType(newType);
    updateDefaultDocName(newType);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isOptimizableImage =
      file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp';
    const maxRawBytes = isOptimizableImage ? 25 * 1024 * 1024 : 10 * 1024 * 1024;

    if (file.size > maxRawBytes) {
      alert(
        isOptimizableImage
          ? 'Görsel dosya boyutu en fazla 25MB olabilir.'
          : 'Dosya boyutu en fazla 10MB olabilir.'
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const selectionId = ++fileSelectionIdRef.current;
    setIsOptimizing(isOptimizableImage && file.size > 350 * 1024);

    try {
      const result = isOptimizableImage
        ? await compressDocumentImage(file)
        : {
            file,
            originalSize: file.size,
            compressedSize: file.size,
            wasCompressed: false,
            savingsPercent: 0,
          };

      if (selectionId !== fileSelectionIdRef.current) {
        return;
      }

      if (result.file.size > 10 * 1024 * 1024) {
        alert('Dosya boyutu optimize edildikten sonra bile 10MB sınırını aşıyor.');
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      const objectUrl = URL.createObjectURL(result.file);
      objectUrlRef.current = objectUrl;
      setSelectedFile({
        file: result.file,
        objectUrl,
        fileType: result.file.type,
        fileSize: result.file.size,
        fileName: result.file.name,
        originalSize: result.originalSize,
        wasCompressed: result.wasCompressed,
        savingsPercent: result.savingsPercent,
      });
    } finally {
      if (selectionId === fileSelectionIdRef.current) {
        setIsOptimizing(false);
      }
    }
  };

  const hasPlate = Boolean(normalizePlate(shipment.plaka));

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPlate || isLoadingDocuments || documentsError) return;
    if (!selectedFile) {
      alert('Lütfen bir evrak dosyası (resim veya PDF) seçin.');
      return;
    }

    setIsUploading(true);
    let uploadedFileUrl: string | null = null;
    let uploadedToSupabase = false;

    try {
      // 1. Buluta (oturum korumalı /api/documents üzerinden özel Supabase Storage) yükle
      const uploadRes = await uploadDriverDocument(
        selectedFile.file,
        shipment.plaka,
        shipment.id
      );
      uploadedFileUrl = uploadRes.url;
      uploadedToSupabase = uploadRes.storage === 'supabase';

      const newDoc: DriverDocument = {
        id: `doc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        type: docType,
        name: docName.trim() || 'Şoför Evrakı',
        file_url: uploadRes.url,
        preview_url: uploadRes.previewUrl,
        file_type: uploadRes.type || selectedFile.fileType,
        file_size: uploadRes.size || selectedFile.fileSize,
        uploaded_at: new Date().toISOString(),
        plaka: shipment.plaka,
      };

      const updatedDocsWithPreviews = [
        newDoc,
        ...documents.filter((doc) => doc.id !== newDoc.id),
      ];
      const persistableDocs = stripTransientPreviewUrls(updatedDocsWithPreviews);

      // Persist the complete list so remote documents are not replaced by the local-only registry.
      await onSaveDocuments(shipment.id, persistableDocs);
      savePlateEntry(shipment.plaka, persistableDocs, {
        surucu: shipment.surucu,
        tel: shipment.tel,
      });
      setDocuments(updatedDocsWithPreviews);
      uploadedFileUrl = null;

      // Formu temizle
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';

      const savingsNote = selectedFile.wasCompressed
        ? ` (%${selectedFile.savingsPercent} boyut tasarrufu)`
        : '';

      const storageTypeLabel =
        uploadRes.storage === 'supabase'
          ? '☁️ Bulut Depolamaya yüklendi (Tüm cihazlardan erişilebilir)'
          : 'Yerel olarak kaydedildi';

      setSuccessToast(
        `✅ "${newDoc.name}"${savingsNote} ${storageTypeLabel} ve ${shipment.plaka} plakasına bağlandı!`
      );
      setTimeout(() => setSuccessToast(null), 4500);
    } catch (err) {
      console.error('Evrak yükleme hatası:', err);
      if (uploadedFileUrl && uploadedToSupabase) {
        await deleteDriverDocumentFromStorage(uploadedFileUrl);
      }
      alert(err instanceof Error ? `Evrak kaydedilemedi: ${err.message}` : 'Evrak kaydedilirken bir hata oluştu.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDocument = async (docId: string, docName: string) => {
    if (isLoadingDocuments || documentsError) return;
    if (!confirm(`"${docName}" belgesini silmek istediğinize emin misiniz?`)) return;

    const docToDelete = documents.find((doc) => doc.id === docId);
    const updatedWithPreviews = documents.filter((doc) => doc.id !== docId);
    const updated = stripTransientPreviewUrls(updatedWithPreviews);
    try {
      await onSaveDocuments(shipment.id, updated);
    } catch (err) {
      alert(err instanceof Error ? `Evrak silinemedi: ${err.message}` : 'Evrak silinirken bir hata oluştu.');
      return;
    }

    savePlateEntry(shipment.plaka, updated, {
      surucu: shipment.surucu,
      tel: shipment.tel,
    });
    setDocuments(updatedWithPreviews);
    if (docToDelete?.file_url && !(await deleteDriverDocumentFromStorage(docToDelete.file_url))) {
      alert('Evrak kayıtlardan kaldırıldı ancak bulut dosyası silinemedi.');
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getTypeBadge = (type: DriverDocument['type']) => {
    switch (type) {
      case 'ehliyet':
        return {
          label: 'Ehliyet',
          bg: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20',
        };
      case 'ruhsat':
        return {
          label: 'Ruhsat',
          bg: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
        };
      case 'src':
        return {
          label: 'SRC Belgesi',
          bg: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
        };
      case 'psikoteknik':
        return {
          label: 'Psikoteknik',
          bg: 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20',
        };
      default:
        return {
          label: 'Diğer',
          bg: 'bg-slate-500/10 text-slate-700 dark:text-slate-400 border-slate-500/20',
        };
    }
  };

  const handleShareWhatsApp = (doc: DriverDocument) => {
    const text = `🚛 *Salke Lojistik - Şoför Evrakı*\nPlaka: *${shipment.plaka}*\nSürücü: ${shipment.surucu || '-'}\nEvrak: *${doc.name}* (${doc.type.toUpperCase()})\nYükleme Tarihi: ${new Date(doc.uploaded_at).toLocaleDateString('tr-TR')}\n\n🔒 Evrak dosyası KVKK gereği herkese açık bağlantıyla paylaşılmaz; lütfen portaldan indirip ek olarak iletin.`;
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-[#112233] border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Üst Başlık */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-[#183650]/40">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-sky-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <FileCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Şoför Evrakları & Ruhsat Yönetimi
                </h3>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20">
                  {shipment.plaka}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center space-x-2">
                <span>Sürücü: <strong>{shipment.surucu || 'Bilinmiyor'}</strong></span>
                {shipment.tel && (
                  <span className="flex items-center">
                    <Phone className="w-3 h-3 mr-1 text-slate-400" /> {shipment.tel}
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Gövde */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          {/* Akıllı Plaka Hafızası Bilgi Bandı */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-indigo-500/10 via-sky-500/5 to-emerald-500/10 border border-indigo-500/20 flex items-start space-x-3 text-xs">
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-indigo-950 dark:text-indigo-200">
                Otomatik Plaka Arşivi Devrede
              </p>
              <p className="text-slate-600 dark:text-slate-400 mt-0.5 text-[11px] leading-relaxed">
                Bu araca ({shipment.plaka}) yüklediğiniz ehliyet ve ruhsat belgeleri sisteme kalıcı olarak işlenir. Yeni bir sevkiyat açarken bu plaka yazıldığında evraklar ve şoför bilgisi <strong>otomatik olarak yeni kayda aktarılır</strong>.
              </p>
            </div>
          </div>

          {/* Başarı Bildirimi */}
          {successToast && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center space-x-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{successToast}</span>
            </div>
          )}

          {isLoadingDocuments && (
            <p className="text-xs text-slate-500">Plakaya bağlı bulut evrakları yükleniyor...</p>
          )}
          {documentsError && (
            <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">
              Evrak listesi yüklenemedi: {documentsError}. Veri kaybını önlemek için ekleme ve silme işlemleri durduruldu.
            </p>
          )}
          {!hasPlate && (
            <p
              role="alert"
              className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-medium text-amber-800 dark:text-amber-300"
            >
              Bu sevkiyata henüz plaka atanmamış. Evrak yükleyebilmek için önce sevkiyata plaka ekleyin.
            </p>
          )}

          {/* Yeni Evrak Yükleme Formu */}
          <form
            onSubmit={handleAddDocument}
            className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#183650]/50 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center">
                <Upload className="w-3.5 h-3.5 mr-1.5 text-indigo-500" />
                Yeni Evrak Ekle
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                JPG, PNG, PDF · Büyük fotolar HD kalitede optimize edilir
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Evrak Türü */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Evrak Türü
                </label>
                <select
                  value={docType}
                  onChange={(e) => handleTypeChange(e.target.value as DriverDocument['type'])}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#112233] text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:border-indigo-500"
                >
                  <option value="ehliyet">🪪 Sürücü Ehliyeti</option>
                  <option value="ruhsat">📑 Araç Ruhsatı</option>
                  <option value="src">📋 SRC Belgesi</option>
                  <option value="psikoteknik">🩺 Psikoteknik Raporu</option>
                  <option value="diger">📎 Diğer Evrak (K1 vb.)</option>
                </select>
              </div>

              {/* Evrak Başlığı */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Evrak Adı / Açıklama
                </label>
                <input
                  type="text"
                  required
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  placeholder="Örn: Sürücü Ehliyeti Ön Yüz"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#112233] text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Dosya Seçici */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Belge Dosyası (Foto / PDF)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  required
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFileChange}
                  className="w-full px-2 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#112233] text-slate-700 dark:text-slate-300 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-indigo-500/10 file:text-indigo-600 hover:file:bg-indigo-500/20 cursor-pointer"
                />
              </div>
            </div>

            {/* Görsel optimizasyon durumu */}
            {isOptimizing && (
              <div className="flex items-center space-x-2 px-3 py-2 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 text-xs text-indigo-700 dark:text-indigo-300 font-medium">
                <Sparkles className="w-3.5 h-3.5 animate-pulse shrink-0" />
                <span>Görsel HD kalitede optimize ediliyor...</span>
              </div>
            )}

            {/* Seçilen dosya önizleme alanı */}
            {!isOptimizing && selectedFile && (
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 text-xs">
                <div className="flex items-center space-x-2 min-w-0">
                  {selectedFile.fileType.startsWith('image/') ? (
                    <img
                      src={selectedFile.objectUrl}
                      alt="Önizleme"
                      className="w-8 h-8 rounded-lg object-cover border border-indigo-300 dark:border-indigo-700"
                    />
                  ) : (
                    <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  )}
                  <div className="truncate">
                    <p className="font-semibold text-indigo-950 dark:text-indigo-200 truncate">
                      {selectedFile.fileName}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center flex-wrap gap-1.5">
                      {selectedFile.wasCompressed ? (
                        <>
                          <span>
                            {formatFileSize(selectedFile.originalSize)} → {formatFileSize(selectedFile.fileSize)}
                          </span>
                          <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-500/25">
                            -%{selectedFile.savingsPercent} · HD Kalite
                          </span>
                        </>
                      ) : (
                        <span>{formatFileSize(selectedFile.fileSize)}</span>
                      )}
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!hasPlate || isOptimizing || isUploading || isLoadingDocuments || Boolean(documentsError)}
                  className="px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white shadow-xs transition-colors shrink-0 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed flex items-center space-x-1.5"
                >
                  {isUploading ? (
                    <>
                      <CloudUpload className="w-3.5 h-3.5 animate-bounce" />
                      <span>Buluta Yükleniyor...</span>
                    </>
                  ) : (
                    <span>Evrakı Kaydet</span>
                  )}
                </button>
              </div>
            )}
          </form>

          {/* Kayıtlı Evraklar Listesi */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center">
                <FileCheck className="w-3.5 h-3.5 mr-1.5 text-emerald-500" />
                Kayıtlı Evraklar ({documents.length})
              </h4>
              <span className="text-[11px] text-slate-400">
                Plaka: <strong className="text-slate-700 dark:text-slate-200">{shipment.plaka}</strong>
              </span>
            </div>

            {documents.length === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-[#0b1622]/40 space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 mx-auto flex items-center justify-center">
                  <FileText className="w-6 h-6" />
                </div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Henüz bu araca ait evrak yüklenmemiş
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  Yukarıdaki formu kullanarak şoförden gelen ehliyet veya ruhsat görselini yükleyebilirsiniz.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {documents.map((doc) => {
                  const badge = getTypeBadge(doc.type);
                  const secureUrl = resolveDocUrl(doc);
                  const isImage = doc.file_type?.startsWith('image/') || secureUrl.startsWith('data:image/');
                  const awaitingSignedPreview =
                    isImage && isSyncingDocs && !doc.preview_url && !secureUrl.startsWith('data:');

                  return (
                    <div
                      key={doc.id}
                      className="p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#183650] shadow-xs flex flex-col justify-between space-y-3 hover:border-indigo-500/40 transition-colors"
                    >
                      <div className="flex items-start space-x-3">
                        {/* Küçük Önizleme Thumbnail */}
                        <div
                          onClick={() => setPreviewDoc(doc)}
                          className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 cursor-pointer group relative"
                          title="Büyütmek için tıklayın"
                        >
                          {awaitingSignedPreview ? (
                            <div className="w-full h-full bg-slate-200/70 dark:bg-slate-700/60 animate-pulse" />
                          ) : isImage ? (
                            <img
                              src={secureUrl}
                              alt={doc.name}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                            />
                          ) : (
                            <File className="w-6 h-6 text-indigo-500" />
                          )}
                          <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <Eye className="w-4 h-4" />
                          </div>
                        </div>

                        {/* Evrak Bilgileri */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-1.5 mb-1">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border ${badge.bg}`}
                            >
                              {badge.label}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {formatFileSize(doc.file_size)}
                            </span>
                            {doc.file_url && !doc.file_url.startsWith('data:') && (
                              <span
                                className="inline-flex items-center text-[10px] font-semibold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40 px-1.5 py-0.2 rounded border border-sky-200 dark:border-sky-800"
                                title="Bulut Depolama (Tüm cihazlardan erişilebilir)"
                              >
                                <Cloud className="w-2.5 h-2.5 mr-0.5" /> Bulut
                              </span>
                            )}
                          </div>
                          <h5
                            className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400"
                            onClick={() => setPreviewDoc(doc)}
                            title={doc.name}
                          >
                            {doc.name}
                          </h5>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {new Date(doc.uploaded_at).toLocaleDateString('tr-TR', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </p>
                        </div>
                      </div>

                      {/* Alt Aksiyon Butonları */}
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="inline-flex items-center space-x-1 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-medium transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Görüntüle</span>
                        </button>

                        <div className="flex items-center space-x-1.5">
                          <button
                            type="button"
                            onClick={() => handleShareWhatsApp(doc)}
                            title="WhatsApp İle İlet"
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>

                          <a
                            href={secureUrl}
                            download={`${shipment.plaka}_${doc.name.replace(/\s+/g, '_')}`}
                            title="İndir"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>

                          <button
                            type="button"
                            onClick={() => handleDeleteDocument(doc.id, doc.name)}
                            disabled={isLoadingDocuments || Boolean(documentsError)}
                            title="Sil"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Modal Alt Kısım */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-[#183650]/40">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center">
            <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-500" />
            Evraklar oturum korumalı özel depolamada saklanır.
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>

      {/* Tam Boy Görsel / Belge İnceleme Lightbox Modalı */}
      {previewDoc && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
          <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center">
            <div className="w-full flex items-center justify-between text-white pb-3 px-2">
              <div>
                <h4 className="text-sm font-bold">{previewDoc.name}</h4>
                <p className="text-xs text-slate-300">{shipment.plaka} - {previewDoc.type.toUpperCase()}</p>
              </div>
              <div className="flex items-center space-x-2">
                <a
                  href={resolveDocUrl(previewDoc)}
                  download={`${shipment.plaka}_${previewDoc.name}`}
                  className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-semibold flex items-center space-x-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>İndir</span>
                </a>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="bg-slate-900 rounded-2xl overflow-hidden border border-white/10 max-h-[80vh] flex items-center justify-center">
              {previewDoc.file_type?.startsWith('image/') || previewDoc.file_url.startsWith('data:image/') ? (
                <img
                  src={resolveDocUrl(previewDoc)}
                  alt={previewDoc.name}
                  decoding="async"
                  className="max-h-[80vh] max-w-full object-contain"
                />
              ) : (
                <iframe
                  src={resolveDocUrl(previewDoc)}
                  title={previewDoc.name}
                  className="w-[80vw] max-w-3xl h-[75vh]"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
