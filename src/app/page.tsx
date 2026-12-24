'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import {
  Shipment,
  ShipmentStatus,
  User,
  FilterState,
  DashboardStats,
  DriverDocument,
  MonthlyStatPoint,
  PreviousMonthStats,
  SilentCustomersSummary,
} from '@/lib/types';
import {
  LayoutDashboard,
  Calendar,
  ChevronDown,
  UserCheck,
  Building2,
  X,
  RotateCcw,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import FilterBar from '@/components/FilterBar';
import KpiCards from '@/components/KpiCards';
import DailyPulseSection from '@/components/DailyPulseSection';
import SilentCustomersCard from '@/components/SilentCustomersCard';
import ChartsSection from '@/components/ChartsSection';
import ShipmentTable from '@/components/ShipmentTable';
import ShipmentCrmBoard from '@/components/ShipmentCrmBoard';
import ShipmentModal from '@/components/ShipmentModal';
import ShipmentDetailModal from '@/components/ShipmentDetailModal';
import DriverDocumentsModal from '@/components/DriverDocumentsModal';
import SupabaseModal from '@/components/SupabaseModal';
import SyncWebhookModal from '@/components/SyncWebhookModal';
import TelegramModal from '@/components/TelegramModal';
import MonthlyReportModal from '@/components/MonthlyReportModal';
import VehicleFormatterModal from '@/components/VehicleFormatterModal';
import { savePlateEntry, buildPlateDocumentsMap, normalizePlate } from '@/lib/documents';
import {
  getCanonicalPersonnelName,
  getIstanbulDateString,
  getIstanbulWeekStartDateString,
  normalizePersonnel,
} from '@/lib/utils';

interface PortalMetadata {
  personnel: string[];
  companies: string[];
  cities: string[];
  suppliers: string[];
}

const THEME_CHANGE_EVENT = 'salke-theme-change';

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onChange = () => callback();
  window.addEventListener('storage', onChange);
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
  };
}

