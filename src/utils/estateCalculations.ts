import {
  AfdelingCode,
  AfdelingFilter,
  CostCategory,
  DashboardFilters,
  EstateDataset,
  FertilizerStatus,
  FertilizerType,
  MaintenanceWorkType,
  MasterBlock,
} from '../types/estate';
import { AFDELING_LIST, MONTH_LABELS } from '../data/seedEstateData';

export interface DashboardKpis {
  actualTon: number;
  budgetTon: number;
  achievementPct: number;
  productivityTonHa: number;
  bjrKgPerJjg: number;
  harvestKgPerHk: number;
  akpPct: number;
  costRpPerKg: number;
  costRpPerHa: number;
  totalCostRpJuta: number;
  totalBudgetCostRpJuta: number;
  costVarianceRpJuta: number;
  totalHa: number;
}

export interface BlockDeviationRow {
  code: string;
  afdeling: AfdelingCode;
  actualTonHa: number;
  comparatorTonHa: number;
  gapPct: number;
}

export interface AfdelingPerformanceItem {
  afdeling: AfdelingCode;
  actualTon: number;
  budgetTon: number;
  areaHa: number;
  tonPerHa: number;
  sharePct: number;
}

export interface MonthlyChartPoint {
  month: number;
  monthLabel: string;
  actualTon: number | null;
  budgetTon: number;
  bjr: number | null;
  rotation: number | null;
  kgPerHk: number | null;
  haPerHk: number | null;
  jjgPerPalm: number | null;
  akp: number | null;
  siapBorong: number | null;
  restanTon: number | null;
  rainfallMm: number | null;
}

export interface FertilizerTypeAgg {
  type: FertilizerType;
  programTon: number;
  actualTon: number;
  achievementPct: number;
}

export interface CostCategoryAgg {
  category: CostCategory;
  budgetRpJuta: number;
  actualRpJuta: number;
  varianceRpJuta: number;
}

export interface ManagementSummary {
  headline: string;
  subtext: string;
  isOnTarget: boolean;
  topAfdeling: AfdelingCode;
  topAfdelingTon: number;
  costVarianceRpJuta: number;
  fertilizerCompletedPct: number;
  fertilizerDoneCount: number;
  fertilizerPartialCount: number;
  fertilizerTotalCount: number;
}

export function formatIdNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatIdCurrencyRp(value: number): string {
  if (!Number.isFinite(value)) return 'Rp 0';
  const sign = value < 0 ? '-' : '';
  return `${sign}Rp ${formatIdNumber(Math.abs(Math.round(value)), 0)}`;
}

export function getFilteredAreaHa(blocks: MasterBlock[], afdeling: AfdelingFilter): number {
  const filtered = afdeling === 'ALL' ? blocks : blocks.filter((b) => b.afdeling === afdeling);
  const sum = filtered.reduce((acc, b) => acc + b.areaHa, 0);
  return sum > 0 ? sum : 750;
}

