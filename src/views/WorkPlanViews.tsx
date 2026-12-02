import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Copy, Download, Plus, Printer } from 'lucide-react';
import { AfdelingCode, EstateDataset, NavModuleId, WorkPlanRecord } from '../types/estate';
import { AFDELING_LIST } from '../data/seedEstateData';
import { exportRowsToCsv, formatIdCurrencyRp, formatIdNumber } from '../utils/estateCalculations';

interface WorkPlanViewProps {
  planType: 'RKT' | 'RKB' | 'RKH';
  dataset: EstateDataset;
  onNavigate: (id: NavModuleId) => void;
  onAddPlan: (plan: Omit<WorkPlanRecord, 'id'>) => void;
  onCompletePlan: (id: string) => void;
}

const SUBNAV: { id: NavModuleId; label: string }[] = [
  { id: 'rkt', label: 'RKT Tahunan' },
  { id: 'rkb', label: 'RKB Bulanan' },
  { id: 'rkh', label: 'RKH Harian' },
  { id: 'monitoring_mingguan', label: 'Monitoring Mingguan' },
];

export const WorkPlanView: React.FC<WorkPlanViewProps> = ({
  planType,
  dataset,
  onNavigate,
  onAddPlan,
  onCompletePlan,
}) => {
  const [afdeling, setAfdeling] = useState<AfdelingCode | 'Estate'>('AFD 1');
  const [activity, setActivity] = useState('');
  const [unit, setUnit] = useState(planType === 'RKH' ? 'Ha' : 'Ton');
  const [targetVolume, setTargetVolume] = useState('120');
  const [budgetRp, setBudgetRp] = useState('45000000');
  const [message, setMessage] = useState('');

  const plans = useMemo(
    () => dataset.workPlans.filter((w) => w.planType === planType),
    [dataset.workPlans, planType]
  );

  const totals = useMemo(() => {
    const budget = plans.reduce((s, p) => s + p.budgetRp, 0);
    const actual = plans.reduce((s, p) => s + p.actualRp, 0);
    const done = plans.filter((p) => p.status === 'Selesai').length;
    return { budget, actual, variance: actual - budget, done };
  }, [plans]);

  const titleMap = {
    RKT: { title: 'Rencana Kerja Tahunan (RKT)', sub: 'Target tahunan tonase TBS, pemeliharaan Ha, dan alokasi pagu anggaran' },
    RKB: { title: 'Rencana Kerja Bulanan (RKB)', sub: 'Breakdown target dan pagu biaya bulanan per Afdeling' },
    RKH: { title: 'Rencana Kerja Harian (RKH)', sub: 'Penugasan harian lapangan (panen, pemupukan, perawatan, alat berat)' },
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activity.trim()) return;
    onAddPlan({
      planType,
      year: 2026,
      month: 10,
      date: planType === 'RKT' ? '2026' : planType === 'RKB' ? '2026-10' : '2026-10-29',
      afdeling,
      activity: activity.trim(),
      unit,
      targetVolume: Math.max(0, Number(targetVolume) || 0),
      actualVolume: 0,
      budgetRp: Math.max(0, Number(budgetRp) || 0),
      actualRp: 0,
      status: 'Terjadwal',
    });
    setActivity('');
    setMessage(`${planType} baru berhasil ditambahkan dan disimpan.`);
  };

  const handleCopyPreviousYear = () => {
    onAddPlan({
      planType,
      year: 2026,
      month: 10,
      date: planType === 'RKT' ? '2026' : '2026-10',
      afdeling: 'Estate',
      activity: `Salinan Program ${planType} Tahun Lalu (+5% Target)`,
      unit: 'Ton',
      targetVolume: 44100,
      actualVolume: 0,
      budgetRp: 1250000000,
      actualRp: 0,
      status: 'Terjadwal',
    });
    setMessage(`Template ${planType} tahun sebelumnya berhasil disalin.`);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.12em] text-[#9E1C35]">
            OPERASIONAL KEBUN / {planType}
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-[#1F1518]">{titleMap[planType].title}</h1>
          <p className="text-sm text-[#6B5A5F]">{titleMap[planType].sub}</p>
        </div>
        {planType === 'RKT' && (
          <button
            type="button"
            onClick={handleCopyPreviousYear}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E2D5D2] hover:bg-[#FAF4F2] text-xs font-semibold text-[#1F1518] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Copy className="w-4 h-4 text-[#9E1C35]" />
            <span>Salin RKT Tahun Lalu</span>
          </button>
        )}
      </div>

      {/* Sub-navigation bar */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white border border-[#EBE2DF]">
        {SUBNAV.map((tab) => {
          const active =
            (tab.id === 'rkt' && planType === 'RKT') ||
            (tab.id === 'rkb' && planType === 'RKB') ||
            (tab.id === 'rkh' && planType === 'RKH');
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active ? 'bg-[#9E1C35] text-white' : 'text-[#5C494E] hover:bg-[#FAF4F2]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
          <div className="text-xs text-[#6B5A5F]">Total Pagu {planType}</div>
          <div className="mt-1 text-xl font-extrabold font-data text-[#1F1518]">
            {formatIdCurrencyRp(totals.budget)}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
          <div className="text-xs text-[#6B5A5F]">Realisasi Biaya</div>
          <div className="mt-1 text-xl font-extrabold font-data text-[#9E1C35]">
            {formatIdCurrencyRp(totals.actual)}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
          <div className="text-xs text-[#6B5A5F]">Status Selesai</div>
          <div className="mt-1 text-xl font-extrabold font-data text-[#15803D]">
            {totals.done} / {plans.length} Kegiatan
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#EBE2DF] p-5 space-y-3.5">
          <h2 className="text-base font-bold text-[#1F1518]">Input / Tambah {planType}</h2>
          <div>
            <label htmlFor="wp-afd" className="block text-xs font-semibold text-[#4A383D] mb-1">
              Afdeling / Unit
            </label>
            <select
              id="wp-afd"
              value={afdeling}
              onChange={(e) => setAfdeling(e.target.value as AfdelingCode | 'Estate')}
              className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs bg-white"
            >
              <option value="Estate">Estate</option>
              {AFDELING_LIST.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="wp-act" className="block text-xs font-semibold text-[#4A383D] mb-1">
              Nama Kegiatan
            </label>
            <input
              id="wp-act"
              type="text"
              placeholder="Contoh: Panen Ancak Blok A2-B010"
              value={activity}
              onChange={(e) => setActivity(e.target.value)}
              required
              className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="wp-vol" className="block text-xs font-semibold text-[#4A383D] mb-1">
                Target Volume
              </label>
              <input
                id="wp-vol"
                type="number"
                step="0.1"
                value={targetVolume}
                onChange={(e) => setTargetVolume(e.target.value)}
                required
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
              />
            </div>
            <div>
              <label htmlFor="wp-unit" className="block text-xs font-semibold text-[#4A383D] mb-1">
                Satuan
              </label>
              <select
                id="wp-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs bg-white"
              >
                <option value="Ton">Ton</option>
                <option value="Ha">Ha</option>
                <option value="Km">Km</option>
                <option value="HK">HK</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="wp-budget" className="block text-xs font-semibold text-[#4A383D] mb-1">
              Pagu Biaya (Rp)
            </label>
            <input
              id="wp-budget"
              type="number"
              value={budgetRp}
              onChange={(e) => setBudgetRp(e.target.value)}
              required
              className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
            />
          </div>
          {message && (
            <p className="text-xs font-medium text-[#15803D] bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl px-3 py-2">
              {message}
            </p>
          )}
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#9E1C35] hover:bg-[#82152A] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Simpan {planType}</span>
          </button>
        </form>

        {/* Plans Table */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-[#EBE2DF] p-5 overflow-x-auto">
          <h2 className="text-base font-bold text-[#1F1518] mb-3">Daftar Program {planType}</h2>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#EFE6E4] text-[#7A686D]">
                <th className="py-2.5 pr-3">Kegiatan</th>
                <th className="py-2.5 px-3">AFD</th>
                <th className="py-2.5 px-3 text-right">Target / Aktual</th>
                <th className="py-2.5 px-3 text-right">Pagu Biaya</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 pl-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EEEC]">
              {plans.map((p) => (
                <tr key={p.id} className="hover:bg-[#FCF9F8]">
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold text-[#1F1518]">{p.activity}</div>
                    <div className="text-[11px] text-[#7A686D] font-data">{p.date}</div>
                  </td>
                  <td className="py-2.5 px-3 text-[#5C494E] whitespace-nowrap">{p.afdeling}</td>
                  <td className="py-2.5 px-3 text-right font-data whitespace-nowrap">
                    {formatIdNumber(p.actualVolume, 1)} / {formatIdNumber(p.targetVolume, 1)} {p.unit}
                  </td>
                  <td className="py-2.5 px-3 text-right font-data whitespace-nowrap">
                    {formatIdCurrencyRp(p.budgetRp)}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`text-[11px] font-bold ${
                        p.status === 'Selesai'
                          ? 'text-[#15803D]'
                          : p.status === 'Berjalan'
                            ? 'text-[#B45309]'
                            : 'text-[#6B5A5F]'
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    {p.status !== 'Selesai' ? (
                      <button
                        type="button"
                        onClick={() => onCompletePlan(p.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Selesaikan</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#7A686D]">Terkunci</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface MonitoringMingguanViewProps {
  dataset: EstateDataset;
  onNavigate: (id: NavModuleId) => void;
}

export const MonitoringMingguanView: React.FC<MonitoringMingguanViewProps> = ({
  dataset,
  onNavigate,
}) => {
  const weeklyTrend = [
    { week: 'Minggu 1', rkhJuta: 420, aktualJuta: 365 },
    { week: 'Minggu 2', rkhJuta: 465, aktualJuta: 398 },
    { week: 'Minggu 3', rkhJuta: 482, aktualJuta: 342 },
    { week: 'Minggu 4', rkhJuta: 465, aktualJuta: 244 },
  ];

  const rkbRows = dataset.workPlans.filter((w) => w.planType === 'RKB');

  const handleDownloadCsv = () => {
    const csv = exportRowsToCsv(
      ['AFD', 'Kegiatan', 'Pagu (Rp)', 'Aktual (Rp)', 'Selisih (Rp)', 'Status'],
      rkbRows.map((r) => [
        r.afdeling,
        r.activity,
        r.budgetRp,
        r.actualRp,
        r.actualRp - r.budgetRp,
        r.actualRp > r.budgetRp ? 'Melebihi Pagu' : 'Terkendali',
      ])
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rekap-monitoring-mingguan-estate.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.12em] text-[#9E1C35]">
            CONTROL TOWER / MONITORING MINGGUAN
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-[#1F1518]">
            Monitoring Mingguan &amp; Kontrol Biaya
          </h1>
          <p className="text-sm text-[#6B5A5F]">
            Evaluasi pagu kerja RKB terhadap realisasi RKH mingguan
          </p>
        </div>
        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#9E1C35] hover:bg-[#82152A] text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Rekap Mingguan CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#E2D5D2] hover:bg-[#FAF4F2] text-xs font-semibold text-[#1F1518] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak / PDF</span>
          </button>
        </div>
      </div>

      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white border border-[#EBE2DF]">
        {SUBNAV.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onNavigate(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab.id === 'monitoring_mingguan' ? 'bg-[#9E1C35] text-white' : 'text-[#5C494E] hover:bg-[#FAF4F2]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
        <h2 className="text-base font-bold text-[#1F1518]">Tren RKH dan Aktual Mingguan (Rp Juta)</h2>
        <div className="mt-4 h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyTrend} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E6" vertical={false} />
              <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#3F2E33', fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#7A686D' }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v: unknown, n: unknown) => [`Rp ${formatIdNumber(Number(v ?? 0), 0)} Juta`, String(n)]} />
              <Bar dataKey="rkhJuta" name="Pagu RKH" fill="#E3CFCB" radius={[6, 6, 0, 0]} />
              <Bar dataKey="aktualJuta" name="Aktual Kerja" fill="#9E1C35" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5 overflow-x-auto">
        <h2 className="text-base font-bold text-[#1F1518] mb-3">Deviasi Biaya per AFD dan Kegiatan</h2>
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#EFE6E4] text-[#7A686D]">
              <th className="py-2.5 pr-3">AFD</th>
              <th className="py-2.5 px-3">Kegiatan</th>
              <th className="py-2.5 px-3 text-right">Pagu Bulan</th>
              <th className="py-2.5 px-3 text-right">Aktual Kerja</th>
              <th className="py-2.5 px-3 text-right">Selisih</th>
              <th className="py-2.5 pl-3">Status Pengawasan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5EEEC]">
            {rkbRows.map((row) => {
              const diff = row.actualRp - row.budgetRp;
              const over = diff > 0;
              return (
                <tr key={row.id} className="hover:bg-[#FCF9F8]">
                  <td className="py-2.5 pr-3 font-bold text-[#1F1518]">{row.afdeling}</td>
                  <td className="py-2.5 px-3 text-[#3F2E33]">{row.activity}</td>
                  <td className="py-2.5 px-3 text-right font-data">{formatIdCurrencyRp(row.budgetRp)}</td>
                  <td className="py-2.5 px-3 text-right font-data font-semibold">{formatIdCurrencyRp(row.actualRp)}</td>
                  <td className={`py-2.5 px-3 text-right font-data font-bold ${over ? 'text-[#BE123C]' : 'text-[#15803D]'}`}>
                    {over ? '+' : ''}{formatIdCurrencyRp(diff)}
                  </td>
                  <td className="py-2.5 pl-3">
                    <span className={`font-bold text-[11px] ${over ? 'text-[#BE123C]' : 'text-[#15803D]'}`}>
                      {over ? 'Melebihi Pagu' : 'Terkendali'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