function getThemeSnapshot(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem('salke_theme');
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function getServerThemeSnapshot(): 'light' | 'dark' {
  return 'dark';
}

export default function DashboardPage() {
  const router = useRouter();

  // Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);

  // Theme State (React 19 useSyncExternalStore - SSR safe & no cascading effect renders)
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Supabase State
  const [isSupabaseConnected, setIsSupabaseConnected] = useState(false);
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);

  // Sheets Sync State
  const [isSyncingSheets, setIsSyncingSheets] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [isWebhookModalOpen, setIsWebhookModalOpen] = useState(false);
  const [isTelegramModalOpen, setIsTelegramModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isVehicleFormatterOpen, setIsVehicleFormatterOpen] = useState(false);
  const [syncToast, setSyncToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Data State - Yalnızca kimlik doğrulandıktan sonra API'den yüklenir
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [serverMonthlyData, setServerMonthlyData] = useState<MonthlyStatPoint[] | null>(null);
  const [silentCustomers, setSilentCustomers] = useState<SilentCustomersSummary | null>(null);
  const [serverPlateDocuments, setServerPlateDocuments] = useState<Record<string, DriverDocument[]>>({});
  const [portalMetadata, setPortalMetadata] = useState<PortalMetadata>({
    personnel: [],
    companies: [],
    cities: [],
    suppliers: [],
  });

  // Merkezi plaka-evrak haritası (tüm yıl veritabanı evrakları + mevcut sevkiyatlar)
  const plateDocumentsMap = useMemo(() => {
    const map = buildPlateDocumentsMap(shipments);
    for (const [normPlate, docs] of Object.entries(serverPlateDocuments)) {
      const existing = map.get(normPlate) || [];
      const combined = new Map<string, DriverDocument>();
      for (const d of docs) combined.set(d.id, d);
      for (const d of existing) combined.set(d.id, d);
      if (combined.size > 0) {
        map.set(normPlate, Array.from(combined.values()));
      }
    }
    return map;
  }, [shipments, serverPlateDocuments]);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Filter State
  const [filters, setFilters] = useState<FilterState>({
    ay: '12',
    personel: 'TÜMÜ',
    firma: 'TÜMÜ',
    durum: 'TÜMÜ',
    tarihAraligi: 'all',
    startDate: '',
    endDate: '',
    alinanIl: 'TÜMÜ',
    teslimIl: 'TÜMÜ',
    aracTipi: 'TÜMÜ',
    yukTipi: 'TÜMÜ',
    searchQuery: '',
  });

  // Active Tab: 'dashboard' | 'shipments'
  const [activeTab, setActiveTab] = useState<'dashboard' | 'shipments'>('dashboard');
  const [shipmentsView, setShipmentsView] = useState<'table' | 'crm'>('table');

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [shipmentToEdit, setShipmentToEdit] = useState<Shipment | null>(null);
  const [selectedShipmentDetail, setSelectedShipmentDetail] = useState<Shipment | null>(null);
  const [selectedShipmentForDocs, setSelectedShipmentForDocs] = useState<Shipment | null>(null);

  // 1. Check Auth Session
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
          // If operator, default filter to their canonical name
          if (data.user.role === 'operator') {
            setFilters((prev) => ({
              ...prev,
              personel: getCanonicalPersonnelName(data.user),
            }));
          }
        } else {
          router.push('/login');
        }
      } catch {
        router.push('/login');
      } finally {
        setIsAuthChecking(false);
      }
    }
    checkAuth();
  }, [router]);

  // 2. Load authenticated metadata, server Supabase connection status & 12-month trend
  const fetchStats = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filters.ay && filters.ay !== 'all' && filters.ay !== 'ALL' && filters.ay !== 'TÜMÜ') {
        params.set('ay', filters.ay);
      }
      if (filters.personel && filters.personel !== 'TÜMÜ') {
        params.set('personel', filters.personel);
      }
      if (filters.firma && filters.firma !== 'TÜMÜ') {
        params.set('firma', filters.firma);
      }
      const queryStr = params.toString();
      const res = await fetch(`/api/stats${queryStr ? `?${queryStr}` : ''}`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data.supabaseConfigured === 'boolean') {
        setIsSupabaseConnected(data.supabaseConfigured);
      }
      if (Array.isArray(data.monthlyData)) {
        setServerMonthlyData(data.monthlyData);
      }
      if (data.silentCustomers !== undefined) {
        setSilentCustomers((data.silentCustomers as SilentCustomersSummary | null) ?? null);
      }
      if (data.plateDocuments && typeof data.plateDocuments === 'object') {
        setServerPlateDocuments(data.plateDocuments as Record<string, DriverDocument[]>);
      }
      if (data.metadata) {
        setPortalMetadata({
          personnel: Array.isArray(data.metadata.personnel) ? data.metadata.personnel : [],
          companies: Array.isArray(data.metadata.companies) ? data.metadata.companies : [],
          cities: Array.isArray(data.metadata.cities) ? data.metadata.cities : [],
          suppliers: Array.isArray(data.metadata.suppliers) ? data.metadata.suppliers : [],
        });
      }
    } catch {
      // Metadata & trend fallback handled dynamically from loaded shipments
    }
  }, [filters.ay, filters.personel, filters.firma]);

  useEffect(() => {
    if (isAuthChecking || !currentUser) return;
    const timeoutId = setTimeout(() => {
      void fetchStats();
    }, 0);
    return () => clearTimeout(timeoutId);
  }, [isAuthChecking, currentUser, fetchStats]);

  // 3. Load Shipments from API
  const lastShipmentsFetchRef = useRef<number>(0);

  const fetchShipments = useCallback(async (targetAy?: string) => {
    lastShipmentsFetchRef.current = Date.now();
    try {
      const ayToFetch = targetAy !== undefined ? targetAy : filters.ay;
      const isAll = !ayToFetch || ayToFetch.toLowerCase() === 'all' || ayToFetch.toUpperCase() === 'TÜMÜ';
      const baseUrl = isAll ? '/api/shipments?limit=15000' : `/api/shipments?ay=${ayToFetch}&limit=2500`;
      const url = `${baseUrl}&_t=${Date.now()}`;

      const res = await fetch(url, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      const data = await res.json();
      if (data.shipments) {
        setShipments(data.shipments);
      }
    } catch (err) {
      console.warn('API error, using initial data:', err);
    }
  }, [filters.ay]);

  useEffect(() => {
    if (isAuthChecking || !currentUser) return;
    const timeoutId = setTimeout(() => {
      void fetchShipments(filters.ay);
    }, 0);
    return () => clearTimeout(timeoutId);
  }, [isAuthChecking, currentUser, filters.ay, fetchShipments]);

  // 4. Canlı Arka Plan Yenilemesi (Visibility Change & Periyodik Kontrol — CPU dostu)
  useEffect(() => {
    if (isAuthChecking || !currentUser) return;

    const MIN_REFRESH_GAP_MS = 3 * 60 * 1000;

    // Sayfa tekrar aktif olduğunda son yenilemeden en az 3 dk geçtiyse sessizce kontrol et
    const handleVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastShipmentsFetchRef.current >= MIN_REFRESH_GAP_MS
      ) {
        void fetchShipments(filters.ay);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Her 15 dakikada bir sessiz arka plan kontrolü
    const intervalId = setInterval(() => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastShipmentsFetchRef.current >= MIN_REFRESH_GAP_MS
      ) {
        void fetchShipments(filters.ay);
      }
    }, 15 * 60 * 1000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearInterval(intervalId);
    };
  }, [isAuthChecking, currentUser, filters.ay, fetchShipments]);

  // 4. Filter Logic
  const filteredShipments = useMemo(() => {
    return shipments.filter((s) => {
      // Dönem / Ay filtresi
      if (filters.ay && filters.ay !== 'all' && filters.ay !== 'ALL' && filters.ay !== 'TÜMÜ') {
        if (String(s.ay) !== String(filters.ay)) return false;
      }

      // Personel filter
      if (filters.personel && filters.personel !== 'TÜMÜ') {
        if (normalizePersonnel(s.personel) !== normalizePersonnel(filters.personel)) return false;
      }

      // Firma filter
      if (filters.firma && filters.firma !== 'TÜMÜ') {
        if (s.firma_ismi.toLowerCase() !== filters.firma.toLowerCase()) return false;
      }

      // Durum filter
      if (filters.durum && filters.durum !== 'TÜMÜ') {
        if (s.arac_durumu !== filters.durum) return false;
      }

      // Alınan İl filter
      if (filters.alinanIl && filters.alinanIl !== 'TÜMÜ') {
        if (s.alinan_il !== filters.alinanIl) return false;
      }

      // Teslim İl filter
      if (filters.teslimIl && filters.teslimIl !== 'TÜMÜ') {
        if (s.teslim_il !== filters.teslimIl) return false;
      }

      // Araç Tipi filter
      if (filters.aracTipi && filters.aracTipi !== 'TÜMÜ') {
        if (s.arac_tipi !== filters.aracTipi) return false;
      }

      // Yük Tipi filter
      if (filters.yukTipi && filters.yukTipi !== 'TÜMÜ') {
        if (s.yuk_tipi !== filters.yukTipi) return false;
      }

      // Tarih Aralığı filter (Europe/Istanbul saat dilimi)
      if (filters.tarihAraligi === 'today') {
        const today = getIstanbulDateString();
        if (s.tarih !== today) return false;
      } else if (filters.tarihAraligi === 'week') {
        const mondayStr = getIstanbulWeekStartDateString();
        if (s.tarih < mondayStr) return false;
      } else if (filters.tarihAraligi === 'month') {
        const currentYearMonth = getIstanbulDateString().slice(0, 7);
        if (!s.tarih || !s.tarih.startsWith(currentYearMonth)) return false;
      } else if (filters.tarihAraligi === 'custom') {
        if (filters.startDate && s.tarih < filters.startDate) return false;
        if (filters.endDate && s.tarih > filters.endDate) return false;
      }

      // Canlı Arama
      if (filters.searchQuery) {
        const q = filters.searchQuery.toLowerCase();
        const match =
          (s.id && s.id.toLowerCase().includes(q)) ||
          (s.firma_ismi && s.firma_ismi.toLowerCase().includes(q)) ||
          (s.plaka && s.plaka.toLowerCase().includes(q)) ||
          (s.surucu && s.surucu.toLowerCase().includes(q)) ||
          (s.irs_fatura_detay && s.irs_fatura_detay.toLowerCase().includes(q)) ||
          (s.tedarikci && s.tedarikci.toLowerCase().includes(q));
        if (!match) return false;
      }

      // Zarar / Düşük Marjlı Riskli İşler Filtresi
      if (filters.onlyRisky) {
        const isLoss = (s.kar || 0) < 0;
        const isLowMargin = (s.satis || 0) > 0 && (s.oran || 0) < 0.03;
        if (!isLoss && !isLowMargin) return false;
      }

      return true;
    });
  }, [shipments, filters]);

  // 5. KPI Hesaplamaları (Filtrelenmiş veriye göre)
  const stats: DashboardStats = useMemo(() => {
    let totalAlis = 0;
    let totalSatis = 0;
    let totalKar = 0;
    let faturaKesilebilirCount = 0;
    let faturaKesilebilirTutar = 0;
    let yoldaCount = 0;
    let teslimEdildiCount = 0;

    for (const s of filteredShipments) {
      totalAlis += s.alis || 0;
      totalSatis += s.satis || 0;
      totalKar += s.kar || 0;

      if (s.arac_durumu === 'FATURA KESİLEBİLİR') {
        faturaKesilebilirCount++;
        faturaKesilebilirTutar += s.satis || 0;
      } else if (s.arac_durumu === 'YOLDA') {
        yoldaCount++;
      } else if (s.arac_durumu === 'TESLİM EDİLDİ') {
        teslimEdildiCount++;
      }
    }

    const averageMargin = totalAlis > 0 ? totalKar / totalAlis : 0;

    return {
      totalCount: filteredShipments.length,
      totalAlis,
      totalSatis,
      totalKar,
      averageMargin,
      faturaKesilebilirCount,
      faturaKesilebilirTutar,
      yoldaCount,
      teslimEdildiCount,
    };
  }, [filteredShipments]);

  // 6. Grafik Verileri (12 aylık trend tüm yıl boyunca /api/stats üzerinden beslenir)
  const monthlyData = useMemo(() => {
    if (serverMonthlyData && serverMonthlyData.length === 12) {
      return serverMonthlyData;
    }

    const months = [
      'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
    ];
    const monthStats: MonthlyStatPoint[] = months.map((m, idx) => ({
      month: m,
      monthIndex: idx + 1,
      alis: 0,
      satis: 0,
      kar: 0,
      count: 0,
    }));

    for (const s of shipments) {
      if (filters.personel && filters.personel !== 'TÜMÜ') {
        if (normalizePersonnel(s.personel) !== normalizePersonnel(filters.personel)) continue;
      }
      if (filters.firma && filters.firma !== 'TÜMÜ') {
        if (s.firma_ismi?.toLowerCase() !== filters.firma.toLowerCase()) continue;
      }
      if (s.ay >= 1 && s.ay <= 12) {
        monthStats[s.ay - 1].alis += s.alis || 0;
        monthStats[s.ay - 1].satis += s.satis || 0;
        monthStats[s.ay - 1].kar += s.kar || 0;
        monthStats[s.ay - 1].count++;
      }
    }
    return monthStats;
  }, [serverMonthlyData, shipments, filters.personel, filters.firma]);

  const previousMonthStats: PreviousMonthStats | null = useMemo(() => {
    const ayNum = Number(filters.ay);
    if (!Number.isInteger(ayNum) || ayNum < 2 || ayNum > 12) return null;
    if (!serverMonthlyData || serverMonthlyData.length !== 12) return null;
    const prev = serverMonthlyData[ayNum - 2];
    if (!prev || prev.count <= 0) return null;
    const totalAlis = Number(prev.alis) || 0;
    const totalSatis = Number(prev.satis) || 0;
    const totalKar = Number(prev.kar) || 0;
    return {
      monthLabel: prev.month,
      totalCount: prev.count,
      totalAlis,
      totalSatis,
      totalKar,
      averageMargin: totalAlis > 0 ? totalKar / totalAlis : 0,
    };
  }, [filters.ay, serverMonthlyData]);

  const averageMonthKar = useMemo(() => {
    const activeMonths = monthlyData.filter((m) => m.kar > 0);
    if (activeMonths.length === 0) return 0;
    return activeMonths.reduce((sum, m) => sum + m.kar, 0) / activeMonths.length;
  }, [monthlyData]);

  const personnelData = useMemo(() => {
    const pMap: Record<string, { name: string; count: number; satis: number; kar: number }> = {};
    for (const s of filteredShipments) {
      const p = s.personel || 'DİĞER';
      if (!pMap[p]) {
        pMap[p] = { name: p, count: 0, satis: 0, kar: 0 };
      }
      pMap[p].count++;
      pMap[p].satis += s.satis || 0;
      pMap[p].kar += s.kar || 0;
    }
    return Object.values(pMap).sort((a, b) => b.count - a.count);
  }, [filteredShipments]);

  const topCompanies = useMemo(() => {
    const cMap: Record<string, number> = {};
    for (const s of filteredShipments) {
      if (s.firma_ismi) {
        cMap[s.firma_ismi] = (cMap[s.firma_ismi] || 0) + 1;
      }
    }
    return Object.entries(cMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [filteredShipments]);

  const topCompaniesByProfit = useMemo(() => {
    const cMap: Record<string, { name: string; count: number; alis: number; satis: number; kar: number; oran: number }> = {};
    for (const s of filteredShipments) {
      if (s.firma_ismi) {
        if (!cMap[s.firma_ismi]) {
          cMap[s.firma_ismi] = { name: s.firma_ismi, count: 0, alis: 0, satis: 0, kar: 0, oran: 0 };
        }
        cMap[s.firma_ismi].count++;
        cMap[s.firma_ismi].alis += s.alis || 0;
        cMap[s.firma_ismi].satis += s.satis || 0;
        cMap[s.firma_ismi].kar += s.kar || 0;
      }
    }
    return Object.values(cMap)
      .map((item) => ({
        ...item,
        oran: item.alis > 0 ? item.kar / item.alis : 0,
      }))
      .sort((a, b) => b.kar - a.kar);
  }, [filteredShipments]);

  const topRoutes = useMemo(() => {
    const rMap: Record<string, number> = {};
    for (const s of filteredShipments) {
      if (s.alinan_il && s.teslim_il) {
        const route = `${s.alinan_il} ➔ ${s.teslim_il}`;
        rMap[route] = (rMap[route] || 0) + 1;
      }
    }
    return Object.entries(rMap)
      .map(([route, count]) => ({ route, count }))
      .sort((a, b) => b.count - a.count);
  }, [filteredShipments]);

  const selectedPeriodLabel = useMemo(() => {
    const monthNames: Record<string, string> = {
      '1': 'OCAK 2026 FAALİYET RAPORU',
      '2': 'ŞUBAT 2026 FAALİYET RAPORU',
      '3': 'MART 2026 FAALİYET RAPORU',
      '4': 'NİSAN 2026 FAALİYET RAPORU',
      '5': 'MAYIS 2026 FAALİYET RAPORU',
      '6': 'HAZİRAN 2026 FAALİYET RAPORU',
      '7': 'TEMMUZ 2026 FAALİYET RAPORU',
      '8': 'AĞUSTOS 2026 FAALİYET RAPORU',
      '9': 'EYLÜL 2026 FAALİYET RAPORU',
      '10': 'EKİM 2026 FAALİYET RAPORU',
      '11': 'KASIM 2026 FAALİYET RAPORU',
      '12': 'ARALIK 2026 FAALİYET RAPORU',
      'all': '2026 YILLIK GENEL FAALİYET RAPORU',
    };
    return monthNames[filters.ay] || '2026 FAALİYET RAPORU';
  }, [filters.ay]);

  // Dinamik olarak sevkiyat verileriyle genişleyen Müşteri, Personel, İl ve Tedarikçi Listeleri
  const dynamicPersonnelList = useMemo(() => {
    const set = new Set<string>(portalMetadata.personnel || []);
    for (const s of shipments) {
      if (s.personel && s.personel.trim()) {
        set.add(s.personel.trim().toLocaleUpperCase('tr-TR'));
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [shipments, portalMetadata.personnel]);

  const dynamicCompaniesList = useMemo(() => {
    const set = new Set<string>(portalMetadata.companies || []);
    for (const s of shipments) {
      if (s.firma_ismi && s.firma_ismi.trim()) {
        set.add(s.firma_ismi.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [shipments, portalMetadata.companies]);

  const dynamicCitiesList = useMemo(() => {
    const set = new Set<string>(portalMetadata.cities || []);
    for (const s of shipments) {
      if (s.alinan_il) set.add(s.alinan_il.trim());
      if (s.teslim_il) set.add(s.teslim_il.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [shipments, portalMetadata.cities]);

  const dynamicSuppliersList = useMemo(() => {
    const set = new Set<string>(portalMetadata.suppliers || []);
    for (const s of shipments) {
      if (s.tedarikci && s.tedarikci.trim()) {
        set.add(s.tedarikci.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [shipments, portalMetadata.suppliers]);

  // 7. Paginated Shipments
  const paginatedShipments = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredShipments.slice(start, start + pageSize);
  }, [filteredShipments, currentPage, pageSize]);

  // Handlers
  const handleFilterChange = (newFilters: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setFilters({
      ay: '12',
      personel:
        currentUser?.role === 'operator'
          ? getCanonicalPersonnelName(currentUser, dynamicPersonnelList)
          : 'TÜMÜ',
      firma: 'TÜMÜ',
      durum: 'TÜMÜ',
      tarihAraligi: 'all',
      startDate: '',
      endDate: '',
      alinanIl: 'TÜMÜ',
      teslimIl: 'TÜMÜ',
      aracTipi: 'TÜMÜ',
      yukTipi: 'TÜMÜ',
      searchQuery: '',
      onlyRisky: false,
    });
    setCurrentPage(1);
  };

  const handleSaveShipment = async (shipmentData: Partial<Shipment>) => {
    if (shipmentToEdit) {
      // Update
      const res = await fetch(`/api/shipments/${shipmentToEdit.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(shipmentData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Güncelleme başarısız');

      setShipments((prev) =>
        prev.map((s) => (s.id === shipmentToEdit.id ? { ...s, ...data.shipment } : s))
      );
    } else {
      // Create
      const res = await fetch('/api/shipments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(shipmentData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Kayıt başarısız');

      setShipments((prev) => [data.shipment, ...prev]);
    }
    setShipmentToEdit(null);
    void fetchStats();
  };

  const handleDeleteShipment = async (shipment: Shipment) => {
    const confirmDelete = window.confirm(
      `"${shipment.firma_ismi}" firmasına ait ${shipment.id} nolu sevkiyatı silmek istediğinize emin misiniz?`
    );
    if (!confirmDelete) return;

    try {
      const res = await fetch(`/api/shipments/${shipment.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setShipments((prev) => prev.filter((s) => s.id !== shipment.id));
        void fetchStats();
      } else {
        alert('Silinirken bir hata oluştu.');
      }
    } catch {
      alert('Silinirken bir hata oluştu.');
    }
  };

  const handleStatusChange = async (shipmentId: string, newStatus: ShipmentStatus) => {
    const previousStatus = shipments.find((s) => s.id === shipmentId)?.arac_durumu;
    if (!previousStatus || previousStatus === newStatus) return;

    try {
      // Optimistic update
      setShipments((prev) =>
        prev.map((s) => (s.id === shipmentId ? { ...s, arac_durumu: newStatus } : s))
      );

      const res = await fetch(`/api/shipments/${shipmentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ arac_durumu: newStatus }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'Sevkiyat durumu güncellenemedi.');
      }
    } catch (err) {
      // Rollback optimistic update on error
      setShipments((prev) =>
        prev.map((s) => (s.id === shipmentId ? { ...s, arac_durumu: previousStatus } : s))
      );
      setSyncToast({
        message: `❌ ${err instanceof Error ? err.message : 'Durum güncellenemedi.'}`,
        type: 'error',
      });
      setTimeout(() => setSyncToast(null), 5000);
    }
  };

  const handleSaveDocuments = async (shipmentId: string, documents: DriverDocument[]) => {
    const target = shipments.find((shipment) => shipment.id === shipmentId);
    const targetPlate = target?.plaka;
    const response = await fetch(`/api/shipments/${shipmentId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evraklar: documents, plaka: targetPlate }),
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.error || 'Evraklar veritabanına kaydedilemedi.');
    }

    const normPlate = normalizePlate(targetPlate);
    if (normPlate) {
      setServerPlateDocuments((prev) => ({
        ...prev,
        [normPlate]: documents,
      }));
    }
    setShipments((prev) =>
      prev.map((shipment) =>
        shipment.id === shipmentId || (normPlate && normalizePlate(shipment.plaka) === normPlate)
          ? { ...shipment, evraklar: documents }
          : shipment
      )
    );

    if (selectedShipmentDetail) {
      setSelectedShipmentDetail((prev) => (prev ? { ...prev, evraklar: documents } : null));
    }
    if (selectedShipmentForDocs) {
      setSelectedShipmentForDocs((prev) => (prev ? { ...prev, evraklar: documents } : null));
    }

    if (targetPlate) {
      savePlateEntry(targetPlate, documents, {
        surucu: target?.surucu,
        tel: target?.tel,
      });
    }
  };

  const handleExportExcel = () => {
    const escapeCsvCell = (raw: unknown): string => {
      let str = String(raw ?? '').replace(/\r?\n/g, ' ');
      // Excel formula injection koruması (=, +, -, @, tab ile başlayan hücreleri metne zorla)
      if (/^[=+\-@\t\r]/.test(str)) {
        str = `'${str}`;
      }
      return `"${str.replace(/"/g, '""')}"`;
    };

    // Generate CSV format
    const headers = [
      'ID',
      'Tarih',
      'Personel',
      'Müşteri Firma',
      'Alınan İl',
      'Alınan İlçe',
      'Teslim İl',
      'Teslim İlçe',
      'Yük Tipi',
      'Araç Tipi',
      'Plaka',
      'Sürücü',
      'Telefon',
      'Tedarikçi',
      'İrsaliye ve Fatura Detay',
      'Alış (TL)',
      'Satış (TL)',
      'Net Kâr (TL)',
      'Kâr Marjı (%)',
      'Araç Durumu',
    ];

    const rows = filteredShipments.map((s) => [
      escapeCsvCell(s.id),
      escapeCsvCell(s.tarih),
      escapeCsvCell(s.personel),
      escapeCsvCell(s.firma_ismi),
      escapeCsvCell(s.alinan_il),
      escapeCsvCell(s.alinan_ilce),
      escapeCsvCell(s.teslim_il),
      escapeCsvCell(s.teslim_ilce),
      escapeCsvCell(s.yuk_tipi),
      escapeCsvCell(s.arac_tipi),
      escapeCsvCell(s.plaka),
      escapeCsvCell(s.surucu),
      escapeCsvCell(s.tel),
      escapeCsvCell(s.tedarikci),
      escapeCsvCell(s.irs_fatura_detay),
      s.alis,
      s.satis,
      s.kar,
      escapeCsvCell(`%${(s.oran * 100).toFixed(1)}`),
      escapeCsvCell(s.arac_durumu),
    ]);

    const csvContent =
      '\uFEFF' +
      [headers.map(escapeCsvCell).join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.setAttribute('download', `Salke_Lojistik_Sevkiyatlar_${getIstanbulDateString()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const handleSyncSheets = async () => {
    if (isSyncingSheets) return;
    setIsSyncingSheets(true);
    setSyncToast({
      message: '⏳ Google Sheets (2026 Salke Main List) eşitleniyor...',
      type: 'success',
    });

    try {
      const res = await fetch('/api/sync', { method: 'POST' });
      const data: {
        success?: boolean;
        error?: string;
        totalRows?: number;
        deletedRows?: number;
        durationMs?: number;
      } = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Google Sheets eşitlemesi başarısız oldu.');
      }

      const count = data.totalRows ?? 0;
      const duration = Math.round((data.durationMs ?? 0) / 1000);
      setLastSyncTime(new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
      setSyncToast({
        message: `✅ Google Sheets eşitlendi: ${count} kayıt güncellendi, ${data.deletedRows ?? 0} silinen kayıt portaldan kaldırıldı. (${duration > 0 ? `${duration}s` : 'Tamamlandı'})`,
        type: 'success',
      });
      await Promise.all([fetchShipments(filters.ay), fetchStats()]);
      setTimeout(() => setSyncToast(null), 6000);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Sunucuya ulaşılamadı.';
      setSyncToast({
        message: `❌ Google Sheets eşitleme hatası: ${errorMessage}`,
        type: 'error',
      });
      setTimeout(() => setSyncToast(null), 6000);
    } finally {
      setIsSyncingSheets(false);
    }
  };

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('salke_theme', nextTheme);
    } catch {
      // LocalStorage unavailable
    }
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  };

  if (isAuthChecking || !currentUser) {
    return (
      <div className="min-h-screen bg-[#0b1622] flex items-center justify-center text-[#edf4fa]">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#34ccff] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold tracking-wide text-slate-300">Salke Lojistik Portalı Yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'dark bg-[#0b1622] text-[#edf4fa]' : 'bg-[#f3f6f9] text-[#183650]'} transition-colors`}>
      {/* 1. Üst Navigasyon Çubuğu */}
      <Navbar
        user={currentUser}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenNewShipment={() => {
          setShipmentToEdit(null);
          setIsModalOpen(true);
        }}
        onOpenSupabaseModal={currentUser.role === 'admin' ? () => setIsSupabaseModalOpen(true) : undefined}
        onOpenWebhookModal={currentUser.role === 'admin' ? () => setIsWebhookModalOpen(true) : undefined}
        onOpenTelegramModal={currentUser.role === 'admin' ? () => setIsTelegramModalOpen(true) : undefined}
        onOpenReportModal={() => setIsReportModalOpen(true)}
        onOpenVehicleFormatterModal={() => setIsVehicleFormatterOpen(true)}
        onSyncSheets={currentUser.role === 'admin' ? handleSyncSheets : undefined}
        isSyncing={isSyncingSheets}
        lastSyncTime={lastSyncTime}
        onExportExcel={handleExportExcel}
        onLogout={handleLogout}
        isSupabaseConnected={isSupabaseConnected}
        theme={theme}
        onToggleTheme={toggleTheme}
        totalFilteredCount={filteredShipments.length}
      />

      {/* 2. Ana Dashboard Alanı */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {activeTab === 'dashboard' ? (
          <div className="space-y-6 animate-fadeIn">
            {/* Dashboard Dönem & Hızlı Filtre Kontrol Çubuğu */}
            <div className="bg-white dark:bg-[#112233] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0">
                  <LayoutDashboard className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center">
                    Finansal & Operasyonel Özet
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                    2026 yılı ciro, net kâr ve sevkiyat performans analizleri
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                {/* 1. Dönem / Ay Seçici */}
                <div className="relative min-w-[190px]">
                  <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-indigo-600 dark:text-indigo-400 pointer-events-none" />
                  <select
                    value={filters.ay || '12'}
                    onChange={(e) => handleFilterChange({ ay: e.target.value })}
                    className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl border border-indigo-500/30 bg-indigo-500/10 dark:bg-indigo-500/15 text-indigo-950 dark:text-indigo-200 font-bold focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 appearance-none cursor-pointer transition-all shadow-xs"
                  >
                    <option value="12">Dönem: ARALIK 2026 (Aktif)</option>
                    <option value="11">Dönem: KASIM 2026</option>
                    <option value="10">Dönem: EKİM 2026</option>
                    <option value="9">Dönem: EYLÜL 2026</option>
                    <option value="8">Dönem: AĞUSTOS 2026</option>
                    <option value="7">Dönem: TEMMUZ 2026</option>
                    <option value="6">Dönem: HAZİRAN 2026</option>
                    <option value="5">Dönem: MAYIS 2026</option>
                    <option value="4">Dönem: NİSAN 2026</option>
                    <option value="3">Dönem: MART 2026</option>
                    <option value="2">Dönem: ŞUBAT 2026</option>
                    <option value="1">Dönem: OCAK 2026</option>
                    <option value="all">Dönem: TÜM YIL (Genel Toplam)</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-indigo-600 dark:text-indigo-400 pointer-events-none" />
                </div>

                {/* 2. Personel Filtresi */}
                <div className="relative min-w-[150px]">
                  <UserCheck className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <select
                    value={filters.personel}
                    onChange={(e) => handleFilterChange({ personel: e.target.value })}
                    className={`w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl border appearance-none cursor-pointer transition-all ${
                      filters.personel && filters.personel !== 'TÜMÜ'
                        ? 'border-indigo-500/40 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 font-semibold shadow-xs'
                        : 'border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1622] text-slate-800 dark:text-slate-100 font-medium'
                    } focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20`}
                  >
                    <option value="TÜMÜ">Personel: Tümü</option>
                    {dynamicPersonnelList.map((p) => (
                      <option key={p} value={p}>
                        {p} {normalizePersonnel(currentUser?.username) === normalizePersonnel(p) ? '(Siz)' : ''}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>

                {/* 3. Firma Filtresi */}
                <div className="relative min-w-[190px] max-w-[260px]">
                  <Building2
                    className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                      filters.firma && filters.firma !== 'TÜMÜ'
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-400'
                    }`}
                  />
                  <select
                    value={filters.firma}
                    onChange={(e) => handleFilterChange({ firma: e.target.value })}
                    className={`w-full pl-9 ${
                      filters.firma && filters.firma !== 'TÜMÜ' ? 'pr-12' : 'pr-8'
                    } py-2 text-xs sm:text-sm rounded-xl border appearance-none cursor-pointer transition-all truncate ${
                      filters.firma && filters.firma !== 'TÜMÜ'
                        ? 'border-indigo-500/50 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-200 font-semibold shadow-xs'
                        : 'border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1622] text-slate-800 dark:text-slate-100 font-medium'
                    } focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20`}
                    title={filters.firma && filters.firma !== 'TÜMÜ' ? `Seçili Firma: ${filters.firma}` : 'Müşteri Firma Seçin'}
                  >
                    <option value="TÜMÜ">Firma: Tümü ({dynamicCompaniesList.length})</option>
                    {dynamicCompaniesList.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  {filters.firma && filters.firma !== 'TÜMÜ' && (
                    <button
                      type="button"
                      onClick={() => handleFilterChange({ firma: 'TÜMÜ' })}
                      title="Firma filtresini temizle"
                      className="absolute right-7 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 hover:text-rose-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>

                {/* 4. Filtreleri Sıfırla (Firma veya Personel seçiliyse görünür) */}
                {(filters.firma !== 'TÜMÜ' || (filters.personel !== 'TÜMÜ' && currentUser?.role !== 'operator')) && (
                  <button
                    onClick={handleResetFilters}
                    title="Filtreleri Sıfırla"
                    className="inline-flex items-center space-x-1 px-2.5 py-2 text-xs font-semibold rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Sıfırla</span>
                  </button>
                )}
              </div>
            </div>

            {/* Finansal & Operasyonel KPI Kartları */}
            <KpiCards stats={stats} previousMonthStats={previousMonthStats} />

            {/* Günlük Operasyon Nabzı & Aylık Net Kâr Hedefi */}
            <DailyPulseSection
              selectedAy={filters.ay}
              shipments={filteredShipments}
              previousMonthKar={previousMonthStats?.totalKar ?? 0}
              previousMonthLabel={previousMonthStats?.monthLabel}
              averageMonthKar={averageMonthKar}
              theme={theme}
            />

            {/* Müşteri Kayıp / Sessiz Kalan Önemli Firmalar */}
            <SilentCustomersCard
              summary={silentCustomers}
              onInspectCompany={(companyName) => {
                handleFilterChange({ ay: 'all', firma: companyName });
                setActiveTab('shipments');
              }}
            />

            {/* Görsel Grafikler & Trend Analizi */}
            <ChartsSection
              monthlyData={monthlyData}
              personnelData={personnelData}
              topCompanies={topCompanies}
              topCompaniesByProfit={topCompaniesByProfit}
              topRoutes={topRoutes}
              theme={theme}
            />
          </div>
        ) : (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Sevkiyat görünümü</h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Liste görünümünü koruyabilir veya CRM panosundan iş akışını takip edebilirsiniz.
                </p>
              </div>
              <div className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#112233]">
                <button
                  type="button"
                  onClick={() => setShipmentsView('table')}
                  aria-pressed={shipmentsView === 'table'}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    shipmentsView === 'table'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  Liste
                </button>
                <button
                  type="button"
                  onClick={() => setShipmentsView('crm')}
                  aria-pressed={shipmentsView === 'crm'}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    shipmentsView === 'crm'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  CRM Panosu
                </button>
              </div>
            </div>

            {/* Üst Filtreleme Barı */}
            <FilterBar
              filters={filters}
              onFilterChange={handleFilterChange}
              onResetFilters={handleResetFilters}
              personnelList={dynamicPersonnelList}
              companiesList={dynamicCompaniesList}
              citiesList={dynamicCitiesList}
              currentUser={currentUser}
              totalFilteredCount={filteredShipments.length}
            />

            {shipmentsView === 'crm' ? (
              <ShipmentCrmBoard shipments={filteredShipments} currentUser={currentUser} />
            ) : (
              <ShipmentTable
                shipments={paginatedShipments}
                currentUser={currentUser}
                onEdit={(s) => {
                  setShipmentToEdit(s);
                  setIsModalOpen(true);
                }}
                onManageDocuments={(s) => setSelectedShipmentForDocs(s)}
                onDelete={handleDeleteShipment}
                onViewDetail={(s) => setSelectedShipmentDetail(s)}
                onStatusChange={handleStatusChange}
                currentPage={currentPage}
                pageSize={pageSize}
                totalCount={filteredShipments.length}
                onPageChange={setCurrentPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
                plateDocumentsMap={plateDocumentsMap}
              />
            )}
          </div>
        )}
      </main>

      {/* Modallar */}
      <ShipmentModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setShipmentToEdit(null);
        }}
        onSave={handleSaveShipment}
        shipmentToEdit={shipmentToEdit}
        currentUser={currentUser}
        personnelList={dynamicPersonnelList}
        companiesList={dynamicCompaniesList}
        suppliersList={dynamicSuppliersList}
        citiesList={dynamicCitiesList}
        existingShipments={shipments}
      />

      <ShipmentDetailModal
        shipment={selectedShipmentDetail}
        currentUser={currentUser}
        onClose={() => setSelectedShipmentDetail(null)}
        onEdit={(s) => {
          setSelectedShipmentDetail(null);
          setShipmentToEdit(s);
          setIsModalOpen(true);
        }}
        onManageDocuments={(s) => setSelectedShipmentForDocs(s)}
        plateDocumentsMap={plateDocumentsMap}
      />

      <DriverDocumentsModal
        isOpen={Boolean(selectedShipmentForDocs)}
        onClose={() => setSelectedShipmentForDocs(null)}
        shipment={selectedShipmentForDocs}
        onSaveDocuments={handleSaveDocuments}
        plateDocumentsMap={plateDocumentsMap}
      />

      <SupabaseModal
        isOpen={isSupabaseModalOpen}
        onClose={() => setIsSupabaseModalOpen(false)}
        isSupabaseConnected={isSupabaseConnected}
        onConnectionSuccess={() => {
          setIsSupabaseConnected(true);
          fetchShipments();
        }}
      />

      <SyncWebhookModal
        isOpen={isWebhookModalOpen}
        onClose={() => setIsWebhookModalOpen(false)}
        lastSyncTime={lastSyncTime}
        onSyncCompleted={() => {
          setLastSyncTime(new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
          void fetchShipments(filters.ay);
          void fetchStats();
        }}
        isSyncing={isSyncingSheets}
      />

      <TelegramModal
        isOpen={isTelegramModalOpen}
        onClose={() => setIsTelegramModalOpen(false)}
      />

      <MonthlyReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        selectedPeriodLabel={selectedPeriodLabel}
        selectedCompany={filters.firma && filters.firma !== 'TÜMÜ' ? filters.firma : null}
        selectedPersonnel={filters.personel && filters.personel !== 'TÜMÜ' ? filters.personel : null}
        isAdmin={currentUser.role === 'admin'}
        shipments={filteredShipments}
        stats={stats}
        personnelData={personnelData}
        topCompanies={topCompanies}
      />

      <VehicleFormatterModal
        isOpen={isVehicleFormatterOpen}
        onClose={() => setIsVehicleFormatterOpen(false)}
      />

      {/* Google Sheets Bildirim Toasty */}
      {syncToast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center space-x-2.5 px-4 py-3 rounded-xl shadow-xl border text-sm font-medium transition-all ${
            syncToast.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
              : 'bg-rose-50 dark:bg-rose-950 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-100'
          }`}
        >
          <span>{syncToast.message}</span>
        </div>
      )}
    </div>
  );
}