export function computeDashboardKpis(
  dataset: EstateDataset,
  filters: DashboardFilters
): DashboardKpis {
  const { period, year, month, afdeling } = filters;

  const yearRows = dataset.monthlyProduction.filter(
    (p) => p.year === year && (afdeling === 'ALL' || p.afdeling === afdeling)
  );

  const periodRows = yearRows.filter((p) => {
    if (period === 'BI') return p.month === month;
    if (period === 'SBI') return p.month <= month;
    return true; // YTH: full year available months
  });

  const filledRows = periodRows.filter((p) => p.actualTon !== null);
  const actualTon = Number(
    filledRows.reduce((sum, r) => sum + (r.actualTon ?? 0), 0).toFixed(1)
  );
  const budgetTon = Number(
    (period === 'YTH' ? yearRows : filledRows.length > 0 ? filledRows : periodRows)
      .reduce((sum, r) => sum + r.budgetTon, 0)
      .toFixed(1)
  );

  const totalBunches = filledRows.reduce((sum, r) => sum + r.bunches, 0);
  const totalHk = filledRows.reduce((sum, r) => sum + r.hk, 0);
  const totalHa = getFilteredAreaHa(dataset.blocks, afdeling);

  const achievementPct = budgetTon > 0 ? Number(((actualTon / budgetTon) * 100).toFixed(1)) : 0;
  const productivityTonHa = totalHa > 0 ? Number((actualTon / totalHa).toFixed(2)) : 0;
  const bjrKgPerJjg = totalBunches > 0 ? Number(((actualTon * 1000) / totalBunches).toFixed(2)) : 0;
  const harvestKgPerHk = totalHk > 0 ? Math.round((actualTon * 1000) / totalHk) : 0;

  const akpWeightedSum = filledRows.reduce((sum, r) => sum + (r.akp ?? 0) * r.harvestHa, 0);
  const totalHarvestHa = filledRows.reduce((sum, r) => sum + r.harvestHa, 0);
  const akpPct = totalHarvestHa > 0 ? Number((akpWeightedSum / totalHarvestHa).toFixed(1)) : 0;

  // Cost scales naturally across BI (1x), SBI (months elapsed), YTH (10x filled)
  const costMultiplier = period === 'BI' ? 1 : Math.max(1, filledRows.length / (afdeling === 'ALL' ? 4 : 1));
  const filteredCosts = dataset.costRecords.filter(
    (c) => afdeling === 'ALL' || c.afdeling === afdeling
  );
  const totalCostRpJuta = Math.round(
    filteredCosts.reduce((sum, c) => sum + c.actualRpJuta, 0) * costMultiplier
  );
  const totalBudgetCostRpJuta = Math.round(
    filteredCosts.reduce((sum, c) => sum + c.budgetRpJuta, 0) * costMultiplier
  );
  const costVarianceRpJuta = totalCostRpJuta - totalBudgetCostRpJuta;

  const costRpPerKg = actualTon > 0 ? Math.round((totalCostRpJuta * 1_000_000) / (actualTon * 1000)) : 0;
  const costRpPerHa = totalHa > 0 ? Math.round((totalCostRpJuta * 1_000_000) / totalHa) : 0;

  return {
    actualTon,
    budgetTon,
    achievementPct,
    productivityTonHa,
    bjrKgPerJjg,
    harvestKgPerHk,
    akpPct,
    costRpPerKg,
    costRpPerHa,
    totalCostRpJuta,
    totalBudgetCostRpJuta,
    costVarianceRpJuta,
    totalHa,
  };
}

export function computeBelowBudgetBlocks(
  blocks: MasterBlock[],
  afdeling: AfdelingFilter,
  limit = 10
): { rows: BlockDeviationRow[]; totalBelow: number; incompleteCount: number } {
  const scoped = afdeling === 'ALL' ? blocks : blocks.filter((b) => b.afdeling === afdeling);
  let incompleteCount = 0;
  const below: BlockDeviationRow[] = [];

  for (const b of scoped) {
    if (b.areaHa <= 0 || b.budgetTonHa <= 0) {
      incompleteCount++;
      continue;
    }
    if (b.actualTonHa < b.budgetTonHa) {
      const gapPct = Number((((b.actualTonHa - b.budgetTonHa) / b.budgetTonHa) * 100).toFixed(1));
      below.push({
        code: b.code,
        afdeling: b.afdeling,
        actualTonHa: b.actualTonHa,
        comparatorTonHa: b.budgetTonHa,
        gapPct,
      });
    }
  }

  below.sort((a, b) => a.gapPct - b.gapPct);
  return {
    rows: below.slice(0, limit),
    totalBelow: below.length,
    incompleteCount,
  };
}

export function computeBelowLastYearBlocks(
  blocks: MasterBlock[],
  afdeling: AfdelingFilter,
  limit = 10
): { rows: BlockDeviationRow[]; totalBelow: number; incompleteCount: number } {
  const scoped = afdeling === 'ALL' ? blocks : blocks.filter((b) => b.afdeling === afdeling);
  let incompleteCount = 0;
  const below: BlockDeviationRow[] = [];

  for (const b of scoped) {
    if (b.lastYearTonHa === null || b.lastYearTonHa <= 0 || b.areaHa <= 0) {
      incompleteCount++;
      continue;
    }
    if (b.actualTonHa < b.lastYearTonHa) {
      const gapPct = Number((((b.actualTonHa - b.lastYearTonHa) / b.lastYearTonHa) * 100).toFixed(1));
      below.push({
        code: b.code,
        afdeling: b.afdeling,
        actualTonHa: b.actualTonHa,
        comparatorTonHa: b.lastYearTonHa,
        gapPct,
      });
    }
  }

  below.sort((a, b) => a.gapPct - b.gapPct);
  return {
    rows: below.slice(0, limit),
    totalBelow: below.length,
    incompleteCount,
  };
}

