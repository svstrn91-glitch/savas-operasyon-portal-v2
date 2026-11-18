'use client';

import React, { useState, useEffect } from 'react';
import { Shipment, ShipmentStatus, User, Commissions } from '@/lib/types';
import { calculateProfit, formatCurrency } from '@/lib/utils';
import {
  X,
  Truck,
  Building2,
  Calendar,
  MapPin,
  Receipt,
  User as UserIcon,
  Phone,
  FileCheck,
  TrendingUp,
} from 'lucide-react';

interface ShipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (shipmentData: Partial<Shipment>) => Promise<void>;
  shipmentToEdit: Shipment | null;
  currentUser: User | null;
  personnelList: string[];
  companiesList: string[];
  suppliersList: string[];
  citiesList: string[];
}

export default function ShipmentModal({
  isOpen,
  onClose,
  onSave,
  shipmentToEdit,
  currentUser,
  personnelList,
  companiesList,
  suppliersList,
  citiesList,
}: ShipmentModalProps) {
  const isEditing = Boolean(shipmentToEdit);

  // Form State
  const [tarih, setTarih] = useState('');
  const [personel, setPersonel] = useState('');
  const [firmaIsmi, setFirmaIsmi] = useState('');
  const [alinanIl, setAlinanIl] = useState('İSTANBUL(AVR)');
  const [alinanIlce, setAlinanIlce] = useState('');
  const [teslimIl, setTeslimIl] = useState('İSTANBUL(AVR)');
  const [teslimIlce, setTeslimIlce] = useState('');
  const [yukTipi, setYukTipi] = useState('KOMPLE');
  const [aracTipi, setAracTipi] = useState('TIR');
  const [plaka, setPlaka] = useState('');
  const [surucu, setSurucu] = useState('');
  const [tel, setTel] = useState('');
  const [tedarikci, setTedarikci] = useState('');
  const [irsFaturaDetay, setIrsFaturaDetay] = useState('');
  const [aracDurumu, setAracDurumu] = useState<ShipmentStatus>('FATURA KESİLEBİLİR');

  // Finans State
  const [alis, setAlis] = useState<number>(0);
  const [satis, setSatis] = useState<number>(0);
  const [commissions, setCommissions] = useState<Commissions>({
    ali: 0,
    senol: 0,
    berat: 0,
    cuneyt: 0,
    betul: 0,
    ayten: 0,
    gokhan: 0,
    murat: 0,
  });

  const [activeTab, setActiveTab] = useState<'operasyon' | 'arac' | 'finans'>('operasyon');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [filteredCompanies, setFilteredCompanies] = useState<string[]>([]);
  const [showCompanySuggestions, setShowCompanySuggestions] = useState(false);

  // Initialize Form
  useEffect(() => {
    if (shipmentToEdit) {
      setTarih(shipmentToEdit.tarih || '');
      setPersonel(shipmentToEdit.personel || '');
      setFirmaIsmi(shipmentToEdit.firma_ismi || '');
      setAlinanIl(shipmentToEdit.alinan_il || 'İSTANBUL(AVR)');
      setAlinanIlce(shipmentToEdit.alinan_ilce || '');
      setTeslimIl(shipmentToEdit.teslim_il || 'İSTANBUL(AVR)');
      setTeslimIlce(shipmentToEdit.teslim_ilce || '');
      setYukTipi(shipmentToEdit.yuk_tipi || 'KOMPLE');
      setAracTipi(shipmentToEdit.arac_tipi || 'TIR');
      setPlaka(shipmentToEdit.plaka || '');
      setSurucu(shipmentToEdit.surucu || '');
      setTel(shipmentToEdit.tel || '');
      setTedarikci(shipmentToEdit.tedarikci || '');
      setIrsFaturaDetay(shipmentToEdit.irs_fatura_detay || '');
      setAracDurumu(shipmentToEdit.arac_durumu || 'FATURA KESİLEBİLİR');
      setAlis(shipmentToEdit.alis || 0);
      setSatis(shipmentToEdit.satis || 0);
      setCommissions(
        shipmentToEdit.komisyonlar || {
          ali: 0,
          senol: 0,
          berat: 0,
          cuneyt: 0,
          betul: 0,
          ayten: 0,
          gokhan: 0,
          murat: 0,
        }
      );
    } else {
      // Default new shipment
      setTarih(new Date().toISOString().split('T')[0]);
      setPersonel(currentUser ? currentUser.username.toUpperCase() : 'SAVAŞ');
      setFirmaIsmi('');
      setAlinanIl('İSTANBUL(AVR)');
      setAlinanIlce('');
      setTeslimIl('İSTANBUL(AVR)');
      setTeslimIlce('');
      setYukTipi('KOMPLE');
      setAracTipi('TIR');
      setPlaka('');
      setSurucu('');
      setTel('');
      setTedarikci('');
      setIrsFaturaDetay('');
      setAracDurumu('FATURA KESİLEBİLİR');
      setAlis(0);
      setSatis(0);
      setCommissions({
        ali: 0,
        senol: 0,
        berat: 0,
        cuneyt: 0,
        betul: 0,
        ayten: 0,
        gokhan: 0,
        murat: 0,
      });
    }
    setActiveTab('operasyon');
  }, [shipmentToEdit, currentUser, isOpen]);

  // Company autocomplete filter
  useEffect(() => {
    if (firmaIsmi.trim().length > 1) {
      const q = firmaIsmi.toLowerCase();
      setFilteredCompanies(
        companiesList.filter((c) => c.toLowerCase().includes(q)).slice(0, 8)
      );
    } else {
      setFilteredCompanies([]);
    }
  }, [firmaIsmi, companiesList]);

  // Canlı Kâr ve Marj Hesabı
  const { kar, oran, totalCommissions } = calculateProfit(alis, satis, commissions);
  const brutKar = satis - alis;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firmaIsmi.trim()) {
      alert('Lütfen müşteri firma ismini giriniz.');
      setActiveTab('operasyon');
      return;
    }

    try {
      setIsSubmitting(true);
      await onSave({
        tarih,
        personel: personel.toUpperCase(),
        firma_ismi: firmaIsmi.trim(),
        alinan_il: alinanIl,
        alinan_ilce: alinanIlce,
        teslim_il: teslimIl,
        teslim_ilce: teslimIlce,
        yuk_tipi: yukTipi,
        arac_tipi: aracTipi,
        plaka: plaka.trim(),
        surucu: surucu.trim(),
        tel: tel.trim(),
        tedarikci: tedarikci.trim(),
        irs_fatura_detay: irsFaturaDetay.trim(),
        arac_durumu: aracDurumu,
        alis: Number(alis) || 0,
        satis: Number(satis) || 0,
        kar,
        oran,
        komisyonlar: commissions,
      });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Kaydedilirken hata oluştu.';
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-fadeIn transition-colors">
        {/* Modal Başlığı */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {isEditing ? 'Sevkiyatı Düzenle' : 'Yeni Sevkiyat Ekle'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isEditing ? `Kayıt ID: ${shipmentToEdit?.id}` : '2026 Salke Lojistik Operasyon Listesi'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Menüsü */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 px-5 bg-slate-50/30 dark:bg-slate-800/20">
          <button
            type="button"
            onClick={() => setActiveTab('operasyon')}
            className={`py-2.5 px-4 text-xs font-semibold border-b-2 transition-all flex items-center space-x-1.5 ${
              activeTab === 'operasyon'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>1. Operasyon & Rota</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('arac')}
            className={`py-2.5 px-4 text-xs font-semibold border-b-2 transition-all flex items-center space-x-1.5 ${
              activeTab === 'arac'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>2. Araç & Sürücü</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('finans')}
            className={`py-2.5 px-4 text-xs font-semibold border-b-2 transition-all flex items-center space-x-1.5 ${
              activeTab === 'finans'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>3. Finans & Komisyon</span>
          </button>
        </div>

        {/* Modal Form İçeriği */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* TAB 1: OPERASYON & ROTA */}
          {activeTab === 'operasyon' && (
            <div className="space-y-4 animate-fadeIn">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Tarih */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center">
                    <Calendar className="w-3.5 h-3.5 mr-1 text-slate-400" /> Sevkiyat Tarihi
                  </label>
                  <input
                    type="date"
                    required
                    value={tarih}
                    onChange={(e) => setTarih(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Personel (Operatör) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center">
                    <UserIcon className="w-3.5 h-3.5 mr-1 text-slate-400" /> Operasyon Personeli
                  </label>
                  <select
                    value={personel}
                    onChange={(e) => setPersonel(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                  >
                    {personnelList.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Müşteri Firma İsmi (Otomatik Tamamlamalı) */}
              <div className="relative">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center">
                  <Building2 className="w-3.5 h-3.5 mr-1 text-blue-500" /> Müşteri Firma İsmi *
                </label>
                <input
                  type="text"
                  required
                  value={firmaIsmi}
                  onChange={(e) => {
                    setFirmaIsmi(e.target.value);
                    setShowCompanySuggestions(true);
                  }}
                  onFocus={() => setShowCompanySuggestions(true)}
                  placeholder="Firma adını yazmaya başlayın..."
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />

                {/* Öneri Listesi */}
                {showCompanySuggestions && filteredCompanies.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-30 max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
                    {filteredCompanies.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setFirmaIsmi(c);
                          setShowCompanySuggestions(false);
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs hover:bg-blue-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium transition-colors"
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Güzergah: Alınan İl/İlçe ve Teslim İl/İlçe */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-3.5 bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
                {/* Çıkış */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center">
                    <MapPin className="w-3 h-3 mr-1 inline" /> Çıkış Noktası (Alınan)
                  </span>
                  <div>
                    <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">İl</label>
                    <select
                      value={alinanIl}
                      onChange={(e) => setAlinanIl(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                    >
                      {citiesList.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">İlçe / Bölge</label>
                    <input
                      type="text"
                      value={alinanIlce}
                      onChange={(e) => setAlinanIlce(e.target.value)}
                      placeholder="Örn: Beylikdüzü, Hadımköy"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>

                {/* Varış */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center">
                    <MapPin className="w-3 h-3 mr-1 inline" /> Varış Noktası (Teslim)
                  </span>
                  <div>
                    <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">İl</label>
                    <select
                      value={teslimIl}
                      onChange={(e) => setTeslimIl(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                    >
                      {citiesList.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">İlçe / Bölge</label>
                    <input
                      type="text"
                      value={teslimIlce}
                      onChange={(e) => setTeslimIlce(e.target.value)}
                      placeholder="Örn: Kazan, Torbalı"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>

              {/* Yük & Araç Tipi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Yük Tipi
                  </label>
                  <select
                    value={yukTipi}
                    onChange={(e) => setYukTipi(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="KOMPLE">KOMPLE (FTL)</option>
                    <option value="PARSİYEL">PARSİYEL (LTL)</option>
                    <option value="AMBAR">AMBAR</option>
                    <option value="DEPOLAMA">DEPOLAMA</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Araç Tipi
                  </label>
                  <select
                    value={aracTipi}
                    onChange={(e) => setAracTipi(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="TIR">TIR</option>
                    <option value="KAMYON">KAMYON</option>
                    <option value="KAMYONET">KAMYONET</option>
                    <option value="SALKE ÖZMAL">SALKE ÖZMAL</option>
                    <option value="ÖZMAL TIR">ÖZMAL TIR</option>
                    <option value="40 DC">40 DC (Konteyner)</option>
                    <option value="PANELVAN">PANELVAN</option>
                    <option value="ORTABOY">ORTABOY</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ARAÇ & SÜRÜCÜ & STATÜ */}
          {activeTab === 'arac' && (
            <div className="space-y-4 animate-fadeIn">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {/* Plaka */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Araç Plakası
                  </label>
                  <input
                    type="text"
                    value={plaka}
                    onChange={(e) => setPlaka(e.target.value)}
                    placeholder="Örn: 34 FRS 097"
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white uppercase font-mono font-semibold"
                  />
                </div>

                {/* Sürücü */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Sürücü Adı Soyadı
                  </label>
                  <input
                    type="text"
                    value={surucu}
                    onChange={(e) => setSurucu(e.target.value)}
                    placeholder="Örn: Kadir Can"
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                {/* Telefon */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center">
                    <Phone className="w-3.5 h-3.5 mr-1 text-slate-400" /> Sürücü Telefonu
                  </label>
                  <input
                    type="text"
                    value={tel}
                    onChange={(e) => setTel(e.target.value)}
                    placeholder="053X XXX XX XX"
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Tedarikçi / Alt Taşeron */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tedarikçi (Nakliyeci / Taşeron)
                  </label>
                  <input
                    type="text"
                    list="suppliersListDatalist"
                    value={tedarikci}
                    onChange={(e) => setTedarikci(e.target.value)}
                    placeholder="Örn: Hüsamettin Göl, Şenol Abi"
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                  <datalist id="suppliersListDatalist">
                    {suppliersList.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>

                {/* Araç Durumu (Statü) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center">
                    <FileCheck className="w-3.5 h-3.5 mr-1 text-emerald-500" /> Sevkiyat Durumu
                  </label>
                  <select
                    value={aracDurumu}
                    onChange={(e) => setAracDurumu(e.target.value as ShipmentStatus)}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  >
                    <option value="FATURA KESİLEBİLİR">FATURA KESİLEBİLİR</option>
                    <option value="YOLDA">YOLDA</option>
                    <option value="TESLİM EDİLDİ">TESLİM EDİLDİ</option>
                    <option value="YÜKLEME YERİNDE">YÜKLEME YERİNDE</option>
                    <option value="BEKLESİN FATURASI">BEKLESİN FATURASI</option>
                  </select>
                </div>
              </div>

              {/* İrsaliye & Fatura Detayı */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  İrsaliye ve Fatura Detay Notu
                </label>
                <textarea
                  rows={2}
                  value={irsFaturaDetay}
                  onChange={(e) => setIrsFaturaDetay(e.target.value)}
                  placeholder="İrsaliye no, fatura açıklamaları, özel talimatlar..."
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          )}

          {/* TAB 3: FİNANS & KOMİSYONLAR */}
          {activeTab === 'finans' && (
            <div className="space-y-4 animate-fadeIn">
              {/* Alış & Satış Tutarları */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Alış Fiyatı (Maliyet TL) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={alis || ''}
                    onChange={(e) => setAlis(parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 text-base font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Taşıyıcıya veya tedarikçiye ödenecek tutar</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Satış Fiyatı (Ciro TL) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={satis || ''}
                    onChange={(e) => setSatis(parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 text-base font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Müşteriye fatura edilecek toplam bedel</p>
                </div>
              </div>

              {/* Komisyon Dağılımı (U - AB Sütunları) */}
              <div className="p-3.5 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center">
                    Komisyon / Ek Masraf Dağılımı
                  </span>
                  <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    Toplam Komisyon: {formatCurrency(totalCommissions)}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {(['ali', 'senol', 'berat', 'cuneyt', 'betul', 'ayten', 'gokhan', 'murat'] as (keyof Commissions)[]).map((name) => (
                    <div key={name}>
                      <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-0.5">
                        {name}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={commissions[name] || ''}
                        onChange={(e) =>
                          setCommissions({
                            ...commissions,
                            [name]: parseFloat(e.target.value) || 0,
                          })
                        }
                        placeholder="0"
                        className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Canlı Kâr ve Marj Özeti Kartı */}
              <div className="p-4 bg-gradient-to-r from-emerald-500/10 via-blue-500/10 to-indigo-500/10 border border-emerald-500/20 rounded-xl flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Brüt Kâr:</span>
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {formatCurrency(brutKar)}
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center justify-end">
                    <TrendingUp className="w-3.5 h-3.5 mr-1 text-emerald-500" /> Net Kâr (Komisyon Sonrası):
                  </span>
                  <div className={`text-xl font-bold ${kar >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {formatCurrency(kar)}
                    <span className="text-xs font-semibold ml-2 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                      %{(oran * 100).toFixed(1)} Marj
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Modal Alt Aksiyon Barı */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="text-xs text-slate-400">
              * İşaretli alanlar zorunludur.
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs sm:text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Vazgeç
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-md shadow-blue-500/20 disabled:opacity-50 transition-all flex items-center space-x-1.5"
              >
                <span>{isEditing ? 'Değişiklikleri Kaydet' : 'Sevkiyatı Kaydet'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
