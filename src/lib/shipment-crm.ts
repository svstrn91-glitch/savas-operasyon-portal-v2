import { ShipmentCrmStage, ShipmentStatus } from '@/lib/types';

export const SHIPMENT_CRM_STAGES: {
  id: ShipmentCrmStage;
  label: string;
  color: string;
}[] = [
  { id: 'new', label: 'Yeni Talep', color: 'slate' },
  { id: 'approved', label: 'Onaylandı', color: 'sky' },
  { id: 'assigned', label: 'Araç Atandı', color: 'violet' },
  { id: 'loading', label: 'Yüklemede', color: 'amber' },
  { id: 'in_transit', label: 'Yolda', color: 'blue' },
  { id: 'delivered', label: 'Teslim Edildi', color: 'emerald' },
  { id: 'invoice_waiting', label: 'Fatura Bekliyor', color: 'orange' },
  { id: 'invoice_ready', label: 'Faturaya Hazır', color: 'indigo' },
  { id: 'closed', label: 'Tamamlandı', color: 'green' },
];

export function getInitialCrmStage(status: ShipmentStatus): ShipmentCrmStage {
  switch (status) {
    case 'YÜKLEME YERİNDE':
      return 'loading';
    case 'YOLDA':
      return 'in_transit';
    case 'TESLİM EDİLDİ':
      return 'delivered';
    case 'BEKLESİN FATURASI':
      return 'invoice_waiting';
    case 'FATURA KESİLEBİLİR':
      return 'invoice_ready';
    default:
      return 'new';
  }
}