export function computeAfdelingBreakdown(
  dataset: EstateDataset,
  filters: DashboardFilters
): AfdelingPerformanceItem[] {
  const { period, year, month } = filters;
  const items: AfdelingPerformanceItem[] = AFDELING_LIST.map((afd) => {
    const rows = dataset.monthlyProduction.filter((p) => {
      if (p.year !== year || p.afdeling !== afd) return false;
      if (period === 'BI') return p.month === month;
      if (period === 'SBI') return p.month <= month;
      return true;
    });
    const actualTon = Number(
      rows.reduce((sum, r) => sum + (r.actualTon ?? 0), 0).toFixed(1)
    );
    const budgetTon = Number(rows.reduce((sum, r) => sum + r.budgetTon, 0).toFixed(1));
    const areaHa = getFilteredAreaHa(dataset.blocks, afd);
    const tonPerHa = areaHa > 0 ? Number((actualTon / areaHa).toFixed(2)) : 0;
    return {
      afdeling: afd,
      actualTon,
      budgetTon,
      areaHa,
      tonPerHa,
      sharePct: 0,
    };
  });

  const totalActual = items.reduce((sum, item) => sum + item.actualTon, 0);
  return items.map((item) => ({
    ...item,
    sharePct: totalActual > 0 ? Number(((item.actualTon / totalActual) * 100).toFixed(1)) : 0,
  }));
}

export function computeMonthlySeries(
  dataset: EstateDataset,
  year: number,
  afdeling: AfdelingFilter,
  upToMonth = 12
): MonthlyChartPoint[] {
  return MONTH_LABELS.slice(0, upToMonth).map((label, idx) => {
    const month = idx + 1;
    const rows = dataset.monthlyProduction.filter(
      (p) => p.year === year && p.month === month && (afdeling === 'ALL' || p.afdeling === afdeling)
    );
    const filled = rows.filter((r) => r.actualTon !== null);
    const hasActual = filled.length > 0;

    const actualTon = hasActual
      ? Number(filled.reduce((s, r) => s + (r.actualTon ?? 0), 0).toFixed(1))
      : null;
    const budgetTon = Number(rows.reduce((s, r) => s + r.budgetTon, 0).toFixed(1));
    const totalBunches = filled.reduce((s, r) => s + r.bunches, 0);
    const totalHk = filled.reduce((s, r) => s + r.hk, 0);
    const totalHarvestHa = filled.reduce((s, r) => s + r.harvestHa, 0);

    const avg = (getter: (r: typeof filled[number]) => number | null, dec = 2) => {
      if (!hasActual) return null;
      const vals = filled.map(getter).filter((v): v is number => v !== null);
      if (vals.length === 0) return null;
      return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(dec));
    };

    return {
      month,
      monthLabel: label,
      actualTon,
      budgetTon,
      bjr: hasActual && totalBunches > 0 ? Number(((actualTon! * 1000) / totalBunches).toFixed(2)) : null,
      rotation: avg((r) => r.rotation, 2),
      kgPerHk: hasActual && totalHk > 0 ? Math.round((actualTon! * 1000) / totalHk) : null,
      haPerHk: hasActual && totalHk > 0 ? Number((totalHarvestHa / totalHk).toFixed(2)) : null,
      jjgPerPalm: avg((r) => r.jjgPerPalm, 2),
      akp: avg((r) => r.akp, 1),
      siapBorong: avg((r) => r.siapBorong, 1),
      restanTon: hasActual ? Number(filled.reduce((s, r) => s + (r.restanTon ?? 0), 0).toFixed(1)) : null,
      rainfallMm: avg((r) => r.rainfallMm, 0),
    };
  });
}

export function computeFertilizerSummary(
  dataset: EstateDataset,
  afdeling: AfdelingFilter
): {
  byType: FertilizerTypeAgg[];
  statusCounts: Record<FertilizerStatus, number>;
  totalRecords: number;
  completedPct: number;
} {
  const scoped =
    afdeling === 'ALL'
      ? dataset.fertilizerLogs
      : dataset.fertilizerLogs.filter((l) => l.afdeling === afdeling);

  const types: FertilizerType[] = ['NPK 13', 'MOP', 'DOLOMITE', 'RP', 'UREA', 'HGFB'];
  const byType: FertilizerTypeAgg[] = types.map((type) => {
    const matches = scoped.filter((l) => l.fertilizerType === type);
    const programTon = Number(matches.reduce((s, l) => s + l.programTon, 0).toFixed(1));
    const actualTon = Number(matches.reduce((s, l) => s + l.actualTon, 0).toFixed(1));
    const achievementPct = programTon > 0 ? Number(((actualTon / programTon) * 100).toFixed(1)) : 0;
    return { type, programTon, actualTon, achievementPct };
  });

  const statusCounts: Record<FertilizerStatus, number> = {
    Selesai: 0,
    Sebagian: 0,
    Belum: 0,
  };
  for (const log of scoped) {
    statusCounts[log.status]++;
  }
  const totalRecords = scoped.length;
  const completedPct =
    totalRecords > 0 ? Number(((statusCounts.Selesai / totalRecords) * 100).toFixed(1)) : 0;

  return { byType, statusCounts, totalRecords, completedPct };
}

