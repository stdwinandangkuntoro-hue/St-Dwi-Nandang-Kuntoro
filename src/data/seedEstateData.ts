import {
  AfdelingCode,
  AttendanceStatus,
  CostCategory,
  CostRecord,
  DailyReportRecord,
  EstateDataset,
  EstateMemberRecord,
  FertilizerRecord,
  FertilizerStatus,
  FertilizerType,
  FleetUnitRecord,
  MaintenanceMonthlyPoint,
  MaintenanceWorkType,
  MasterBlock,
  MonthlyProductionPoint,
  WorkforceAttendanceRecord,
  WorkPlanRecord,
  YearlyHistoricalPoint,
} from '../types/estate';

export const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
] as const;

export const AFDELING_LIST: AfdelingCode[] = ['AFD 1', 'AFD 2', 'AFD 3', 'AFD 4'];

function seededRandom(seed: number): () => number {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function generateBlocks(): MasterBlock[] {
  const rand = seededRandom(202610);
  const blocks: MasterBlock[] = [];
  const afdBudgetBase: Record<AfdelingCode, number> = {
    'AFD 1': 1.33,
    'AFD 2': 1.35,
    'AFD 3': 1.37,
    'AFD 4': 1.39,
  };

  // Explicit showcase underperforming blocks matching reference diagnostics
  const showcaseOverrides: Record<string, { actual: number; budget: number; bjr: number }> = {
    'A4-B012': { actual: 0.88, budget: 1.39, bjr: 9.8 },
    'A3-B050': { actual: 0.88, budget: 1.37, bjr: 9.9 },
    'A3-B030': { actual: 0.90, budget: 1.37, bjr: 10.1 },
    'A4-B035': { actual: 0.91, budget: 1.39, bjr: 10.2 },
    'A1-B011': { actual: 0.88, budget: 1.33, bjr: 10.0 },
    'A4-B032': { actual: 0.93, budget: 1.39, bjr: 10.3 },
    'A4-B009': { actual: 0.93, budget: 1.39, bjr: 10.4 },
    'A2-B048': { actual: 0.90, budget: 1.35, bjr: 10.2 },
    'A3-B007': { actual: 0.93, budget: 1.37, bjr: 10.4 },
    'A3-B027': { actual: 0.95, budget: 1.37, bjr: 10.5 },
  };

  AFDELING_LIST.forEach((afd, afdIdx) => {
    const afdPrefix = `A${afdIdx + 1}`;
    for (let i = 1; i <= 50; i++) {
      const code = `${afdPrefix}-B${String(i).padStart(3, '0')}`;
      const override = showcaseOverrides[code];
      const baseBudget = afdBudgetBase[afd];
      const areaHa = 15; // 200 blocks * 15 Ha = 3,000 Ha
      const plantingYear = 2012 + Math.floor(rand() * 8);
      const sph = 132 + Math.floor(rand() * 14);
      const palms = Math.round(areaHa * sph);

      let actualTonHa: number;
      let budgetTonHa: number;
      let bjr: number;

      if (override) {
        actualTonHa = override.actual;
        budgetTonHa = override.budget;
        bjr = override.bjr;
      } else {
        budgetTonHa = Number((baseBudget + (rand() - 0.5) * 0.08).toFixed(2));
        // Roughly 72% below budget, 28% at/above budget
        const factor = rand() < 0.72 ? 0.73 + rand() * 0.25 : 1.0 + rand() * 0.16;
        actualTonHa = Number((budgetTonHa * factor).toFixed(2));
        bjr = Number((10.1 + rand() * 1.9).toFixed(2));
      }

      const lastYearTonHa = Number((actualTonHa * (0.94 + rand() * 0.14)).toFixed(2));
      const fertRoll = rand();
      const fertilizerStatus: FertilizerStatus =
        fertRoll < 0.57 ? 'Selesai' : fertRoll < 0.80 ? 'Sebagian' : 'Belum';

      blocks.push({
        id: `blk-${code.toLowerCase()}`,
        code,
        afdeling: afd,
        areaHa,
        plantingYear,
        palms,
        budgetTonHa,
        actualTonHa,
        lastYearTonHa,
        bjr,
        fertilizerStatus,
      });
    }
  });

  return blocks;
}

function generateMonthlyProduction(): MonthlyProductionPoint[] {
  // Exact 2026 estate-level monthly curves matching reference Estate Kalimantan
  const estateActual2026: (number | null)[] = [
    2786.0, 2844.3, 3064.6, 3384.8, 3703.3, 4000.9, 4221.8, 4128.3, 3862.6, 3663.8, null, null,
  ];
  const estateBudget2026 = [
    3080, 3160, 3400, 3720, 4080, 4440, 4680, 4560, 4280, 4080, 3960, 3760,
  ];
  const bjrCurve = [13.16, 13.77, 14.05, 13.75, 13.15, 12.29, 11.43, 10.79, 10.62, 10.85, null, null];
  const rotasiCurve = [2.99, 3.01, 2.90, 2.99, 3.02, 3.04, 3.08, 2.98, 2.92, 2.98, null, null];
  const kgHkCurve = [1645, 1682, 1710, 1735, 1760, 1794, 1825, 1802, 1780, 1769, null, null];
  const akpCurve = [56.2, 57.1, 58.4, 60.2, 61.5, 62.8, 63.4, 61.8, 60.1, 59.3, null, null];
  const siapBorongCurve = [74.5, 76.2, 77.8, 79.1, 80.6, 82.4, 83.2, 81.5, 79.4, 78.6, null, null];
  const restanCurve = [28.4, 24.1, 19.6, 22.8, 26.5, 31.2, 34.8, 29.5, 25.2, 21.8, null, null];
  const rainCurve = [285, 240, 262, 215, 180, 142, 118, 134, 196, 248, null, null];
  const jjgPkkCurve = [0.68, 0.70, 0.74, 0.81, 0.88, 0.94, 0.99, 0.96, 0.90, 0.86, null, null];

  // Shares per afdeling matching reference Okt 2026: AFD 1: 24.9%, AFD 2: 25.3%, AFD 3: 25.1%, AFD 4: 24.7%
  const afdShares: Record<AfdelingCode, number> = {
    'AFD 1': 0.24884,
    'AFD 2': 0.25304,
    'AFD 3': 0.25075,
    'AFD 4': 0.24737,
  };

  const rows: MonthlyProductionPoint[] = [];
  const years = [2024, 2025, 2026];

  for (const year of years) {
    const yearFactor = year === 2024 ? 0.93 : year === 2025 ? 0.985 : 1.0;

    for (let m = 0; m < 12; m++) {
      const isFuture = year === 2026 && m >= 10;
      const totalActual = isFuture
        ? null
        : Number((((estateActual2026[m] ?? 3520) * yearFactor)).toFixed(1));
      const totalBudget = Number((estateBudget2026[m] * (year === 2024 ? 0.94 : year === 2025 ? 0.98 : 1.0)).toFixed(1));

      let runningActual = 0;
      let runningBudget = 0;

      AFDELING_LIST.forEach((afd, idx) => {
        const share = afdShares[afd];
        const isLast = idx === AFDELING_LIST.length - 1;
        const actualTon =
          totalActual !== null
            ? isLast
              ? Number((totalActual - runningActual).toFixed(1))
              : Number((totalActual * share).toFixed(1))
            : null;
        const budgetTon = isLast
          ? Number((totalBudget - runningBudget).toFixed(1))
          : Number((totalBudget * share).toFixed(1));

        if (actualTon !== null) runningActual = Number((runningActual + actualTon).toFixed(1));
        runningBudget = Number((runningBudget + budgetTon).toFixed(1));
        const bjrVal = isFuture ? null : Number(((bjrCurve[m] ?? 11.2) + (idx - 1.5) * 0.14).toFixed(2));
        const bunches =
          actualTon !== null && bjrVal ? Math.round((actualTon * 1000) / bjrVal) : 0;
        const kgPerHk = isFuture ? null : (kgHkCurve[m] ?? 1720) + (idx - 1.5) * 18;
        const hk = actualTon !== null && kgPerHk ? Math.round((actualTon * 1000) / kgPerHk) : 0;
        const harvestHa = actualTon !== null ? Number((750 * (0.95 + (idx % 2) * 0.03)).toFixed(1)) : 0;

        rows.push({
          year,
          month: m + 1,
          monthLabel: MONTH_LABELS[m],
          afdeling: afd,
          actualTon,
          budgetTon,
          bunches,
          hk,
          harvestHa,
          bjr: bjrVal,
          rotation: isFuture ? null : Number(((rotasiCurve[m] ?? 2.95) + (idx - 1.5) * 0.03).toFixed(2)),
          akp: isFuture ? null : Number(((akpCurve[m] ?? 59.0) + (idx - 1.5) * 0.6).toFixed(1)),
          siapBorong: isFuture ? null : Number(((siapBorongCurve[m] ?? 78.5) + (idx - 1.5) * 0.8).toFixed(1)),
          restanTon: isFuture ? null : Number((((restanCurve[m] ?? 22) * share)).toFixed(1)),
          rainfallMm: isFuture ? null : Math.round((rainCurve[m] ?? 200) + (idx - 1.5) * 11),
          jjgPerPalm: isFuture ? null : Number(((jjgPkkCurve[m] ?? 0.85) + (idx - 1.5) * 0.02).toFixed(2)),
        });
      });
    }
  }

  return rows;
}

function generateYearlyHistory(): YearlyHistoricalPoint[] {
  const yearlyTotals: { year: number; actual: number; budget: number }[] = [
    { year: 2020, actual: 34296, budget: 35100 },
    { year: 2021, actual: 35907, budget: 36400 },
    { year: 2022, actual: 37359, budget: 38200 },
    { year: 2023, actual: 38493, budget: 39600 },
    { year: 2024, actual: 40436, budget: 41800 },
    { year: 2025, actual: 42005, budget: 43200 },
    { year: 2026, actual: 35660, budget: 47200 }, // s.d. Okt 2026
  ];

  const shares = [0.249, 0.253, 0.251, 0.247];
  const points: YearlyHistoricalPoint[] = [];

  for (const item of yearlyTotals) {
    AFDELING_LIST.forEach((afd, idx) => {
      points.push({
        year: item.year,
        afdeling: afd,
        actualTon: Math.round(item.actual * shares[idx]),
        budgetTon: Math.round(item.budget * shares[idx]),
      });
    });
  }
  return points;
}

function generateFertilizerLogs(): FertilizerRecord[] {
  // Totals matching reference: NPK 13 (1061.4 / 742.1), MOP (707.7 / 491.9), DOLOMITE (183.7 / 123.7), RP (171.7 / 113.4), UREA (152.6 / 102.3), HGFB (75.5 / 52.6)
  const totals: { type: FertilizerType; program: number; actual: number; rot: string }[] = [
    { type: 'NPK 13', program: 1061.4, actual: 742.1, rot: 'Rotasi 1-2' },
    { type: 'MOP', program: 707.7, actual: 491.9, rot: 'Rotasi 1-2' },
    { type: 'DOLOMITE', program: 183.7, actual: 123.7, rot: 'Rotasi 1' },
    { type: 'RP', program: 171.7, actual: 113.4, rot: 'Rotasi 1' },
    { type: 'UREA', program: 152.6, actual: 102.3, rot: 'Rotasi 2' },
    { type: 'HGFB', program: 75.5, actual: 52.6, rot: 'Rotasi 1' },
  ];

  const logs: FertilizerRecord[] = [];
  let idx = 1;

  for (const t of totals) {
    AFDELING_LIST.forEach((afd, afdIdx) => {
      // Split across 3 representative block batches per AFD (total 72 detailed rows summing cleanly to exact program & actual tons)
      const weights = [0.38, 0.34, 0.28];
      const statuses: FertilizerStatus[] = ['Selesai', 'Sebagian', 'Belum'];
      const actualWeights = [0.62, 0.38, 0.0];

      weights.forEach((w, slot) => {
        const prog = Number(((t.program / 4) * w).toFixed(1));
        const act = Number(((t.actual / 4) * actualWeights[slot]).toFixed(1));
        const blockNum = String(afdIdx * 10 + slot * 7 + (idx % 12) + 1).padStart(3, '0');

        logs.push({
          id: `fert-${idx++}`,
          year: 2026,
          month: Math.min(10, 4 + ((idx + slot) % 7)),
          afdeling: afd,
          blockCode: `A${afdIdx + 1}-B${blockNum}`,
          fertilizerType: t.type,
          programTon: prog,
          actualTon: act,
          rotation: t.rot,
          status: statuses[slot],
        });
      });
    });
  }

  return logs;
}

function generateCostRecords(): CostRecord[] {
  // Reference BI Okt 2026 Cost totals (Rp Juta):
  // Produksi (3973 / 3609), Pemupukan (962 / 798), Pemeliharaan (732 / 631), Umum (460 / 433), Infrastruktur (397 / 351)
  // Total Actual = 5822 Rp Juta -> 5,822,000,000 / 3,663,800 Kg = 1,589 Rp/Kg; / 3,000 Ha = 1,940,667 Rp/Ha!
  // Budget = 6524 Rp Juta -> Selisih = -702 Rp Juta!
  const cats: { category: CostCategory; budget: number; actual: number; desc: string }[] = [
    { category: 'Produksi', budget: 3973, actual: 3609, desc: 'Upah Panen, Muat TBS & Premi Brondolan' },
    { category: 'Pemupukan', budget: 962, actual: 798, desc: 'Material Pupuk Majemuk & Upah Aplikasi' },
    { category: 'Pemeliharaan', budget: 732, actual: 631, desc: 'Rawat Piringan, Semprot Gawangan & Tunas' },
    { category: 'Umum', budget: 460, actual: 433, desc: 'Administrasi Estate, Keamanan & Kesehatan' },
    { category: 'Infrastruktur', budget: 397, actual: 351, desc: 'Perawatan Jalan Panen, Jembatan & Parit' },
  ];

  const records: CostRecord[] = [];
  let idx = 1;
  const shares = [0.248, 0.254, 0.252, 0.246];

  for (const c of cats) {
    AFDELING_LIST.forEach((afd, i) => {
      records.push({
        id: `cost-${idx++}`,
        year: 2026,
        month: 10,
        afdeling: afd,
        category: c.category,
        description: c.desc,
        budgetRpJuta: Number((c.budget * shares[i]).toFixed(1)),
        actualRpJuta: Number((c.actual * shares[i]).toFixed(1)),
      });
    });
  }

  return records;
}

function generateMaintenanceMonthly(): MaintenanceMonthlyPoint[] {
  const workConfigs: { type: MaintenanceWorkType; monthlyProg: number; actualSeries: number[] }[] = [
    {
      type: 'Perawatan Jalan Panen',
      monthlyProg: 1600,
      actualSeries: [1480, 1525, 1410, 1390, 1495, 1540, 1510, 1475, 1440, 1505],
    },
    {
      type: 'Rawat Piringan',
      monthlyProg: 2400,
      actualSeries: [2190, 2310, 2120, 2040, 2240, 2285, 2210, 2265, 2150, 2270],
    },
    {
      type: 'Semprot Gawangan',
      monthlyProg: 2400,
      actualSeries: [2228, 2382, 2147, 1969, 2206, 2207, 2204, 2250, 2104, 2261],
    },
  ];

  const rows: MaintenanceMonthlyPoint[] = [];
  for (const wc of workConfigs) {
    for (let m = 0; m < 10; m++) {
      AFDELING_LIST.forEach((afd, idx) => {
        const factor = [0.245, 0.258, 0.252, 0.245][idx];
        rows.push({
          month: m + 1,
          monthLabel: MONTH_LABELS[m],
          afdeling: afd,
          workType: wc.type,
          programHa: Math.round(wc.monthlyProg * factor),
          actualHa: Math.round(wc.actualSeries[m] * factor),
          unit: 'Ha',
        });
      });
    }
  }
  return rows;
}

function generateWorkPlans(): WorkPlanRecord[] {
  return [
    // RKT
    {
      id: 'wp-rkt-1',
      planType: 'RKT',
      year: 2026,
      month: 10,
      date: '2026',
      afdeling: 'Estate',
      activity: 'Panen & Pengangkutan TBS Tahunan',
      unit: 'Ton',
      targetVolume: 47200,
      actualVolume: 35660,
      budgetRp: 46800000000,
      actualRp: 36090000000,
      status: 'Berjalan',
    },
    {
      id: 'wp-rkt-2',
      planType: 'RKT',
      year: 2026,
      month: 10,
      date: '2026',
      afdeling: 'Estate',
      activity: 'Program Pemupukan Semester I & II',
      unit: 'Ton',
      targetVolume: 2352.6,
      actualVolume: 1626.0,
      budgetRp: 11544000000,
      actualRp: 7980000000,
      status: 'Berjalan',
    },
    {
      id: 'wp-rkt-3',
      planType: 'RKT',
      year: 2026,
      month: 10,
      date: '2026',
      afdeling: 'Estate',
      activity: 'Pemeliharaan Piringan & Semprot Gawangan',
      unit: 'Ha',
      targetVolume: 57600,
      actualVolume: 44039,
      budgetRp: 8784000000,
      actualRp: 6310000000,
      status: 'Berjalan',
    },
    {
      id: 'wp-rkt-4',
      planType: 'RKT',
      year: 2026,
      month: 10,
      date: '2026',
      afdeling: 'Estate',
      activity: 'Perawatan Jalan Panen & Drainase',
      unit: 'Ha',
      targetVolume: 19200,
      actualVolume: 14770,
      budgetRp: 4764000000,
      actualRp: 3510000000,
      status: 'Berjalan',
    },
    // RKB
    {
      id: 'wp-rkb-1',
      planType: 'RKB',
      year: 2026,
      month: 10,
      date: '2026-10',
      afdeling: 'AFD 1',
      activity: 'Target Panen TBS Oktober AFD 1',
      unit: 'Ton',
      targetVolume: 1015,
      actualVolume: 911.7,
      budgetRp: 452000000,
      actualRp: 342500000,
      status: 'Berjalan',
    },
    {
      id: 'wp-rkb-2',
      planType: 'RKB',
      year: 2026,
      month: 10,
      date: '2026-10',
      afdeling: 'AFD 2',
      activity: 'Target Panen TBS Oktober AFD 2',
      unit: 'Ton',
      targetVolume: 1032,
      actualVolume: 927.1,
      budgetRp: 468000000,
      actualRp: 358200000,
      status: 'Berjalan',
    },
    {
      id: 'wp-rkb-3',
      planType: 'RKB',
      year: 2026,
      month: 10,
      date: '2026-10',
      afdeling: 'AFD 3',
      activity: 'Pemupukan NPK 13 & MOP Rotasi 2',
      unit: 'Ton',
      targetVolume: 185,
      actualVolume: 148.5,
      budgetRp: 495000000,
      actualRp: 518400000, // 1 kegiatan melebihi pagu bulan!
      status: 'Berjalan',
    },
    {
      id: 'wp-rkb-4',
      planType: 'RKB',
      year: 2026,
      month: 10,
      date: '2026-10',
      afdeling: 'AFD 4',
      activity: 'Semprot Gawangan & Perawatan Jalan Panen',
      unit: 'Ha',
      targetVolume: 590,
      actualVolume: 554,
      budgetRp: 416875500,
      actualRp: 129955070,
      status: 'Berjalan',
    },
    // RKH
    {
      id: 'wp-rkh-1',
      planType: 'RKH',
      year: 2026,
      month: 10,
      date: '2026-10-28',
      afdeling: 'AFD 1',
      activity: 'Panen Ancak Blok A1-B010 s.d. A1-B016',
      unit: 'Ton',
      targetVolume: 42.5,
      actualVolume: 39.8,
      budgetRp: 18500000,
      actualRp: 16900000,
      status: 'Selesai',
    },
    {
      id: 'wp-rkh-2',
      planType: 'RKH',
      year: 2026,
      month: 10,
      date: '2026-10-28',
      afdeling: 'AFD 2',
      activity: 'Aplikasi Pupuk MOP Blok A2-B014 & A2-B015',
      unit: 'Ton',
      targetVolume: 12.0,
      actualVolume: 12.0,
      budgetRp: 14200000,
      actualRp: 13800000,
      status: 'Selesai',
    },
    {
      id: 'wp-rkh-3',
      planType: 'RKH',
      year: 2026,
      month: 10,
      date: '2026-10-29',
      afdeling: 'AFD 3',
      activity: 'Semprot Gawangan Blok A3-B027 & A3-B030',
      unit: 'Ha',
      targetVolume: 28.0,
      actualVolume: 18.5,
      budgetRp: 9400000,
      actualRp: 6850000,
      status: 'Berjalan',
    },
    {
      id: 'wp-rkh-4',
      planType: 'RKH',
      year: 2026,
      month: 10,
      date: '2026-10-29',
      afdeling: 'AFD 4',
      activity: 'Grading Jalan Koleksi Blok A4-B009 s.d. A4-B012',
      unit: 'Km',
      targetVolume: 4.5,
      actualVolume: 0,
      budgetRp: 11500000,
      actualRp: 0,
      status: 'Terjadwal',
    },
  ];
}

function generateFleetUnits(): FleetUnitRecord[] {
  return [
    { id: 'unit-1', code: 'DT-01', name: 'Hino Ranger FM 260', type: 'Dump Truck', afdeling: 'AFD 1', operator: 'Suryadi', hmKm: 48210, fuelLiter: 1840, status: 'Operasi', lastService: '2026-10-12' },
    { id: 'unit-2', code: 'DT-02', name: 'Mitsubishi Fuso Fighter', type: 'Dump Truck', afdeling: 'AFD 2', operator: 'Hendra Wijaya', hmKm: 52190, fuelLiter: 1920, status: 'Operasi', lastService: '2026-10-15' },
    { id: 'unit-3', code: 'DT-03', name: 'Hino Dutro 130 HD', type: 'Dump Truck', afdeling: 'AFD 3', operator: 'Bambang S.', hmKm: 61420, fuelLiter: 1710, status: 'Operasi', lastService: '2026-10-08' },
    { id: 'unit-4', code: 'TR-04', name: 'John Deere 5075E', type: 'Traktor', afdeling: 'AFD 4', operator: 'Agus Salim', hmKm: 3420, fuelLiter: 960, status: 'Operasi', lastService: '2026-10-20' },
    { id: 'unit-5', code: 'EX-01', name: 'Komatsu PC200-8', type: 'Excavator', afdeling: 'Estate', operator: 'Rudi Hartono', hmKm: 6810, fuelLiter: 2450, status: 'Perawatan', lastService: '2026-10-26' },
    { id: 'unit-6', code: 'MG-01', name: 'CAT 120K Grader', type: 'Motor Grader', afdeling: 'Estate', operator: 'Dedi Kurniawan', hmKm: 4195, fuelLiter: 1620, status: 'Standby', lastService: '2026-10-18' },
    { id: 'unit-7', code: 'PU-02', name: 'Toyota Hilux 4x4', type: 'Pick Up', afdeling: 'Estate', operator: 'Fajar Pratama', hmKm: 84320, fuelLiter: 640, status: 'Operasi', lastService: '2026-10-22' },
  ];
}

function generateAttendanceRecords(): WorkforceAttendanceRecord[] {
  const names = [
    'Ahmad Fauzi', 'Budi Santoso', 'Cahyo Nugroho', 'Darmawan', 'Eko Prasetyo',
    'Firman Hidayat', 'Gunawan', 'Hariyanto', 'Irfan Maulana', 'Joko Susilo',
    'Kurniawan', 'Lukman Hakim', 'Mulyono', 'Nugraha', 'Oktavianus',
    'Purnomo', 'Rahmat Hidayat', 'Slamet Riyadi', 'Taufik Ismail', 'Umar Bakri',
    'Wahyu Saputra', 'Yanto Wibowo', 'Zainal Abidin', 'Arif Rahman',
  ];
  const roles: WorkforceAttendanceRecord['role'][] = ['Pemanen', 'Pemanen', 'Perawatan', 'Pemupukan', 'Mandor', 'Transport'];
  const statuses: AttendanceStatus[] = [
    'Hadir', 'Hadir', 'Hadir', 'Hadir', 'Hadir', 'Hadir', 'Hadir',
    'Hadir', 'Hadir', 'Hadir', 'Hadir', 'Hadir', 'Hadir', 'Hadir',
    'Hadir', 'Hadir', 'Hadir', 'Izin', 'Sakit', 'Cuti', 'Alpa', 'Libur', 'Libur', 'Libur',
  ];

  return names.map((name, i) => ({
    id: `tk-${i + 1}`,
    code: `TK-${String(i + 101).padStart(4, '0')}`,
    name,
    role: roles[i % roles.length],
    afdeling: AFDELING_LIST[i % 4],
    date: '2026-10-28',
    status: statuses[i % statuses.length],
    hk: statuses[i % statuses.length] === 'Hadir' ? 1 : 0,
  }));
}

function generateDailyReports(): DailyReportRecord[] {
  return [
    {
      id: 'lap-1',
      date: '2026-10-28',
      afdeling: 'AFD 1',
      harvestTon: 41.2,
      restanTon: 1.8,
      rainfallMm: 14,
      attendancePct: 92.4,
      summary: 'Panen lancar di blok A1-B010 s.d. A1-B016. Evakuasi TBS ke PKS selesai pukul 17:40 WITA.',
      preparedBy: 'Asisten AFD 1',
    },
    {
      id: 'lap-2',
      date: '2026-10-28',
      afdeling: 'AFD 2',
      harvestTon: 44.6,
      restanTon: 0.9,
      rainfallMm: 8,
      attendancePct: 94.1,
      summary: 'Produksi tertinggi hari ini; aplikasi pupuk MOP selesai 100% pada target blok harian.',
      preparedBy: 'Asisten AFD 2',
    },
    {
      id: 'lap-3',
      date: '2026-10-28',
      afdeling: 'AFD 3',
      harvestTon: 38.9,
      restanTon: 3.2,
      rainfallMm: 26,
      attendancePct: 89.5,
      summary: 'Hujan siang di jalur koleksi selatan menyebabkan 3,2 ton restan; dijadwalkan evakuasi pagi.',
      preparedBy: 'Asisten AFD 3',
    },
    {
      id: 'lap-4',
      date: '2026-10-28',
      afdeling: 'AFD 4',
      harvestTon: 37.5,
      restanTon: 2.1,
      rainfallMm: 19,
      attendancePct: 91.0,
      summary: 'Fokus percepatan rotasi panen blok A4-B012 dan perbaikan akses jalan panen.',
      preparedBy: 'Asisten AFD 4',
    },
  ];
}

function generateMembers(): EstateMemberRecord[] {
  return [
    { id: 'mem-1', name: 'Ir. Hendrawan Kusuma', email: 'hendrawan.em@estate-kalimantan.id', role: 'Estate Manager', afdeling: 'Semua AFD', active: true },
    { id: 'mem-2', name: 'Dimas Pratama, SP', email: 'dimas.askep@estate-kalimantan.id', role: 'Asisten Kepala', afdeling: 'Semua AFD', active: true },
    { id: 'mem-3', name: 'Rizky Ramadhan', email: 'rizky.afd1@estate-kalimantan.id', role: 'Asisten Afdeling', afdeling: 'AFD 1', active: true },
    { id: 'mem-4', name: 'Bayu Setiawan', email: 'bayu.afd2@estate-kalimantan.id', role: 'Asisten Afdeling', afdeling: 'AFD 2', active: true },
    { id: 'mem-5', name: 'Ardiansyah Putra', email: 'ardi.afd3@estate-kalimantan.id', role: 'Asisten Afdeling', afdeling: 'AFD 3', active: true },
    { id: 'mem-6', name: 'Wahyu Nugroho', email: 'wahyu.afd4@estate-kalimantan.id', role: 'Asisten Afdeling', afdeling: 'AFD 4', active: true },
    { id: 'mem-7', name: 'Siti Rahmawati', email: 'siti.krani@estate-kalimantan.id', role: 'Krani Produksi', afdeling: 'Semua AFD', active: true },
  ];
}

export function createSeedEstateDataset(): EstateDataset {
  return {
    estate: {
      id: 'estate-kalimantan-utama',
      name: 'Estate Kalimantan Utama',
      code: 'EKU-01',
      region: 'Kalimantan',
      totalHa: 3000,
      afdelingCount: 4,
      blockCount: 200,
    },
    blocks: generateBlocks(),
    monthlyProduction: generateMonthlyProduction(),
    yearlyHistory: generateYearlyHistory(),
    fertilizerLogs: generateFertilizerLogs(),
    costRecords: generateCostRecords(),
    maintenanceMonthly: generateMaintenanceMonthly(),
    workPlans: generateWorkPlans(),
    fleetUnits: generateFleetUnits(),
    attendanceRecords: generateAttendanceRecords(),
    dailyReports: generateDailyReports(),
    fruitQuality: [
      { label: 'OR', count: 7, description: 'Over Ripe (Brondolan lepas berlebih)' },
      { label: 'Tikus', count: 1, description: 'Serangan hama tikus pada buah segar' },
      { label: 'E', count: 0, description: 'Empty Bunch (Janjang kosong)' },
    ],
    members: generateMembers(),
  };
}
