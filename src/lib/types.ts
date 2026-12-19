export type ShipmentStatus =
  | 'FATURA KESİLEBİLİR'
  | 'YOLDA'
  | 'TESLİM EDİLDİ'
  | 'YÜKLEME YERİNDE'
  | 'BEKLESİN FATURASI';

export interface Commissions {
  ali: number;
  senol: number;
  berat: number;
  cuneyt: number;
  betul: number;
  ayten: number;
  gokhan: number;
  murat: number;
}

export interface DriverDocument {
  id: string;
  type: 'ehliyet' | 'ruhsat' | 'src' | 'psikoteknik' | 'diger';
  name: string; // e.g. "Ehliyet Ön Yüz", "Çekici Ruhsatı"
  file_url: string; // Özel depolama yolu veya Base64 Data URL
  preview_url?: string; // Geçici imzalı CDN önizleme bağlantısı (veritabanına yazılmaz)
  file_type?: string; // 'image/jpeg', 'image/png', 'application/pdf', etc.
  file_size?: number; // bytes
  uploaded_at: string;
  uploaded_by?: string;
  plaka?: string;
}

export interface Shipment {
  id: string;
  ay: number;
  tarih: string; // YYYY-MM-DD
  personel: string;
  firma_ismi: string;
  alinan_il: string;
  alinan_ilce: string;
  teslim_il: string;
  teslim_ilce: string;
  yuk_tipi: string;
  arac_tipi: string;
  plaka: string;
  surucu: string;
  tel: string;
  tedarikci: string;
  irs_fatura_detay: string;
  alis: number;
  satis: number;
  kar: number;
  oran: number;
  arac_durumu: ShipmentStatus;
  komisyonlar: Commissions;
  evraklar?: DriverDocument[];
  created_at?: string;
  updated_at?: string;
}

export type ShipmentCrmStage =
  | 'new'
  | 'approved'
  | 'assigned'
  | 'loading'
  | 'in_transit'
  | 'delivered'
  | 'invoice_waiting'
  | 'invoice_ready'
  | 'closed';

export interface ShipmentCrmNote {
  id: string;
  text: string;
  author: string;
  createdAt: string;
}

export interface ShipmentCrmTask {
  id: string;
  title: string;
  dueAt: string | null;
  completed: boolean;
  createdBy: string;
  createdAt: string;
}

export interface ShipmentCrmActivity {
  id: string;
  type: 'stage_changed' | 'note_added' | 'task_added' | 'task_completed';
  description: string;
  actor: string;
  createdAt: string;
}

export interface ShipmentCrmRecord {
  shipment_id: string;
  stage: ShipmentCrmStage;
  notes: ShipmentCrmNote[];
  tasks: ShipmentCrmTask[];
  activity: ShipmentCrmActivity[];
  updated_at: string;
}

export interface User {
  id: string;
  username: string;
  full_name: string;
  role: 'admin' | 'operator';
  phone?: string;
  avatar_color: string;
}

export interface FilterState {
  ay: string;
  personel: string;
  firma: string;
  durum: string;
  tarihAraligi: 'all' | 'today' | 'week' | 'month' | 'custom';
  startDate: string;
  endDate: string;
  alinanIl: string;
  teslimIl: string;
  aracTipi: string;
  yukTipi: string;
  searchQuery: string;
  onlyRisky?: boolean;
}

export interface DashboardStats {
  totalCount: number;
  totalAlis: number;
  totalSatis: number;
  totalKar: number;
  averageMargin: number;
  faturaKesilebilirCount: number;
  faturaKesilebilirTutar: number;
  yoldaCount: number;
  teslimEdildiCount: number;
}

export interface MonthlyStatPoint {
  month: string;
  monthIndex: number;
  alis: number;
  satis: number;
  kar: number;
  count: number;
}

export interface PreviousMonthStats {
  monthLabel: string;
  totalCount: number;
  totalAlis: number;
  totalSatis: number;
  totalKar: number;
  averageMargin: number;
}

export interface SilentCustomerItem {
  name: string;
  prevCount: number;
  prevSatis: number;
  prevKar: number;
  lastDate: string;
  lastPersonel: string;
}

export interface SilentCustomersSummary {
  currentMonth: string;
  previousMonth: string;
  totalSilentCount: number;
  totalPreviousSatis: number;
  items: SilentCustomerItem[];
}
