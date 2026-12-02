import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Coins,
  FileSpreadsheet,
  Gauge,
  Grid2x2,
  Layers,
  Presentation,
  Printer,
  Scale,
  Sprout,
  Target,
  TrendingUp,
} from 'lucide-react';
import { DashboardFilters, EstateDataset, NavModuleId } from '../types/estate';
import {
  computeAfdelingBreakdown,
  computeBelowBudgetBlocks,
  computeBelowLastYearBlocks,
  computeCostSummary,
  computeDashboardKpis,
  computeFertilizerSummary,
  computeMaintenanceByType,
  computeManagementSummary,
  computeMonthlySeries,
  formatIdCurrencyRp,
  formatIdNumber,
} from '../utils/estateCalculations';
import { FilterBar } from '../components/FilterBar';
import { MONTH_LABELS } from '../data/seedEstateData';

interface DashboardViewProps {
  dataset: EstateDataset;
  filters: DashboardFilters;
  onChangeFilters: (next: DashboardFilters) => void;
  onNavigate: (module: NavModuleId) => void;
  onOpenPresentation: () => void;
  isCloudSynced: boolean;
}

const CHART_PALETTE = ['#9E1C35', '#D95D39', '#2F6F5E', '#B78436', '#5F4B8B', '#64748B'];

interface MiniTrendCardProps {
  kicker: string;
  title: string;
  subtitle: string;
  unit: string;
  data: { monthLabel: string; value: number | null; secondary?: number | null }[];
  secondaryLabel?: string;
  primaryLabel: string;
  decimals?: number;
  barMode?: boolean;
  color?: string;
}

