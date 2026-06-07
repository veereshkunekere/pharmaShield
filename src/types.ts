export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'manufacturer' | 'user';
  createdAt: string;
}

export interface Manufacturer {
  id: string;
  name: string;
  licenseNumber: string;
  country: string;
  email: string;
  phone: string;
  address: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface Batch {
  batchNumber: string;
  manufacturingDate: string;
  expiryDate: string;
  quantity: number;
}

export interface Medicine {
  id: string;
  name: string;
  genericName: string;
  manufacturerId: string;
  manufacturerName: string;
  dosageForm: string; // e.g., Tablet, Capsule, Syrup
  strength: string; // e.g., 500mg, 10ml
  description: string;
  batches: Batch[];
  createdAt: string;
}

export interface QRCodeData {
  id: string; // Dynamic QR hash e.g., "M10-B20-S9999"
  medicineId: string;
  medicineName: string;
  manufacturerName: string;
  batchNumber: string;
  serialNumber: string;
  isGenuine: boolean;
  expiryDate: string;
  manufacturingDate: string;
  downloadUrl: string;
  scanCount: number;
  status: 'active' | 'expired' | 'recalled';
  createdAt: string;
}

export interface ScanLog {
  id: string;
  qrId: string;
  medicineName: string;
  batchNumber: string;
  serialNumber: string;
  timestamp: string;
  location: string;
  device: string;
  isGenuine: boolean;
  scanStatus: 'genuine' | 'fake' | 'expired' | 'recalled';
}

export interface FakeReport {
  id: string;
  qrId: string;
  medicineName: string;
  batchNumber: string;
  serialNumber: string;
  description: string;
  reporterEmail: string;
  reporterPhone?: string;
  location?: string;
  createdAt: string;
  status: 'pending' | 'reviewing' | 'resolved';
}

export interface DashboardStats {
  totalMedicines: number;
  totalManufacturers: number;
  totalScans: number;
  totalReports: number;
  genuineRatio: number; // e.g. 84.5 (percent)
  scansOverTime: Array<{ date: string; genuine: number; fake: number }>;
  dosageFormDistribution: Array<{ name: string; value: number }>;
  recentScans: ScanLog[];
  recentReports: FakeReport[];
}
