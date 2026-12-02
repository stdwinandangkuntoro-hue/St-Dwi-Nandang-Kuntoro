export type NavModuleId =
  | 'dashboard'
  | 'produksi'
  | 'historis'
  | 'rkt'
  | 'rkb'
  | 'rkh'
  | 'monitoring_mingguan'
  | 'pemeliharaan'
  | 'pemupukan'
  | 'unit_kebun'
  | 'biaya'
  | 'tenaga_kerja'
  | 'laporan_harian'
  | 'peta_gis'
  | 'master_blok'
  | 'master_excel'
  | 'user_role';

export type PeriodMode = 'BI' | 'SBI' | 'YTH';
export type AfdelingCode = 'AFD 1' | 'AFD 2' | 'AFD 3' | 'AFD 4';
export type AfdelingFilter = 'ALL' | AfdelingCode;

export interface DashboardFilters {
  period: PeriodMode;
  year: number;
  month: number; // 1..12
  afdeling: AfdelingFilter;
}

export interface EstateProfile {
  id: string;
  name: string;
  code: string;
  region: string;
  totalHa: number;
  afdelingCount: number;
  blockCount: number;
}

export interface MasterBlock {
  id: string;
  code: string;
  afdeling: AfdelingCode;
  areaHa: number;
  plantingYear: number;
  palms: number;
  budgetTonHa: number;
  actualTonHa: number;
  lastYearTonHa: number | null;
  bjr: number;
  fertilizerStatus: 'Selesai' | 'Sebagian' | 'Belum';
}

export interface MonthlyProductionPoint {
  year: number;
  month: number; // 1..12
  monthLabel: string;
  afdeling: AfdelingCode;
  actualTon: number | null;
  budgetTon: number;
  bunches: number;
  hk: number;
  harvestHa: number;
  bjr: number | null;
  rotation: number | null;
  akp: number | null;
  siapBorong: number | null;
  restanTon: number | null;
  rainfallMm: number | null;
  jjgPerPalm: number | null;
}

export interface YearlyHistoricalPoint {
  year: number;
  afdeling: AfdelingCode;
  actualTon: number;
  budgetTon: number;
}

export type FertilizerType = 'NPK 13' | 'MOP' | 'DOLOMITE' | 'RP' | 'UREA' | 'HGFB';
export type FertilizerStatus = 'Selesai' | 'Sebagian' | 'Belum';

export interface FertilizerRecord {
  id: string;
  year: number;
  month: number;
  afdeling: AfdelingCode;
  blockCode: string;
  fertilizerType: FertilizerType;
  programTon: number;
  actualTon: number;
  rotation: string;
  status: FertilizerStatus;
}

export type CostCategory = 'Produksi' | 'Pemupukan' | 'Pemeliharaan' | 'Umum' | 'Infrastruktur';

export interface CostRecord {
  id: string;
  year: number;
  month: number;
  afdeling: AfdelingCode;
  category: CostCategory;
  description: string;
  budgetRpJuta: number;
  actualRpJuta: number;
}

export type MaintenanceWorkType = 'Perawatan Jalan Panen' | 'Rawat Piringan' | 'Semprot Gawangan';

export interface MaintenanceMonthlyPoint {
  month: number;
  monthLabel: string;
  afdeling: AfdelingCode;
  workType: MaintenanceWorkType;
  programHa: number;
  actualHa: number;
  unit: 'Ha';
}

export interface WorkPlanRecord {
  id: string;
  planType: 'RKT' | 'RKB' | 'RKH';
  year: number;
  month: number;
  date: string;
  afdeling: AfdelingCode | 'Estate';
  activity: string;
  unit: string;
  targetVolume: number;
  actualVolume: number;
  budgetRp: number;
  actualRp: number;
  status: 'Terjadwal' | 'Berjalan' | 'Selesai';
}

export interface FleetUnitRecord {
  id: string;
  code: string;
  name: string;
  type: 'Dump Truck' | 'Traktor' | 'Excavator' | 'Motor Grader' | 'Pick Up';
  afdeling: AfdelingCode | 'Estate';
  operator: string;
  hmKm: number;
  fuelLiter: number;
  status: 'Operasi' | 'Standby' | 'Perawatan';
  lastService: string;
}

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Cuti' | 'Alpa' | 'Libur';

export interface WorkforceAttendanceRecord {
  id: string;
  code: string;
  name: string;
  role: 'Pemanen' | 'Perawatan' | 'Pemupukan' | 'Mandor' | 'Transport';
  afdeling: AfdelingCode;
  date: string;
  status: AttendanceStatus;
  hk: number;
}

export interface DailyReportRecord {
  id: string;
  date: string;
  afdeling: AfdelingCode | 'Estate';
  harvestTon: number;
  restanTon: number;
  rainfallMm: number;
  attendancePct: number;
  summary: string;
  preparedBy: string;
}

export interface FruitQualityRecord {
  label: 'OR' | 'E' | 'Tikus';
  count: number;
  description: string;
}

export interface EstateMemberRecord {
  id: string;
  name: string;
  email: string;
  role: 'Estate Manager' | 'Asisten Kepala' | 'Asisten Afdeling' | 'Krani Produksi';
  afdeling: 'Semua AFD' | AfdelingCode;
  active: boolean;
}

export interface EstateDataset {
  estate: EstateProfile;
  blocks: MasterBlock[];
  monthlyProduction: MonthlyProductionPoint[];
  yearlyHistory: YearlyHistoricalPoint[];
  fertilizerLogs: FertilizerRecord[];
  costRecords: CostRecord[];
  maintenanceMonthly: MaintenanceMonthlyPoint[];
  workPlans: WorkPlanRecord[];
  fleetUnits: FleetUnitRecord[];
  attendanceRecords: WorkforceAttendanceRecord[];
  dailyReports: DailyReportRecord[];
  fruitQuality: FruitQualityRecord[];
  members: EstateMemberRecord[];
}