const MiniTrendCard: React.FC<MiniTrendCardProps> = ({
  kicker,
  title,
  subtitle,
  unit,
  data,
  secondaryLabel,
  primaryLabel,
  decimals = 2,
  barMode = false,
  color = '#9E1C35',
}) => {
  const [expanded, setExpanded] = useState(false);
  const filled = data.filter((d) => d.value !== null);
  const latest = filled[filled.length - 1];

  return (
    <article className="bg-white rounded-2xl border border-[#EBE2DF] p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[10px] font-bold tracking-[0.1em] text-[#9E1C35]">{kicker}</div>
            <h3 className="mt-0.5 text-[15px] font-bold text-[#1F1518]">{title}</h3>
            <p className="text-xs text-[#6B5A5F] mt-0.5">{subtitle}</p>
          </div>
          {latest && (
            <div className="text-right shrink-0">
              <div className="text-[10px] font-medium text-[#7A686D]">Terakhir ({latest.monthLabel})</div>
              <div className="text-sm font-bold font-data text-[#1F1518]">
                {formatIdNumber(latest.value ?? 0, decimals)}{' '}
                <span className="text-[11px] font-sans font-medium text-[#6B5A5F]">{unit}</span>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 h-[185px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {barMode ? (
              <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E6" vertical={false} />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: '#6B5A5F' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#7A686D' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: unknown) => [
                    `${formatIdNumber(Number(v ?? 0), decimals)} ${unit}`,
                    primaryLabel,
                  ]}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E7DCD9',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="value" name={primaryLabel} fill={color} radius={[5, 5, 0, 0]} maxBarSize={24} />
              </BarChart>
            ) : (
              <LineChart data={data} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E6" vertical={false} />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: '#6B5A5F' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#7A686D' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: unknown, name: unknown) => [
                    `${formatIdNumber(Number(v ?? 0), decimals)} ${unit}`,
                    String(name),
                  ]}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E7DCD9',
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  name={primaryLabel}
                  stroke={color}
                  strokeWidth={2.4}
                  dot={{ r: 3.5, fill: color, strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                  connectNulls={false}
                />
                {secondaryLabel && (
                  <Line
                    type="monotone"
                    dataKey="secondary"
                    name={secondaryLabel}
                    stroke="#D96B38"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={{ r: 3, fill: '#D96B38', strokeWidth: 0 }}
                    connectNulls={false}
                  />
                )}
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      <div className="mt-3 pt-2.5 border-t border-[#F2EAE8]">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#8C1D35] hover:text-[#6B1225] cursor-pointer"
        >
          <span>Lihat angka bulanan</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {expanded && (
          <div className="mt-2.5 grid grid-cols-5 gap-1.5 text-[11px]">
            {data.map((pt) => (
              <div key={pt.monthLabel} className="rounded-lg bg-[#FAF6F5] px-2 py-1.5 text-center">
                <div className="text-[#7A686D] font-medium">{pt.monthLabel}</div>
                <div className="font-data font-semibold text-[#1F1518] mt-0.5">
                  {pt.value !== null ? formatIdNumber(pt.value, decimals) : '—'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  dataset,
  filters,
  onChangeFilters,
  onNavigate,
  onOpenPresentation,
  isCloudSynced,
}) => {
  const [afdMetricMode, setAfdMetricMode] = useState<'ton' | 'tonHa'>('ton');

  const kpis = useMemo(() => computeDashboardKpis(dataset, filters), [dataset, filters]);
  const belowBudget = useMemo(
    () => computeBelowBudgetBlocks(dataset.blocks, filters.afdeling, 10),
    [dataset.blocks, filters.afdeling]
  );
  const belowLastYear = useMemo(
    () => computeBelowLastYearBlocks(dataset.blocks, filters.afdeling, 10),
    [dataset.blocks, filters.afdeling]
  );
  const afdBreakdown = useMemo(
    () => computeAfdelingBreakdown(dataset, filters),
    [dataset, filters]
  );
  const monthlySeries = useMemo(
    () => computeMonthlySeries(dataset, filters.year, filters.afdeling, 12),
    [dataset, filters.year, filters.afdeling]
  );
  const activeMonthSeries = useMemo(
    () => monthlySeries.slice(0, Math.min(filters.month, 10)),
    [monthlySeries, filters.month]
  );
  const fertSummary = useMemo(
    () => computeFertilizerSummary(dataset, filters.afdeling),
    [dataset, filters.afdeling]
  );
  const costSummary = useMemo(
    () => computeCostSummary(dataset, filters.afdeling),
    [dataset, filters.afdeling]
  );
  const maintenanceByType = useMemo(
    () => computeMaintenanceByType(dataset, filters.afdeling, filters.month),
    [dataset, filters.afdeling, filters.month]
  );
  const managementSummary = useMemo(
    () => computeManagementSummary(kpis, afdBreakdown, fertSummary, filters),
    [kpis, afdBreakdown, fertSummary, filters]
  );

  const yearlyChartData = useMemo(() => {
    const years = [2020, 2021, 2022, 2023, 2024, 2025, 2026];
    return years.map((yr) => {
      const rows = dataset.yearlyHistory.filter(
        (h) => h.year === yr && (filters.afdeling === 'ALL' || h.afdeling === filters.afdeling)
      );
      return {
        year: String(yr),
        actualTon: rows.reduce((s, r) => s + r.actualTon, 0),
        budgetTon: rows.reduce((s, r) => s + r.budgetTon, 0),
      };
    });
  }, [dataset.yearlyHistory, filters.afdeling]);

  const attendanceSummary = useMemo(() => {
    const scoped =
      filters.afdeling === 'ALL'
        ? dataset.attendanceRecords
        : dataset.attendanceRecords.filter((r) => r.afdeling === filters.afdeling);
    const counts: Record<string, number> = {
      Hadir: 0,
      Izin: 0,
      Sakit: 0,
      Cuti: 0,
      Alpa: 0,
      Libur: 0,
    };
    scoped.forEach((r) => {
      counts[r.status] = (counts[r.status] ?? 0) + 1;
    });
    return {
      total: scoped.length,
      entries: Object.entries(counts).map(([name, value]) => ({ name, value })),
    };
  }, [dataset.attendanceRecords, filters.afdeling]);

  const rkbControlTower = useMemo(() => {
    const rkb = dataset.workPlans.filter(
      (w) =>
        w.planType === 'RKB' &&
        (filters.afdeling === 'ALL' || w.afdeling === filters.afdeling || w.afdeling === 'Estate')
    );
    const pagu = rkb.reduce((s, w) => s + w.budgetRp, 0);
    const actual = rkb.reduce((s, w) => s + w.actualRp, 0);
    const overCount = rkb.filter((w) => w.actualRp > w.budgetRp).length;
    return { pagu, actual, variance: actual - pagu, overCount };
  }, [dataset.workPlans, filters.afdeling]);

  const tickerItems = [
    `Produksi ${filters.period}: ${formatIdNumber(kpis.actualTon, 1)} Ton`,
    `Capaian ${formatIdNumber(kpis.achievementPct, 1)}%`,
    `BJR ${formatIdNumber(kpis.bjrKgPerJjg, 2)} Kg/Jjg`,
    `Biaya ${formatIdNumber(kpis.costRpPerKg, 0)} Rp/Kg`,
    `Rp/Ha ${formatIdNumber(kpis.costRpPerHa, 0)}`,
    `Pupuk selesai ${fertSummary.statusCounts.Selesai} dari ${fertSummary.totalRecords} jadwal`,
    `${dataset.blocks.length} blok · ${dataset.estate.afdelingCount} Afdeling · ${formatIdNumber(kpis.totalHa, 0)} Ha`,
  ];

  const kpiCards = [
    {
      label: 'Produksi Aktual',
      value: formatIdNumber(kpis.actualTon, 1),
      unit: 'Ton',
      caption: `Realisasi TBS ${filters.period}`,
      icon: Sprout,
    },
    {
      label: 'Capaian Produksi',
      value: formatIdNumber(kpis.achievementPct, 1),
      unit: '%',
      caption: 'Aktual dibanding budget',
      icon: ArrowUpRight,
    },
    {
      label: 'Produktivitas',
      value: formatIdNumber(kpis.productivityTonHa, 2),
      unit: 'Ton/Ha',
      caption: 'Tonase / luas produktif',
      icon: Grid2x2,
    },
    {
      label: 'BJR',
      value: formatIdNumber(kpis.bjrKgPerJjg, 2),
      unit: 'Kg/Jjg',
      caption: 'Kg TBS / jumlah janjang',
      icon: Scale,
    },
    {
      label: 'Prestasi Panen',
      value: formatIdNumber(kpis.harvestKgPerHk, 0),
      unit: 'Kg/HK',
      caption: 'Kg TBS / HK panen',
      icon: TrendingUp,
    },
    {
      label: 'AKP',
      value: formatIdNumber(kpis.akpPct, 1),
      unit: '%',
      caption: 'Tertimbang luas panen',
      icon: Target,
    },
    {
      label: 'Biaya Aktual',
      value: formatIdNumber(kpis.costRpPerKg, 0),
      unit: 'Rp/Kg',
      caption: 'Total biaya / produksi TBS',
      icon: Coins,
    },
    {
      label: 'Biaya per Hektare',
      value: formatIdNumber(kpis.costRpPerHa, 0),
      unit: 'Rp/Ha',
      caption: 'Biaya / luas produktif',
      icon: Layers,
    },
  ];

  const fertStatusData = [
    { name: 'Selesai', value: fertSummary.statusCounts.Selesai, color: '#2F6F5E' },
    { name: 'Sebagian', value: fertSummary.statusCounts.Sebagian, color: '#D97706' },
    { name: 'Belum', value: fertSummary.statusCounts.Belum, color: '#BE123C' },
  ];

  const fruitTotal = dataset.fruitQuality.reduce((s, f) => s + f.count, 0);

  return (
    <div className="space-y-5 pb-8">
      {/* Highlights Marquee Strip */}
      <div
        aria-label="Informasi kinerja berjalan"
        className="rounded-xl overflow-hidden flex items-center bg-[#7D182D] text-white shadow-2xs no-print"
      >
        <div className="px-3.5 py-2 bg-[#E99E66] text-[#2A1116] text-[11px] font-extrabold tracking-wider flex items-center gap-1.5 shrink-0 z-10">
          <Activity className="w-3.5 h-3.5" aria-hidden="true" />
          <span>HIGHLIGHTS</span>
        </div>
        <div className="relative flex-1 overflow-hidden py-2">
          <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-[#7D182D] to-transparent z-10" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-[#7D182D] to-transparent z-10" aria-hidden="true" />
          <div className="animate-estate-ticker flex items-center gap-8 pl-4 text-xs font-medium text-white/95">
            {[...tickerItems, ...tickerItems].map((item, i) => (
              <span key={i} className="inline-flex items-center gap-2 whitespace-nowrap font-data">
                <span className="text-[#F3B09D]" aria-hidden="true">•</span>
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="hidden sm:block px-3 py-2 bg-[#4A0E1B] text-[10px] font-bold tracking-wider text-white/90 shrink-0 z-10">
          {isCloudSynced ? 'CLOUD' : 'SIMULASI'}
        </div>
      </div>

      {/* Title & Executive Actions Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.12em] text-[#9E1C35]">
            CORE ESTATE / {filters.afdeling === 'ALL' ? 'TOTAL ESTATE' : filters.afdeling}
          </div>
          <h1 className="mt-1 text-2xl lg:text-3xl font-extrabold tracking-tight text-[#1F1518]">
            Dashboard Estate
          </h1>
          <p className="mt-1 text-sm text-[#6B5A5F]">
            Executive Dashboard · Analisis kinerja perkebunan kelapa sawit dalam satu tampilan
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={() => onNavigate('master_excel')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#B3243B] hover:bg-[#931B2F] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
            <span>Upload / Unduh Excel</span>
          </button>
          <button
            type="button"
            onClick={onOpenPresentation}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6E1629] hover:bg-[#571020] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Presentation className="w-4 h-4" aria-hidden="true" />
            <span>Mode Presentasi</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#FAF4F2] text-[#2A191D] border border-[#E2D5D2] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Cetak / Simpan PDF</span>
          </button>
        </div>
      </div>

      {/* Hero Executive Operational Banner */}
      <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#4D1020] via-[#811A31] to-[#B54334] text-white shadow-sm">
        <div className="relative z-10 p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="text-[11px] font-semibold tracking-[0.12em] text-[#F9D5C6]">
              CORE ESTATE · MANAGEMENT PERFORMANCE CENTER
            </div>
            <h2 className="mt-2 text-2xl lg:text-[32px] font-extrabold tracking-tight leading-tight text-balance">
              Dashboard Operasional Estate
            </h2>
            <p className="mt-2.5 text-sm text-white/85 leading-relaxed">
              Produksi, produktivitas, pemupukan, biaya, tenaga kerja, dan unit kebun — seluruh indikator operasional dalam satu kendali.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium text-white/90">
              <span>{dataset.estate.region}</span>
              <span aria-hidden="true" className="text-white/45">·</span>
              <span className="font-data">{formatIdNumber(kpis.totalHa, 0)} Ha</span>
              <span aria-hidden="true" className="text-white/45">·</span>
              <span>{dataset.estate.afdelingCount} Afdeling</span>
              <span aria-hidden="true" className="text-white/45">·</span>
              <span className="font-data">{dataset.blocks.length} Blok</span>
              <span aria-hidden="true" className="text-white/45">·</span>
              <span>BI / SBI / YTH</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-4 shrink-0">
            <div className="text-left lg:text-right">
              <div className="text-xs font-bold tracking-wider text-[#FDE8D8]">
                {MONTH_LABELS[filters.month - 1].toUpperCase()} {filters.year} · {filters.period}
              </div>
              <div className="text-xs text-white/75 font-data mt-0.5">
                {dataset.blocks.length} blok · {dataset.monthlyProduction.length} catatan bulanan
              </div>
            </div>
            <div className="w-full sm:w-56 h-32 rounded-2xl overflow-hidden border border-white/20 shadow-lg bg-[#3A0C18]">
              <img
                src="/src/assets/images/palm_fruit_hero_1796048236271.jpg"
                alt="Buah kelapa sawit segar (Tandan Buah Segar)"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <FilterBar filters={filters} onChange={onChangeFilters} />

      {/* 8-Card Executive KPI Grid */}
      <section aria-label="Indikator kinerja utama" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.label}
              className="bg-white rounded-2xl border border-[#EBE2DF] p-5 hover:border-[#D9B8BF] transition-colors flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#5C494E]">{card.label}</span>
                <div className="w-8 h-8 rounded-xl bg-[#FDF2F4] text-[#9E1C35] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <strong className="text-2xl font-extrabold font-data tracking-tight text-[#1F1518]">
                  {card.value}
                </strong>
                <span className="text-xs font-semibold text-[#7A686D]">{card.unit}</span>
              </div>
              <p className="mt-1.5 text-[11px] text-[#7A686D]">{card.caption}</p>
            </article>
          );
        })}
      </section>

      {/* Prioritas Evaluasi Produktivitas Blok */}
      <section className="space-y-3">
        <div className="text-xs font-bold tracking-wide text-[#6B5A5F]">
          Prioritas evaluasi produktivitas blok
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {/* Table 1: Below Budget */}
          <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#1F1518]">Blok Ton/Ha di bawah Budget</h2>
                <p className="text-xs text-[#6B5A5F] mt-0.5">
                  {filters.year} · {filters.period} · {filters.afdeling === 'ALL' ? 'TOTAL ESTATE' : filters.afdeling}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('peta_gis')}
                className="text-xs font-semibold text-[#9E1C35] hover:underline cursor-pointer whitespace-nowrap"
              >
                Lihat di Peta GIS
              </button>
            </div>
            <p className="mt-2 text-xs text-[#7A686D]">
              Urutan deviasi negatif terbesar. Ton/Ha = tonase ÷ luas blok.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EFE6E4] text-[#7A686D]">
                    <th className="py-2.5 pr-3 font-semibold">Blok / AFD</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Aktual Ton/Ha</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Budget Ton/Ha</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Gap</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EEEC]">
                  {belowBudget.rows.map((row) => (
                    <tr key={row.code} className="hover:bg-[#FCF9F8]">
                      <td className="py-2.5 pr-3">
                        <strong className="font-bold text-[#1F1518]">{row.code}</strong>
                        <span className="ml-2 text-[#7A686D]">{row.afdeling}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-data text-[#1F1518]">
                        {formatIdNumber(row.actualTonHa, 2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-data text-[#6B5A5F]">
                        {formatIdNumber(row.comparatorTonHa, 2)}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-data font-bold text-[#BE123C]">
                        {formatIdNumber(row.gapPct, 1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[11px] text-[#7A686D]">
              {belowBudget.totalBelow} blok di bawah budget · {belowBudget.incompleteCount} blok data belum lengkap.
            </p>
          </div>

          {/* Table 2: Below Last Year */}
          <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
            <div>
              <h2 className="text-base font-bold text-[#1F1518]">Blok Ton/Ha di bawah Tahun Lalu</h2>
              <p className="text-xs text-[#6B5A5F] mt-0.5">
                {filters.year} vs {filters.year - 1} · {filters.period} ·{' '}
                {filters.afdeling === 'ALL' ? 'TOTAL ESTATE' : filters.afdeling}
              </p>
            </div>
            <p className="mt-2 text-xs text-[#7A686D]">
              Urutan penurunan produktivitas terbesar dibanding bulan yang sama tahun lalu.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EFE6E4] text-[#7A686D]">
                    <th className="py-2.5 pr-3 font-semibold">Blok / AFD</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Aktual Ton/Ha</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Tahun Lalu</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Gap YoY</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EEEC]">
                  {belowLastYear.rows.length > 0 ? (
                    belowLastYear.rows.map((row) => (
                      <tr key={row.code} className="hover:bg-[#FCF9F8]">
                        <td className="py-2.5 pr-3">
                          <strong className="font-bold text-[#1F1518]">{row.code}</strong>
                          <span className="ml-2 text-[#7A686D]">{row.afdeling}</span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-data text-[#1F1518]">
                          {formatIdNumber(row.actualTonHa, 2)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-data text-[#6B5A5F]">
                          {formatIdNumber(row.comparatorTonHa, 2)}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-data font-bold text-[#B45309]">
                          {formatIdNumber(row.gapPct, 1)}%
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-[#7A686D]">
                        Tidak ada blok di bawah pembanding tahun lalu.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[11px] text-[#7A686D]">
              {belowLastYear.totalBelow} blok di bawah tahun lalu · {belowLastYear.incompleteCount} blok belum memiliki pembanding.
            </p>
          </div>
        </div>
      </section>

      {/* Ringkasan Eksekutif Periode Aktif */}
      <section
        aria-label="Ringkasan eksekutif periode aktif"
        className="bg-white rounded-2xl border border-[#EBE2DF] p-5 lg:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#F2EAE8]">
          <div>
            <div className="text-[11px] font-bold tracking-[0.1em] text-[#9E1C35]">
              RINGKASAN MANAJEMEN · {filters.period} {filters.year}
            </div>
            <h2 className="mt-1 text-lg font-extrabold text-[#1F1518]">
              {managementSummary.headline}
            </h2>
            <p className="text-xs text-[#6B5A5F] mt-0.5">{managementSummary.subtext}</p>
          </div>
          <span className="text-[11px] font-medium text-[#7A686D]">
            Analisis deskriptif otomatis
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 divide-y md:divide-y-0 md:divide-x divide-[#F2EAE8]">
          <div className="pt-2 md:pt-0 md:pr-4">
            <div className="text-xs text-[#7A686D]">Afdeling produksi terbesar</div>
            <div className="mt-1 text-xl font-extrabold text-[#1F1518]">
              {managementSummary.topAfdeling}
            </div>
            <div className="mt-0.5 text-xs text-[#5C494E] font-data">
              {formatIdNumber(managementSummary.topAfdelingTon, 1)} ton TBS pada periode ini
            </div>
          </div>

          <div className="pt-3 md:pt-0 md:px-4">
            <div className="text-xs text-[#7A686D]">Selisih biaya terhadap budget</div>
            <div
              className={`mt-1 text-xl font-extrabold font-data ${
                managementSummary.costVarianceRpJuta <= 0 ? 'text-[#15803D]' : 'text-[#BE123C]'
              }`}
            >
              {managementSummary.costVarianceRpJuta <= 0 ? '' : '+'}
              {formatIdNumber(managementSummary.costVarianceRpJuta, 0)}{' '}
              <span className="text-xs font-sans font-semibold">Rp juta</span>
            </div>
            <div className="mt-0.5 text-xs text-[#5C494E]">
              {managementSummary.costVarianceRpJuta <= 0
                ? `Efisiensi sebesar Rp ${formatIdNumber(Math.abs(managementSummary.costVarianceRpJuta), 0)} juta di bawah budget`
                : `Melebihi budget sebesar Rp ${formatIdNumber(managementSummary.costVarianceRpJuta, 0)} juta`}
            </div>
          </div>

          <div className="pt-3 md:pt-0 md:pl-4">
            <div className="text-xs text-[#7A686D]">Pemupukan s.d. bulan terpilih</div>
            <div className="mt-1 text-xl font-extrabold font-data text-[#1F1518]">
              {formatIdNumber(managementSummary.fertilizerCompletedPct, 1)}%{' '}
              <span className="text-xs font-sans font-semibold text-[#5C494E]">selesai</span>
            </div>
            <div className="mt-0.5 text-xs text-[#5C494E]">
              {managementSummary.fertilizerDoneCount} selesai, {managementSummary.fertilizerPartialCount} sebagian dari{' '}
              {managementSummary.fertilizerTotalCount} jadwal
            </div>
          </div>
        </div>
      </section>

      {/* Monitoring Bulanan Operasional Panen (8 Trend Charts) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold tracking-[0.1em] text-[#9E1C35]">
              MONITORING KINERJA PANEN
            </div>
            <h2 className="text-lg font-extrabold text-[#1F1518]">
              Monitoring Bulanan · Operasional Panen
            </h2>
            <p className="text-xs text-[#6B5A5F]">
              Tahun {filters.year} · Jan–{MONTH_LABELS[Math.min(filters.month, 10) - 1]} ·{' '}
              {filters.afdeling === 'ALL' ? 'Semua AFD' : filters.afdeling}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <MiniTrendCard
            kicker="MONITORING BULANAN"
            title="Trend BJR"
            subtitle="Berat janjang rata-rata · Kg per janjang"
            unit="Kg/Jjg"
            primaryLabel="BJR"
            decimals={2}
            color="#9E1C35"
            data={activeMonthSeries.map((m) => ({ monthLabel: m.monthLabel, value: m.bjr }))}
          />
          <MiniTrendCard
            kicker="MONITORING BULANAN"
            title="Trend Rotasi"
            subtitle="Rata-rata rotasi panen tercatat"
            unit="Kali"
            primaryLabel="Rotasi"
            decimals={2}
            color="#C84B31"
            data={activeMonthSeries.map((m) => ({ monthLabel: m.monthLabel, value: m.rotation }))}
          />
          <MiniTrendCard
            kicker="MONITORING BULANAN"
            title="Trend Kg/HK"
            subtitle="Produksi aktual dibagi HK panen"
            unit="Kg/HK"
            primaryLabel="Kg/HK"
            decimals={0}
            color="#2F6F5E"
            data={activeMonthSeries.map((m) => ({ monthLabel: m.monthLabel, value: m.kgPerHk }))}
          />
          <MiniTrendCard
            kicker="MONITORING BULANAN"
            title="Trend Ha/HK"
            subtitle="Cakupan luas panen per HK"
            unit="Ha/HK"
            primaryLabel="Ha/HK"
            decimals={2}
            color="#7B2D42"
            data={activeMonthSeries.map((m) => ({ monthLabel: m.monthLabel, value: m.haPerHk }))}
          />
          <MiniTrendCard
            kicker="MONITORING BULANAN"
            title="Trend Jjg/Pkk"
            subtitle="Kerapatan janjang panen per pokok"
            unit="Jjg/Pkk"
            primaryLabel="Jjg/Pkk"
            decimals={2}
            color="#B78436"
            data={activeMonthSeries.map((m) => ({ monthLabel: m.monthLabel, value: m.jjgPerPalm }))}
          />
          <MiniTrendCard
            kicker="MONITORING BULANAN"
            title="AKP & Siap Borong"
            subtitle="Angka Kerapatan Panen dibanding kesiapan borong"
            unit="%"
            primaryLabel="AKP"
            secondaryLabel="Siap Borong"
            decimals={1}
            color="#9E1C35"
            data={activeMonthSeries.map((m) => ({
              monthLabel: m.monthLabel,
              value: m.akp,
              secondary: m.siapBorong,
            }))}
          />
          <MiniTrendCard
            kicker="MONITORING BULANAN"
            title="Trend Restan"
            subtitle="Tonase TBS belum terangkut di akhir hari"
            unit="Ton"
            primaryLabel="Restan"
            decimals={1}
            barMode
            color="#BE123C"
            data={activeMonthSeries.map((m) => ({ monthLabel: m.monthLabel, value: m.restanTon }))}
          />
          <MiniTrendCard
            kicker="MONITORING BULANAN"
            title="Trend Curah Hujan"
            subtitle="Curah hujan bulanan estate (mm)"
            unit="mm"
            primaryLabel="Curah Hujan"
            decimals={0}
            barMode
            color="#2B6CB0"
            data={activeMonthSeries.map((m) => ({ monthLabel: m.monthLabel, value: m.rainfallMm }))}
          />
        </div>
      </section>

      {/* Prestasi Pemeliharaan per Jenis Pekerjaan */}
      <section className="space-y-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.1em] text-[#9E1C35]">
            PEMELIHARAAN KEBUN
          </div>
          <h2 className="text-lg font-extrabold text-[#1F1518]">
            Prestasi Pemeliharaan per Jenis Pekerjaan
          </h2>
          <p className="text-xs text-[#6B5A5F]">
            Realisasi dibanding program satuan Ha · Jan–{MONTH_LABELS[Math.min(filters.month, 10) - 1]} {filters.year}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {(['Perawatan Jalan Panen', 'Rawat Piringan', 'Semprot Gawangan'] as const).map((wt) => {
            const agg = maintenanceByType[wt];
            return (
              <article key={wt} className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
                <div className="text-[10px] font-bold tracking-[0.1em] text-[#9E1C35]">
                  PEMELIHARAAN · PER JENIS
                </div>
                <h3 className="mt-0.5 text-[15px] font-bold text-[#1F1518]">{wt}</h3>
                <div className="mt-3 flex items-baseline justify-between gap-2 pb-3 border-b border-[#F2EAE8]">
                  <div>
                    <div className="text-[10px] text-[#7A686D]">REALISASI S.D. {MONTH_LABELS[Math.min(filters.month, 10) - 1].toUpperCase()}</div>
                    <strong className="text-lg font-extrabold font-data text-[#1F1518]">
                      {formatIdNumber(agg.totalActualHa, 0)} Ha
                    </strong>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-[#7A686D]">CAPAIAN</div>
                    <strong className="text-lg font-extrabold font-data text-[#2F6F5E]">
                      {formatIdNumber(agg.achievementPct, 1)}%
                    </strong>
                  </div>
                </div>
                <div className="mt-3 h-[170px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={agg.series} margin={{ top: 6, right: 4, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E6" vertical={false} />
                      <XAxis dataKey="monthLabel" tick={{ fontSize: 10, fill: '#6B5A5F' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: '#7A686D' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E7DCD9', fontSize: 12 }} />
                      <Bar dataKey="programHa" name="Program (Ha)" fill="#E6D5D1" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="actualHa" name="Realisasi (Ha)" fill="#9E1C35" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Control Tower RKT · RKB · RKH Banner */}
      <section className="rounded-2xl bg-[#2A111A] text-white p-5 lg:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-[10px] font-bold tracking-[0.14em] text-[#F3B09D]">
            CONTROL TOWER / RKT · RKB · RKH
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <strong className="text-base lg:text-lg font-extrabold">
              Kontrol Biaya Kerja {MONTH_LABELS[filters.month - 1]} {filters.year}
            </strong>
            <span className="text-xs font-bold tracking-wider text-emerald-300">
              · {rkbControlTower.variance <= 0 ? 'TERKENDALI' : 'PERLU EVALUASI'}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-white/75 font-data leading-relaxed">
            Pagu: {formatIdCurrencyRp(rkbControlTower.pagu)} · Aktual kerja:{' '}
            {formatIdCurrencyRp(rkbControlTower.actual)} · Selisih:{' '}
            {formatIdCurrencyRp(rkbControlTower.variance)} · {rkbControlTower.overCount} kegiatan melebihi pagu bulan
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('monitoring_mingguan')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#C82342] to-[#E25A3C] text-white text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
        >
          <Gauge className="w-4 h-4" aria-hidden="true" />
          <span>Lihat Monitoring Mingguan</span>
        </button>
      </section>

      {/* Monitoring Produksi & Komposisi */}
      <section className="space-y-3">
        <div className="text-xs font-bold tracking-wide text-[#6B5A5F]">
          Monitoring produksi &amp; komposisi
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {/* Produksi per Afdeling */}
          <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#1F1518]">Produksi per Afdeling</h3>
                <p className="text-xs text-[#6B5A5F]">
                  Perbandingan aktual AFD · {filters.period}
                </p>
              </div>
              <div
                role="group"
                aria-label="Pilih indikator grafik afdeling"
                className="inline-flex items-center p-1 rounded-xl bg-[#FAF5F3] border border-[#EBE2DF]"
              >
                <button
                  type="button"
                  aria-pressed={afdMetricMode === 'ton'}
                  onClick={() => setAfdMetricMode('ton')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                    afdMetricMode === 'ton' ? 'bg-[#9E1C35] text-white' : 'text-[#5C494E]'
                  }`}
                >
                  Volume (Ton)
                </button>
                <button
                  type="button"
                  aria-pressed={afdMetricMode === 'tonHa'}
                  onClick={() => setAfdMetricMode('tonHa')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                    afdMetricMode === 'tonHa' ? 'bg-[#9E1C35] text-white' : 'text-[#5C494E]'
                  }`}
                >
                  Produktivitas (Ton/Ha)
                </button>
              </div>
            </div>

            <div className="mt-4 h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={afdBreakdown} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E6" vertical={false} />
                  <XAxis dataKey="afdeling" tick={{ fontSize: 12, fill: '#3F2E33', fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#7A686D' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: unknown) => [
                      afdMetricMode === 'ton'
                        ? `${formatIdNumber(Number(v ?? 0), 1)} Ton TBS`
                        : `${formatIdNumber(Number(v ?? 0), 2)} Ton/Ha`,
                      afdMetricMode === 'ton' ? 'Aktual' : 'Produktivitas',
                    ]}
                    contentStyle={{ borderRadius: 12, border: '1px solid #E7DCD9', fontSize: 12 }}
                  />
                  <Bar
                    dataKey={afdMetricMode === 'ton' ? 'actualTon' : 'tonPerHa'}
                    radius={[8, 8, 0, 0]}
                    maxBarSize={52}
                  >
                    {afdBreakdown.map((entry, idx) => (
                      <Cell key={entry.afdeling} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Komposisi Produksi Donut */}
          <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
            <div>
              <h3 className="text-base font-bold text-[#1F1518]">Komposisi Produksi</h3>
              <p className="text-xs text-[#6B5A5F]">Persentase kontribusi per Afdeling</p>
            </div>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
              <div className="h-[220px] relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={afdBreakdown}
                      dataKey="actualTon"
                      nameKey="afdeling"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={88}
                      paddingAngle={2}
                    >
                      {afdBreakdown.map((entry, idx) => (
                        <Cell key={entry.afdeling} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: unknown) => [`${formatIdNumber(Number(v ?? 0), 1)} Ton`, 'Produksi']}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[10px] font-medium text-[#7A686D]">Total Produksi</span>
                  <strong className="text-lg font-extrabold font-data text-[#1F1518]">
                    {formatIdNumber(
                      afdBreakdown.reduce((s, a) => s + a.actualTon, 0),
                      0
                    )}
                  </strong>
                  <span className="text-[10px] text-[#7A686D]">Ton TBS</span>
                </div>
              </div>

              <div className="space-y-3">
                {afdBreakdown.map((a, idx) => (
                  <div key={a.afdeling} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length] }}
                        aria-hidden="true"
                      />
                      <div>
                        <div className="font-bold text-[#1F1518]">{a.afdeling}</div>
                        <div className="text-[11px] font-data text-[#7A686D]">
                          {formatIdNumber(a.actualTon, 1)} Ton
                        </div>
                      </div>
                    </div>
                    <strong className="font-data text-[#1F1518]">
                      {formatIdNumber(a.sharePct, 1)}%
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Tren Produksi Bulanan & Historis Produksi */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
            <div>
              <h3 className="text-base font-bold text-[#1F1518]">Tren Produksi Bulanan</h3>
              <p className="text-xs text-[#6B5A5F]">
                Aktual vs Budget Januari–Desember {filters.year} (Ton TBS)
              </p>
            </div>
            <div className="mt-4 h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlySeries} margin={{ top: 10, right: 10, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E6" vertical={false} />
                  <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: '#6B5A5F' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#7A686D' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: unknown, name: unknown) => [
                      `${formatIdNumber(Number(v ?? 0), 1)} Ton`,
                      String(name),
                    ]}
                    contentStyle={{ borderRadius: 12, border: '1px solid #E7DCD9', fontSize: 12 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="budgetTon"
                    name="Budget"
                    stroke="#C5A9A4"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="actualTon"
                    name="Aktual"
                    stroke="#9E1C35"
                    strokeWidth={2.6}
                    dot={{ r: 3.5, fill: '#9E1C35' }}
                    connectNulls={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
            <div>
              <h3 className="text-base font-bold text-[#1F1518]">Historis Produksi</h3>
              <p className="text-xs text-[#6B5A5F]">
                2020–2025 tahun penuh · 2026 s.d. data terakhir (Ton TBS)
              </p>
            </div>
            <div className="mt-4 h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={yearlyChartData} margin={{ top: 10, right: 10, left: -4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E6" vertical={false} />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#3F2E33', fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#7A686D' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: unknown) => [`${formatIdNumber(Number(v ?? 0), 0)} Ton TBS`, 'Produksi']}
                    contentStyle={{ borderRadius: 12, border: '1px solid #E7DCD9', fontSize: 12 }}
                  />
                  <Bar dataKey="actualTon" name="Aktual" fill="#8E1A30" radius={[6, 6, 0, 0]} maxBarSize={38} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Anggaran dan Operasional Kebun */}
      <section className="space-y-3">
        <div className="text-xs font-bold tracking-wide text-[#6B5A5F]">
          Anggaran dan operasional kebun
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {/* Program vs Aktual Pemupukan */}
          <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
            <div>
              <h3 className="text-base font-bold text-[#1F1518]">Program vs Aktual Pemupukan</h3>
              <p className="text-xs text-[#6B5A5F]">Per jenis pupuk · Kumulatif Jan–bulan terpilih (Ton)</p>
            </div>
            <div className="mt-4 h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fertSummary.byType} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E6" vertical={false} />
                  <XAxis dataKey="type" tick={{ fontSize: 11, fill: '#3F2E33', fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#7A686D' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: unknown, name: unknown) => [`${formatIdNumber(Number(v ?? 0), 1)} Ton`, String(name)]}
                    contentStyle={{ borderRadius: 12, border: '1px solid #E7DCD9', fontSize: 12 }}
                  />
                  <Bar dataKey="programTon" name="Program" fill="#E3CFCB" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="actualTon" name="Aktual" fill="#9E1C35" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Budget vs Aktual Biaya */}
          <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
            <div>
              <h3 className="text-base font-bold text-[#1F1518]">Budget vs Aktual Biaya</h3>
              <p className="text-xs text-[#6B5A5F]">Per kategori biaya · Satuan Rp juta</p>
            </div>
            <div className="mt-4 h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={costSummary} margin={{ top: 10, right: 10, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E6" vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#3F2E33', fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#7A686D' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: unknown, name: unknown) => [`Rp ${formatIdNumber(Number(v ?? 0), 0)} Juta`, String(name)]}
                    contentStyle={{ borderRadius: 12, border: '1px solid #E7DCD9', fontSize: 12 }}
                  />
                  <Bar dataKey="budgetRpJuta" name="Budget" fill="#E3CFCB" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="actualRpJuta" name="Aktual" fill="#D95D39" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* 3 Status Cards: Kehadiran Tenaga Kerja, Status Pemupukan, Mutu Buah */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
            <h3 className="text-base font-bold text-[#1F1518]">Kehadiran Tenaga Kerja</h3>
            <p className="text-xs text-[#6B5A5F]">Status absensi tercatat ({attendanceSummary.total} record)</p>
            <div className="mt-4 space-y-2">
              {attendanceSummary.entries.map((row) => (
                <div key={row.name} className="flex items-center justify-between text-xs py-1 border-b border-[#F5EEEC] last:border-0">
                  <span className="text-[#5C494E] font-medium">{row.name}</span>
                  <strong className="font-data text-[#1F1518]">{row.value}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
            <h3 className="text-base font-bold text-[#1F1518]">Status Pemupukan</h3>
            <p className="text-xs text-[#6B5A5F]">Rotasi selesai, sebagian, dan belum ({fertSummary.totalRecords} jadwal)</p>
            <div className="mt-4 space-y-3">
              {fertStatusData.map((row) => {
                const pct = fertSummary.totalRecords > 0 ? (row.value / fertSummary.totalRecords) * 100 : 0;
                return (
                  <div key={row.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-[#3F2E33]">{row.name}</span>
                      <span className="font-data text-[#1F1518]">
                        {row.value} ({formatIdNumber(pct, 1)}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F3EAE8] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: row.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
            <h3 className="text-base font-bold text-[#1F1518]">Mutu Buah</h3>
            <p className="text-xs text-[#6B5A5F]">Komponen OR, E, Tikus ({fruitTotal} temuan)</p>
            <div className="mt-4 space-y-2.5">
              {dataset.fruitQuality.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-[#F5EEEC] last:border-0"
                >
                  <div>
                    <div className="font-bold text-[#1F1518]">{item.label}</div>
                    <div className="text-[11px] text-[#7A686D]">{item.description}</div>
                  </div>
                  <strong className="font-data text-sm text-[#9E1C35]">{item.count}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Editorial Plantation Banner */}
      <section className="relative rounded-3xl overflow-hidden min-h-[210px] flex items-end">
        <img
          src="/src/assets/images/plantation_aerial_banner_1796048235393.jpg"
          alt="Pemandangan udara perkebunan kelapa sawit Kalimantan"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1E0B12]/92 via-[#2B1019]/65 to-[#2B1019]/25" />
        <div className="relative z-10 p-6 lg:p-8 max-w-2xl text-white">
          <div className="text-[10px] font-bold tracking-[0.14em] text-[#F5C5B0]">
            PERKEBUNAN DIGITAL
          </div>
          <h3 className="mt-1.5 text-xl lg:text-2xl font-extrabold tracking-tight">
            Dari data menjadi keputusan.
          </h3>
          <p className="mt-2 text-xs lg:text-sm text-white/85 leading-relaxed">
            Grafik, KPI, laporan, Peta GIS, dan Excel Master dikelola dalam satu dashboard agar evaluasi Estate lebih cepat, lebih visual, dan lebih terukur.
          </p>
        </div>
      </section>

      <footer className="pt-2 text-[11px] text-[#7A686D] flex flex-wrap items-center justify-between gap-2">
        <span>© Core Estate Management System · Estate Administrasi Web &amp; PWA</span>
        <span>{isCloudSynced ? 'Sinkronisasi Firebase Firestore Aktif' : 'Data Simulasi Lokal · Siap Masuk Google'}</span>
      </footer>
    </div>
  );
};