export function computeCostSummary(
  dataset: EstateDataset,
  afdeling: AfdelingFilter
): CostCategoryAgg[] {
  const scoped =
    afdeling === 'ALL'
      ? dataset.costRecords
      : dataset.costRecords.filter((c) => c.afdeling === afdeling);

  const categories: CostCategory[] = ['Produksi', 'Pemupukan', 'Pemeliharaan', 'Umum', 'Infrastruktur'];
  return categories.map((category) => {
    const rows = scoped.filter((c) => c.category === category);
    const budgetRpJuta = Math.round(rows.reduce((s, r) => s + r.budgetRpJuta, 0));
    const actualRpJuta = Math.round(rows.reduce((s, r) => s + r.actualRpJuta, 0));
    return {
      category,
      budgetRpJuta,
      actualRpJuta,
      varianceRpJuta: actualRpJuta - budgetRpJuta,
    };
  });
}

export function computeMaintenanceByType(
  dataset: EstateDataset,
  afdeling: AfdelingFilter,
  upToMonth: number
): Record<
  MaintenanceWorkType,
  {
    series: { monthLabel: string; programHa: number; actualHa: number }[];
    totalProgramHa: number;
    totalActualHa: number;
    achievementPct: number;
  }
> {
  const workTypes: MaintenanceWorkType[] = [
    'Perawatan Jalan Panen',
    'Rawat Piringan',
    'Semprot Gawangan',
  ];

  const result = {} as Record<
    MaintenanceWorkType,
    {
      series: { monthLabel: string; programHa: number; actualHa: number }[];
      totalProgramHa: number;
      totalActualHa: number;
      achievementPct: number;
    }
  >;

  for (const wt of workTypes) {
    const months = Math.min(upToMonth, 10);
    const series = [];
    let totalProgramHa = 0;
    let totalActualHa = 0;

    for (let m = 1; m <= months; m++) {
      const rows = dataset.maintenanceMonthly.filter(
        (r) =>
          r.workType === wt &&
          r.month === m &&
          (afdeling === 'ALL' || r.afdeling === afdeling)
      );
      const programHa = rows.reduce((s, r) => s + r.programHa, 0);
      const actualHa = rows.reduce((s, r) => s + r.actualHa, 0);
      totalProgramHa += programHa;
      totalActualHa += actualHa;
      series.push({ monthLabel: MONTH_LABELS[m - 1], programHa, actualHa });
    }

    result[wt] = {
      series,
      totalProgramHa,
      totalActualHa,
      achievementPct:
        totalProgramHa > 0 ? Number(((totalActualHa / totalProgramHa) * 100).toFixed(1)) : 0,
    };
  }

  return result;
}

export function computeManagementSummary(
  kpis: DashboardKpis,
  afdBreakdown: AfdelingPerformanceItem[],
  fertSummary: ReturnType<typeof computeFertilizerSummary>,
  filters: DashboardFilters
): ManagementSummary {
  const diffTon = Number((kpis.actualTon - kpis.budgetTon).toFixed(1));
  const isOnTarget = kpis.achievementPct >= 100;
  const sortedAfd = [...afdBreakdown].sort((a, b) => b.actualTon - a.actualTon);
  const top = sortedAfd[0] ?? { afdeling: 'AFD 2' as AfdelingCode, actualTon: 0 };

  return {
    headline: isOnTarget
      ? 'Produksi melampaui target budget'
      : 'Produksi belum mencapai budget',
    subtext: isOnTarget
      ? `Capaian ${formatIdNumber(kpis.achievementPct, 1)}% dari budget ${filters.period}. Surplus ${formatIdNumber(Math.abs(diffTon), 1)} ton di atas budget.`
      : `Capaian ${formatIdNumber(kpis.achievementPct, 1)}% dari budget ${filters.period}. Selisih ${formatIdNumber(Math.abs(diffTon), 1)} ton di bawah budget.`,
    isOnTarget,
    topAfdeling: top.afdeling,
    topAfdelingTon: top.actualTon,
    costVarianceRpJuta: kpis.costVarianceRpJuta,
    fertilizerCompletedPct: fertSummary.completedPct,
    fertilizerDoneCount: fertSummary.statusCounts.Selesai,
    fertilizerPartialCount: fertSummary.statusCounts.Sebagian,
    fertilizerTotalCount: fertSummary.totalRecords,
  };
}

export function exportRowsToCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const escapeCell = (val: string | number | null | undefined): string => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
}
