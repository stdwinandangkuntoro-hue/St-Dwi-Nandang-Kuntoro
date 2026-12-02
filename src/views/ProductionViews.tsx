import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, Upload } from 'lucide-react';
import { AfdelingCode, DashboardFilters, EstateDataset, NavModuleId } from '../types/estate';
import { AFDELING_LIST, MONTH_LABELS } from '../data/seedEstateData';
import {
  computeBelowBudgetBlocks,
  computeDashboardKpis,
  computeMonthlySeries,
  formatIdNumber,
} from '../utils/estateCalculations';
import { FilterBar } from '../components/FilterBar';

interface ProduksiViewProps {
  dataset: EstateDataset;
  filters: DashboardFilters;
  onChangeFilters: (next: DashboardFilters) => void;
  onNavigate: (id: NavModuleId) => void;
  onAddProduction: (entry: {
    year: number;
    month: number;
    afdeling: AfdelingCode;
    actualTon: number;
    bunches: number;
    hk: number;
  }) => void;
}

export const ProduksiView: React.FC<ProduksiViewProps> = ({
  dataset,
  filters,
  onChangeFilters,
  onNavigate,
  onAddProduction,
}) => {
  const [afdeling, setAfdeling] = useState<AfdelingCode>('AFD 1');
  const [actualTon, setActualTon] = useState('48.5');
  const [bunches, setBunches] = useState('4450');
  const [hk, setHk] = useState('28');
  const [feedback, setFeedback] = useState('');

  const kpis = useMemo(() => computeDashboardKpis(dataset, filters), [dataset, filters]);
  const monthlySeries = useMemo(
    () => computeMonthlySeries(dataset, filters.year, filters.afdeling, 12),
    [dataset, filters.year, filters.afdeling]
  );
  const belowBudget = useMemo(
    () => computeBelowBudgetBlocks(dataset.blocks, filters.afdeling, 8),
    [dataset.blocks, filters.afdeling]
  );

  const topBlocks = useMemo(() => {
    const scoped =
      filters.afdeling === 'ALL'
        ? dataset.blocks
        : dataset.blocks.filter((b) => b.afdeling === filters.afdeling);
    return [...scoped]
      .sort((a, b) => b.actualTonHa * b.areaHa - a.actualTonHa * a.areaHa)
      .slice(0, 8);
  }, [dataset.blocks, filters.afdeling]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ton = Number(actualTon);
    const jjg = Number(bunches);
    const hkVal = Number(hk);
    if (!Number.isFinite(ton) || ton <= 0 || !Number.isFinite(jjg) || jjg <= 0 || !Number.isFinite(hkVal) || hkVal <= 0) {
      setFeedback('Masukkan angka positif yang valid untuk Ton TBS, Janjang, dan HK.');
      return;
    }
    onAddProduction({
      year: filters.year,
      month: filters.month,
      afdeling,
      actualTon: ton,
      bunches: jjg,
      hk: hkVal,
    });
    setFeedback(`Tambahan panen ${formatIdNumber(ton, 1)} Ton pada ${afdeling} berhasil dicatat.`);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.12em] text-[#9E1C35]">
            UTAMA / PRODUKSI TBS
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-[#1F1518]">Produksi TBS</h1>
          <p className="text-sm text-[#6B5A5F]">Panen terukur, keputusan lebih cepat</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('master_excel')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#9E1C35] hover:bg-[#82152A] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Master</span>
        </button>
      </div>

      <FilterBar filters={filters} onChange={onChangeFilters} />

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Realisasi TBS', value: `${formatIdNumber(kpis.actualTon, 1)} Ton` },
          { label: 'Budget TBS', value: `${formatIdNumber(kpis.budgetTon, 1)} Ton` },
          { label: 'Capaian', value: `${formatIdNumber(kpis.achievementPct, 1)}%` },
          { label: 'BJR & Prestasi', value: `${formatIdNumber(kpis.bjrKgPerJjg, 2)} Kg · ${formatIdNumber(kpis.harvestKgPerHk, 0)} Kg/HK` },
        ].map((item) => (
          <div key={item.label} className="bg-white rounded-2xl border border-[#EBE2DF] p-4">
            <div className="text-xs text-[#6B5A5F]">{item.label}</div>
            <div className="mt-1.5 text-lg font-extrabold font-data text-[#1F1518]">{item.value}</div>
          </div>
        ))}
      </div>

      {/* Interactive Input Produksi Form + Trend Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#EBE2DF] p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#1F1518]">Input Tambahan Produksi TBS</h2>
            <p className="text-xs text-[#6B5A5F]">
              Menambah realisasi panen bulan {MONTH_LABELS[filters.month - 1]} {filters.year} secara langsung.
            </p>
          </div>
          <div className="space-y-3">
            <div>
              <label htmlFor="prod-afd" className="block text-xs font-semibold text-[#4A383D] mb-1">
                Afdeling
              </label>
              <select
                id="prod-afd"
                value={afdeling}
                onChange={(e) => setAfdeling(e.target.value as AfdelingCode)}
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-medium bg-white"
              >
                {AFDELING_LIST.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="prod-ton" className="block text-xs font-semibold text-[#4A383D] mb-1">
                Tonase TBS Aktual (Ton)
              </label>
              <input
                id="prod-ton"
                type="number"
                step="0.1"
                value={actualTon}
                onChange={(e) => setActualTon(e.target.value)}
                required
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="prod-jjg" className="block text-xs font-semibold text-[#4A383D] mb-1">
                  Jumlah Janjang
                </label>
                <input
                  id="prod-jjg"
                  type="number"
                  value={bunches}
                  onChange={(e) => setBunches(e.target.value)}
                  required
                  className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
                />
              </div>
              <div>
                <label htmlFor="prod-hk" className="block text-xs font-semibold text-[#4A383D] mb-1">
                  Tenaga Panen (HK)
                </label>
                <input
                  id="prod-hk"
                  type="number"
                  value={hk}
                  onChange={(e) => setHk(e.target.value)}
                  required
                  className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
                />
              </div>
            </div>
          </div>
          {feedback && (
            <p className="text-xs font-medium text-[#15803D] bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl px-3 py-2">
              {feedback}
            </p>
          )}
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#9E1C35] hover:bg-[#82152A] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Catat Produksi TBS</span>
          </button>
        </form>

        <div className="xl:col-span-2 bg-white rounded-2xl border border-[#EBE2DF] p-5">
          <h2 className="text-base font-bold text-[#1F1518]">Tren Aktual vs Budget · Linear</h2>
          <p className="text-xs text-[#6B5A5F] mt-0.5">Perbandingan bulanan tahun {filters.year} (Ton TBS)</p>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySeries} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E6" vertical={false} />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: '#6B5A5F' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#7A686D' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E7DCD9', fontSize: 12 }} />
                <Line type="monotone" dataKey="budgetTon" name="Budget (Ton)" stroke="#C5A9A4" strokeDasharray="5 4" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="actualTon" name="Aktual (Ton)" stroke="#9E1C35" strokeWidth={2.5} dot={{ r: 3.5 }} connectNulls={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Blocks vs Below Budget Blocks */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
          <h2 className="text-base font-bold text-[#1F1518]">Top Blok berdasarkan Ton</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#EFE6E4] text-[#7A686D]">
                  <th className="py-2 pr-3">Blok</th>
                  <th className="py-2 px-3">AFD</th>
                  <th className="py-2 px-3 text-right">Luas (Ha)</th>
                  <th className="py-2 px-3 text-right">Ton/Ha</th>
                  <th className="py-2 pl-3 text-right">Est. Ton</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EEEC]">
                {topBlocks.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2 pr-3 font-bold text-[#1F1518]">{b.code}</td>
                    <td className="py-2 px-3 text-[#6B5A5F]">{b.afdeling}</td>
                    <td className="py-2 px-3 text-right font-data">{formatIdNumber(b.areaHa, 1)}</td>
                    <td className="py-2 px-3 text-right font-data font-semibold text-[#15803D]">
                      {formatIdNumber(b.actualTonHa, 2)}
                    </td>
                    <td className="py-2 pl-3 text-right font-data font-bold">
                      {formatIdNumber(b.actualTonHa * b.areaHa, 1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
          <h2 className="text-base font-bold text-[#1F1518]">Blok Ton/Ha di bawah Budget</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#EFE6E4] text-[#7A686D]">
                  <th className="py-2 pr-3">Blok / AFD</th>
                  <th className="py-2 px-3 text-right">Aktual</th>
                  <th className="py-2 px-3 text-right">Budget</th>
                  <th className="py-2 pl-3 text-right">Gap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EEEC]">
                {belowBudget.rows.map((r) => (
                  <tr key={r.code}>
                    <td className="py-2 pr-3">
                      <strong className="text-[#1F1518]">{r.code}</strong>
                      <span className="ml-2 text-[#7A686D]">{r.afdeling}</span>
                    </td>
                    <td className="py-2 px-3 text-right font-data">{formatIdNumber(r.actualTonHa, 2)}</td>
                    <td className="py-2 px-3 text-right font-data">{formatIdNumber(r.comparatorTonHa, 2)}</td>
                    <td className="py-2 pl-3 text-right font-data font-bold text-[#BE123C]">
                      {formatIdNumber(r.gapPct, 1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

interface HistorisViewProps {
  dataset: EstateDataset;
  filters: DashboardFilters;
  onChangeFilters: (next: DashboardFilters) => void;
}

export const HistorisProduksiView: React.FC<HistorisViewProps> = ({
  dataset,
  filters,
  onChangeFilters,
}) => {
  const yearlySummary = useMemo(() => {
    const years = [2020, 2021, 2022, 2023, 2024, 2025, 2026];
    return years.map((yr, idx) => {
      const rows = dataset.yearlyHistory.filter(
        (h) => h.year === yr && (filters.afdeling === 'ALL' || h.afdeling === filters.afdeling)
      );
      const actualTon = rows.reduce((s, r) => s + r.actualTon, 0);
      const budgetTon = rows.reduce((s, r) => s + r.budgetTon, 0);
      const prevRows =
        idx > 0
          ? dataset.yearlyHistory.filter(
              (h) =>
                h.year === years[idx - 1] &&
                (filters.afdeling === 'ALL' || h.afdeling === filters.afdeling)
            )
          : [];
      const prevActual = prevRows.reduce((s, r) => s + r.actualTon, 0);
      const yoyPct = prevActual > 0 ? Number((((actualTon - prevActual) / prevActual) * 100).toFixed(1)) : null;

      return {
        year: String(yr),
        actualTon,
        budgetTon,
        achPct: budgetTon > 0 ? Number(((actualTon / budgetTon) * 100).toFixed(1)) : 0,
        yoyPct,
        note: yr === 2026 ? 's.d. Okt 2026' : 'Tahun penuh',
      };
    });
  }, [dataset.yearlyHistory, filters.afdeling]);

  return (
    <div className="space-y-6 pb-8">
      <div>
        <div className="text-[11px] font-bold tracking-[0.12em] text-[#9E1C35]">
          UTAMA / HISTORIS PRODUKSI
        </div>
        <h1 className="mt-1 text-2xl font-extrabold text-[#1F1518]">Historis Produksi Multi-Tahun</h1>
        <p className="text-sm text-[#6B5A5F]">Evaluasi tren jangka panjang produksi TBS 2020–2026</p>
      </div>

      <FilterBar filters={filters} onChange={onChangeFilters} showPeriod={false} />

      <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
        <h2 className="text-base font-bold text-[#1F1518]">Grafik Historis Aktual vs Budget (Ton TBS)</h2>
        <div className="mt-4 h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={yearlySummary} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E6" vertical={false} />
              <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#3F2E33', fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#7A686D' }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(v: unknown, name: unknown) => [`${formatIdNumber(Number(v ?? 0), 0)} Ton`, String(name)]}
                contentStyle={{ borderRadius: 12, border: '1px solid #E7DCD9', fontSize: 12 }}
              />
              <Bar dataKey="budgetTon" name="Budget Tahunan" fill="#E3CFCB" radius={[6, 6, 0, 0]} />
              <Bar dataKey="actualTon" name="Aktual TBS" fill="#9E1C35" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5 overflow-x-auto">
        <h2 className="text-base font-bold text-[#1F1518] mb-3">Rekapitulasi Tahunan &amp; Pertumbuhan YoY</h2>
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#EFE6E4] text-[#7A686D]">
              <th className="py-2.5 pr-3">Tahun</th>
              <th className="py-2.5 px-3">Keterangan</th>
              <th className="py-2.5 px-3 text-right">Aktual (Ton)</th>
              <th className="py-2.5 px-3 text-right">Budget (Ton)</th>
              <th className="py-2.5 px-3 text-right">Capaian</th>
              <th className="py-2.5 pl-3 text-right">Pertumbuhan YoY</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5EEEC]">
            {yearlySummary.map((row) => (
              <tr key={row.year} className="hover:bg-[#FCF9F8]">
                <td className="py-2.5 pr-3 font-bold text-[#1F1518] font-data">{row.year}</td>
                <td className="py-2.5 px-3 text-[#6B5A5F]">{row.note}</td>
                <td className="py-2.5 px-3 text-right font-data font-bold text-[#1F1518]">
                  {formatIdNumber(row.actualTon, 0)}
                </td>
                <td className="py-2.5 px-3 text-right font-data text-[#6B5A5F]">
                  {formatIdNumber(row.budgetTon, 0)}
                </td>
                <td className="py-2.5 px-3 text-right font-data font-semibold text-[#1F1518]">
                  {formatIdNumber(row.achPct, 1)}%
                </td>
                <td
                  className={`py-2.5 pl-3 text-right font-data font-bold ${
                    row.yoyPct === null
                      ? 'text-[#7A686D]'
                      : row.yoyPct >= 0
                        ? 'text-[#15803D]'
                        : 'text-[#BE123C]'
                  }`}
                >
                  {row.yoyPct === null ? '—' : `${row.yoyPct >= 0 ? '+' : ''}${formatIdNumber(row.yoyPct, 1)}%`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
