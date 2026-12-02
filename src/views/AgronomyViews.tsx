import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus } from 'lucide-react';
import {
  AfdelingCode,
  AttendanceStatus,
  CostCategory,
  DailyReportRecord,
  DashboardFilters,
  EstateDataset,
  FertilizerRecord,
  FertilizerStatus,
  FertilizerType,
  FleetUnitRecord,
  MaintenanceWorkType,
  WorkforceAttendanceRecord,
} from '../types/estate';
import { AFDELING_LIST } from '../data/seedEstateData';
import {
  computeCostSummary,
  computeFertilizerSummary,
  computeMaintenanceByType,
  formatIdNumber,
} from '../utils/estateCalculations';
import { FilterBar } from '../components/FilterBar';

/* ---------------- PEMUPUKAN VIEW ---------------- */
interface PemupukanViewProps {
  dataset: EstateDataset;
  filters: DashboardFilters;
  onChangeFilters: (next: DashboardFilters) => void;
  onAddFertilizer: (record: Omit<FertilizerRecord, 'id'>) => void;
}

export const PemupukanView: React.FC<PemupukanViewProps> = ({
  dataset,
  filters,
  onChangeFilters,
  onAddFertilizer,
}) => {
  const [afdeling, setAfdeling] = useState<AfdelingCode>('AFD 1');
  const [blockCode, setBlockCode] = useState('A1-B014');
  const [fertilizerType, setFertilizerType] = useState<FertilizerType>('NPK 13');
  const [programTon, setProgramTon] = useState('18.5');
  const [actualTon, setActualTon] = useState('18.5');
  const [rotation, setRotation] = useState('Rotasi 2');
  const [status, setStatus] = useState<FertilizerStatus>('Selesai');
  const [statusFilter, setStatusFilter] = useState<'ALL' | FertilizerStatus>('ALL');
  const [feedback, setFeedback] = useState('');

  const summary = useMemo(
    () => computeFertilizerSummary(dataset, filters.afdeling),
    [dataset, filters.afdeling]
  );

  const filteredLogs = useMemo(() => {
    return dataset.fertilizerLogs.filter((l) => {
      if (filters.afdeling !== 'ALL' && l.afdeling !== filters.afdeling) return false;
      if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
      return true;
    });
  }, [dataset.fertilizerLogs, filters.afdeling, statusFilter]);

  const statusDonut = [
    { name: 'Selesai', value: summary.statusCounts.Selesai, color: '#2F6F5E' },
    { name: 'Sebagian', value: summary.statusCounts.Sebagian, color: '#D97706' },
    { name: 'Belum', value: summary.statusCounts.Belum, color: '#BE123C' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockCode.trim()) return;
    onAddFertilizer({
      year: filters.year,
      month: filters.month,
      afdeling,
      blockCode: blockCode.trim().toUpperCase(),
      fertilizerType,
      programTon: Math.max(0, Number(programTon) || 0),
      actualTon: Math.max(0, Number(actualTon) || 0),
      rotation,
      status,
    });
    setFeedback(`Pemupukan ${fertilizerType} di blok ${blockCode.trim().toUpperCase()} tersimpan.`);
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <div className="text-[11px] font-bold tracking-[0.12em] text-[#9E1C35]">
          OPERASIONAL KEBUN / PEMUPUKAN
        </div>
        <h1 className="mt-1 text-2xl font-extrabold text-[#1F1518]">Pemupukan &amp; Rotasi Blok</h1>
        <p className="text-sm text-[#6B5A5F]">Tepat dosis, tepat rotasi, tepat blok</p>
      </div>

      <FilterBar filters={filters} onChange={onChangeFilters} />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
          <h2 className="text-base font-bold text-[#1F1518]">Status Aplikasi Pupuk · Donat</h2>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
            <div className="h-[200px] relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusDonut} dataKey="value" nameKey="name" innerRadius={55} outerRadius={80}>
                    {statusDonut.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <strong className="text-xl font-extrabold font-data text-[#1F1518]">
                  {summary.totalRecords}
                </strong>
                <span className="text-[10px] text-[#7A686D]">jadwal</span>
              </div>
            </div>
            <div className="space-y-2.5 text-xs">
              {statusDonut.map((s) => (
                <div key={s.name} className="flex items-center justify-between py-1 border-b border-[#F5EEEC] last:border-0">
                  <span className="flex items-center gap-2 font-semibold text-[#3F2E33]">
                    <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: s.color }} />
                    {s.name}
                  </span>
                  <strong className="font-data">{s.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
          <h2 className="text-base font-bold text-[#1F1518]">Realisasi per Jenis Pupuk · Batang (Ton)</h2>
          <div className="mt-4 h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.byType} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E6" vertical={false} />
                <XAxis dataKey="type" tick={{ fontSize: 11, fill: '#3F2E33', fontWeight: 600 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#7A686D' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="programTon" name="Program (Ton)" fill="#E3CFCB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actualTon" name="Aktual (Ton)" fill="#9E1C35" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#EBE2DF] p-5 space-y-3.5">
          <h2 className="text-base font-bold text-[#1F1518]">Input Pemupukan Blok</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="fert-afd" className="block text-xs font-semibold text-[#4A383D] mb-1">
                Afdeling
              </label>
              <select
                id="fert-afd"
                value={afdeling}
                onChange={(e) => setAfdeling(e.target.value as AfdelingCode)}
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs bg-white"
              >
                {AFDELING_LIST.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="fert-blok" className="block text-xs font-semibold text-[#4A383D] mb-1">
                Kode Blok
              </label>
              <input
                id="fert-blok"
                type="text"
                value={blockCode}
                onChange={(e) => setBlockCode(e.target.value)}
                required
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="fert-type" className="block text-xs font-semibold text-[#4A383D] mb-1">
                Jenis Pupuk
              </label>
              <select
                id="fert-type"
                value={fertilizerType}
                onChange={(e) => setFertilizerType(e.target.value as FertilizerType)}
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs bg-white"
              >
                {(['NPK 13', 'MOP', 'DOLOMITE', 'RP', 'UREA', 'HGFB'] as FertilizerType[]).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="fert-status" className="block text-xs font-semibold text-[#4A383D] mb-1">
                Status Rotasi
              </label>
              <select
                id="fert-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as FertilizerStatus)}
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs bg-white"
              >
                <option value="Selesai">Selesai</option>
                <option value="Sebagian">Sebagian</option>
                <option value="Belum">Belum</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="fert-prog" className="block text-xs font-semibold text-[#4A383D] mb-1">
                Program (Ton)
              </label>
              <input
                id="fert-prog"
                type="number"
                step="0.1"
                value={programTon}
                onChange={(e) => setProgramTon(e.target.value)}
                required
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-2.5 text-xs font-data"
              />
            </div>
            <div>
              <label htmlFor="fert-act" className="block text-xs font-semibold text-[#4A383D] mb-1">
                Aktual (Ton)
              </label>
              <input
                id="fert-act"
                type="number"
                step="0.1"
                value={actualTon}
                onChange={(e) => setActualTon(e.target.value)}
                required
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-2.5 text-xs font-data"
              />
            </div>
            <div>
              <label htmlFor="fert-rot" className="block text-xs font-semibold text-[#4A383D] mb-1">
                Rotasi
              </label>
              <input
                id="fert-rot"
                type="text"
                value={rotation}
                onChange={(e) => setRotation(e.target.value)}
                required
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-2.5 text-xs"
              />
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
            <span>Simpan Pemupukan</span>
          </button>
        </form>

        <div className="xl:col-span-2 bg-white rounded-2xl border border-[#EBE2DF] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <h2 className="text-base font-bold text-[#1F1518]">Monitoring Sudah &amp; Belum Dipupuk</h2>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF5F3] border border-[#EBE2DF]">
              {(['ALL', 'Selesai', 'Sebagian', 'Belum'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                    statusFilter === st ? 'bg-[#9E1C35] text-white' : 'text-[#5C494E]'
                  }`}
                >
                  {st === 'ALL' ? 'Semua' : st}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto max-h-[380px]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-[#EFE6E4] text-[#7A686D]">
                  <th className="py-2 pr-3">Blok</th>
                  <th className="py-2 px-3">AFD</th>
                  <th className="py-2 px-3">Jenis Pupuk</th>
                  <th className="py-2 px-3 text-right">Program</th>
                  <th className="py-2 px-3 text-right">Aktual</th>
                  <th className="py-2 pl-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EEEC]">
                {filteredLogs.slice(0, 30).map((log) => (
                  <tr key={log.id} className="hover:bg-[#FCF9F8]">
                    <td className="py-2 pr-3 font-bold font-data text-[#1F1518]">{log.blockCode}</td>
                    <td className="py-2 px-3 text-[#6B5A5F]">{log.afdeling}</td>
                    <td className="py-2 px-3 font-semibold text-[#1F1518]">{log.fertilizerType}</td>
                    <td className="py-2 px-3 text-right font-data">{formatIdNumber(log.programTon, 1)} Ton</td>
                    <td className="py-2 px-3 text-right font-data font-semibold">{formatIdNumber(log.actualTon, 1)} Ton</td>
                    <td className="py-2 pl-3">
                      <span
                        className={`text-[11px] font-bold ${
                          log.status === 'Selesai'
                            ? 'text-[#15803D]'
                            : log.status === 'Sebagian'
                              ? 'text-[#B45309]'
                              : 'text-[#BE123C]'
                        }`}
                      >
                        {log.status}
                      </span>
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

/* ---------------- PEMELIHARAAN VIEW ---------------- */
interface PemeliharaanViewProps {
  dataset: EstateDataset;
  filters: DashboardFilters;
  onChangeFilters: (next: DashboardFilters) => void;
  onAddMaintenance: (entry: { workType: MaintenanceWorkType; afdeling: AfdelingCode; actualHa: number }) => void;
}

export const PemeliharaanView: React.FC<PemeliharaanViewProps> = ({
  dataset,
  filters,
  onChangeFilters,
  onAddMaintenance,
}) => {
  const [workType, setWorkType] = useState<MaintenanceWorkType>('Semprot Gawangan');
  const [afdeling, setAfdeling] = useState<AfdelingCode>('AFD 1');
  const [actualHa, setActualHa] = useState('45');
  const [msg, setMsg] = useState('');

  const byType = useMemo(
    () => computeMaintenanceByType(dataset, filters.afdeling, filters.month),
    [dataset, filters.afdeling, filters.month]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ha = Number(actualHa);
    if (!Number.isFinite(ha) || ha <= 0) return;
    onAddMaintenance({ workType, afdeling, actualHa: ha });
    setMsg(`Realisasi ${workType} +${ha} Ha pada ${afdeling} berhasil dicatat.`);
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <div className="text-[11px] font-bold tracking-[0.12em] text-[#9E1C35]">
          OPERASIONAL KEBUN / PEMELIHARAAN
        </div>
        <h1 className="mt-1 text-2xl font-extrabold text-[#1F1518]">Pemeliharaan Kebun</h1>
        <p className="text-sm text-[#6B5A5F]">Perawatan Jalan Panen, Rawat Piringan, dan Semprot Gawangan</p>
      </div>

      <FilterBar filters={filters} onChange={onChangeFilters} showPeriod={false} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {(['Perawatan Jalan Panen', 'Rawat Piringan', 'Semprot Gawangan'] as MaintenanceWorkType[]).map((wt) => {
          const agg = byType[wt];
          return (
            <div key={wt} className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
              <div className="text-xs font-bold text-[#9E1C35]">{wt}</div>
              <div className="mt-2 flex items-baseline justify-between">
                <strong className="text-2xl font-extrabold font-data text-[#1F1518]">
                  {formatIdNumber(agg.totalActualHa, 0)} <span className="text-xs font-sans text-[#6B5A5F]">Ha</span>
                </strong>
                <span className="text-sm font-bold font-data text-[#15803D]">
                  {formatIdNumber(agg.achievementPct, 1)}%
                </span>
              </div>
              <p className="text-xs text-[#7A686D] mt-1 font-data">
                Program: {formatIdNumber(agg.totalProgramHa, 0)} Ha
              </p>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#EBE2DF] p-5">
        <h2 className="text-base font-bold text-[#1F1518] mb-3">Catat Realisasi Pemeliharaan Harian</h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label htmlFor="m-type" className="block text-xs font-semibold text-[#4A383D] mb-1">Jenis Pekerjaan</label>
            <select
              id="m-type"
              value={workType}
              onChange={(e) => setWorkType(e.target.value as MaintenanceWorkType)}
              className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs bg-white"
            >
              <option value="Perawatan Jalan Panen">Perawatan Jalan Panen</option>
              <option value="Rawat Piringan">Rawat Piringan</option>
              <option value="Semprot Gawangan">Semprot Gawangan</option>
            </select>
          </div>
          <div>
            <label htmlFor="m-afd" className="block text-xs font-semibold text-[#4A383D] mb-1">Afdeling</label>
            <select
              id="m-afd"
              value={afdeling}
              onChange={(e) => setAfdeling(e.target.value as AfdelingCode)}
              className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs bg-white"
            >
              {AFDELING_LIST.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="m-ha" className="block text-xs font-semibold text-[#4A383D] mb-1">Realisasi (Ha)</label>
            <input
              id="m-ha"
              type="number"
              step="0.5"
              value={actualHa}
              onChange={(e) => setActualHa(e.target.value)}
              required
              className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
            />
          </div>
          <button
            type="submit"
            className="h-10 rounded-xl bg-[#9E1C35] hover:bg-[#82152A] text-white text-xs font-semibold cursor-pointer"
          >
            Simpan Realisasi
          </button>
        </div>
        {msg && <p className="mt-3 text-xs font-medium text-[#15803D]">{msg}</p>}
      </form>
    </div>
  );
};

/* ---------------- UNIT KEBUN VIEW ---------------- */
interface UnitKebunViewProps {
  dataset: EstateDataset;
  onAddUnit: (unit: Omit<FleetUnitRecord, 'id'>) => void;
}

export const UnitKebunView: React.FC<UnitKebunViewProps> = ({ dataset, onAddUnit }) => {
  const [code, setCode] = useState('DT-05');
  const [name, setName] = useState('Hino 500 Dump Truck');
  const [type, setType] = useState<FleetUnitRecord['type']>('Dump Truck');
  const [operator, setOperator] = useState('Slamet');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    onAddUnit({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      type,
      afdeling: 'Estate',
      operator: operator.trim() || 'Operator Cadangan',
      hmKm: 1200,
      fuelLiter: 420,
      status: 'Operasi',
      lastService: '2026-10-28',
    });
    setCode(`DT-0${dataset.fleetUnits.length + 1}`);
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <div className="text-[11px] font-bold tracking-[0.12em] text-[#9E1C35]">
          OPERASIONAL KEBUN / UNIT KEBUN
        </div>
        <h1 className="mt-1 text-2xl font-extrabold text-[#1F1518]">Unit Kebun &amp; Transportasi TBS</h1>
        <p className="text-sm text-[#6B5A5F]">Kesiapan armada, HM/KM, konsumsi BBM, dan jadwal servis</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#EBE2DF] p-5 space-y-3">
          <h2 className="text-base font-bold text-[#1F1518]">Tambah Unit Armada</h2>
          <input
            aria-label="Kode Unit"
            placeholder="Kode Unit (misal DT-05)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
          />
          <input
            aria-label="Nama Unit"
            placeholder="Nama / Model Unit"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs"
          />
          <select
            aria-label="Tipe Unit"
            value={type}
            onChange={(e) => setType(e.target.value as FleetUnitRecord['type'])}
            className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs bg-white"
          >
            <option value="Dump Truck">Dump Truck</option>
            <option value="Traktor">Traktor</option>
            <option value="Excavator">Excavator</option>
            <option value="Motor Grader">Motor Grader</option>
            <option value="Pick Up">Pick Up</option>
          </select>
          <input
            aria-label="Operator"
            placeholder="Nama Operator"
            value={operator}
            onChange={(e) => setOperator(e.target.value)}
            className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs"
          />
          <button
            type="submit"
            className="w-full h-10 rounded-xl bg-[#9E1C35] hover:bg-[#82152A] text-white text-xs font-semibold cursor-pointer"
          >
            Tambah Unit
          </button>
        </form>

        <div className="xl:col-span-2 bg-white rounded-2xl border border-[#EBE2DF] p-5 overflow-x-auto">
          <h2 className="text-base font-bold text-[#1F1518] mb-3">Daftar Armada Kebun ({dataset.fleetUnits.length})</h2>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#EFE6E4] text-[#7A686D]">
                <th className="py-2 pr-3">Kode</th>
                <th className="py-2 px-3">Unit / Tipe</th>
                <th className="py-2 px-3">Operator</th>
                <th className="py-2 px-3 text-right">HM / KM</th>
                <th className="py-2 px-3 text-right">BBM (L)</th>
                <th className="py-2 pl-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EEEC]">
              {dataset.fleetUnits.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-3 font-bold font-data text-[#1F1518]">{u.code}</td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-[#1F1518]">{u.name}</div>
                    <div className="text-[11px] text-[#7A686D]">{u.type} · {u.afdeling}</div>
                  </td>
                  <td className="py-2.5 px-3 text-[#5C494E]">{u.operator}</td>
                  <td className="py-2.5 px-3 text-right font-data">{formatIdNumber(u.hmKm, 0)}</td>
                  <td className="py-2.5 px-3 text-right font-data">{formatIdNumber(u.fuelLiter, 0)}</td>
                  <td className="py-2.5 pl-3">
                    <span
                      className={`font-bold text-[11px] ${
                        u.status === 'Operasi'
                          ? 'text-[#15803D]'
                          : u.status === 'Standby'
                            ? 'text-[#B45309]'
                            : 'text-[#BE123C]'
                      }`}
                    >
                      {u.status}
                    </span>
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

/* ---------------- BIAYA OPERASIONAL VIEW ---------------- */
interface BiayaViewProps {
  dataset: EstateDataset;
  filters: DashboardFilters;
  onChangeFilters: (next: DashboardFilters) => void;
  onAddCost: (entry: { afdeling: AfdelingCode; category: CostCategory; actualRpJuta: number; description: string }) => void;
}

export const BiayaOperasionalView: React.FC<BiayaViewProps> = ({
  dataset,
  filters,
  onChangeFilters,
  onAddCost,
}) => {
  const [afdeling, setAfdeling] = useState<AfdelingCode>('AFD 1');
  const [category, setCategory] = useState<CostCategory>('Pemeliharaan');
  const [actualRpJuta, setActualRpJuta] = useState('45');
  const [description, setDescription] = useState('Perawatan jalan panen blok prioritas');
  const costSummary = useMemo(() => computeCostSummary(dataset, filters.afdeling), [dataset, filters.afdeling]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(actualRpJuta);
    if (!Number.isFinite(val) || val <= 0) return;
    onAddCost({ afdeling, category, actualRpJuta: val, description });
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <div className="text-[11px] font-bold tracking-[0.12em] text-[#9E1C35]">
          OPERASIONAL KEBUN / BIAYA OPERASIONAL
        </div>
        <h1 className="mt-1 text-2xl font-extrabold text-[#1F1518]">Biaya Operasional Estate</h1>
        <p className="text-sm text-[#6B5A5F]">Perbandingan budget vs realisasi per kategori biaya (Rp Juta)</p>
      </div>

      <FilterBar filters={filters} onChange={onChangeFilters} showPeriod={false} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#EBE2DF] p-5 space-y-3">
          <h2 className="text-base font-bold text-[#1F1518]">Catat Realisasi Biaya</h2>
          <select
            aria-label="Afdeling Biaya"
            value={afdeling}
            onChange={(e) => setAfdeling(e.target.value as AfdelingCode)}
            className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs bg-white"
          >
            {AFDELING_LIST.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <select
            aria-label="Kategori Biaya"
            value={category}
            onChange={(e) => setCategory(e.target.value as CostCategory)}
            className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs bg-white"
          >
            {(['Produksi', 'Pemupukan', 'Pemeliharaan', 'Umum', 'Infrastruktur'] as CostCategory[]).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            aria-label="Nilai Biaya Rp Juta"
            type="number"
            step="0.5"
            value={actualRpJuta}
            onChange={(e) => setActualRpJuta(e.target.value)}
            required
            placeholder="Nominal (Rp Juta)"
            className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
          />
          <input
            aria-label="Keterangan Biaya"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            placeholder="Keterangan"
            className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs"
          />
          <button
            type="submit"
            className="w-full h-10 rounded-xl bg-[#9E1C35] hover:bg-[#82152A] text-white text-xs font-semibold cursor-pointer"
          >
            Simpan Realisasi Biaya
          </button>
        </form>

        <div className="xl:col-span-2 bg-white rounded-2xl border border-[#EBE2DF] p-5">
          <h2 className="text-base font-bold text-[#1F1518]">Budget vs Aktual Biaya (Rp Juta)</h2>
          <div className="mt-4 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costSummary} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E6" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#3F2E33', fontWeight: 600 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#7A686D' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="budgetRpJuta" name="Budget (Rp Jt)" fill="#E3CFCB" radius={[5, 5, 0, 0]} />
                <Bar dataKey="actualRpJuta" name="Aktual (Rp Jt)" fill="#D95D39" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- TENAGA KERJA VIEW ---------------- */
interface TenagaKerjaViewProps {
  dataset: EstateDataset;
  onAddAttendance: (record: Omit<WorkforceAttendanceRecord, 'id'>) => void;
}

export const TenagaKerjaView: React.FC<TenagaKerjaViewProps> = ({ dataset, onAddAttendance }) => {
  const [name, setName] = useState('');
  const [afdeling, setAfdeling] = useState<AfdelingCode>('AFD 1');
  const [status, setStatus] = useState<AttendanceStatus>('Hadir');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddAttendance({
      code: `TK-${String(dataset.attendanceRecords.length + 101).padStart(4, '0')}`,
      name: name.trim(),
      role: 'Pemanen',
      afdeling,
      date: '2026-10-29',
      status,
      hk: status === 'Hadir' ? 1 : 0,
    });
    setName('');
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <div className="text-[11px] font-bold tracking-[0.12em] text-[#9E1C35]">
          OPERASIONAL KEBUN / TENAGA KERJA
        </div>
        <h1 className="mt-1 text-2xl font-extrabold text-[#1F1518]">Tenaga Kerja &amp; Absensi Harian</h1>
        <p className="text-sm text-[#6B5A5F]">Rekapitulasi kehadiran mandor, pemanen, perawatan, dan pemupukan</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#EBE2DF] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div>
          <label htmlFor="tk-name" className="block text-xs font-semibold text-[#4A383D] mb-1">Nama Pekerja</label>
          <input
            id="tk-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama lengkap"
            required
            className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs"
          />
        </div>
        <div>
          <label htmlFor="tk-afd" className="block text-xs font-semibold text-[#4A383D] mb-1">Afdeling</label>
          <select
            id="tk-afd"
            value={afdeling}
            onChange={(e) => setAfdeling(e.target.value as AfdelingCode)}
            className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs bg-white"
          >
            {AFDELING_LIST.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="tk-status" className="block text-xs font-semibold text-[#4A383D] mb-1">Status</label>
          <select
            id="tk-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as AttendanceStatus)}
            className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs bg-white"
          >
            {(['Hadir', 'Izin', 'Sakit', 'Cuti', 'Alpa', 'Libur'] as AttendanceStatus[]).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="h-10 rounded-xl bg-[#9E1C35] hover:bg-[#82152A] text-white text-xs font-semibold cursor-pointer"
        >
          Catat Absensi
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5 overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#EFE6E4] text-[#7A686D]">
              <th className="py-2 pr-3">Kode</th>
              <th className="py-2 px-3">Nama</th>
              <th className="py-2 px-3">Bagian</th>
              <th className="py-2 px-3">AFD</th>
              <th className="py-2 px-3">Tanggal</th>
              <th className="py-2 pl-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5EEEC]">
            {dataset.attendanceRecords.map((r) => (
              <tr key={r.id}>
                <td className="py-2 pr-3 font-data font-bold text-[#1F1518]">{r.code}</td>
                <td className="py-2 px-3 font-semibold text-[#1F1518]">{r.name}</td>
                <td className="py-2 px-3 text-[#6B5A5F]">{r.role}</td>
                <td className="py-2 px-3 text-[#6B5A5F]">{r.afdeling}</td>
                <td className="py-2 px-3 font-data text-[#7A686D]">{r.date}</td>
                <td className="py-2 pl-3">
                  <span
                    className={`font-bold text-[11px] ${
                      r.status === 'Hadir' ? 'text-[#15803D]' : r.status === 'Alpa' ? 'text-[#BE123C]' : 'text-[#B45309]'
                    }`}
                  >
                    {r.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ---------------- LAPORAN HARIAN VIEW ---------------- */
interface LaporanHarianViewProps {
  dataset: EstateDataset;
  onAddReport: (report: Omit<DailyReportRecord, 'id'>) => void;
}

export const LaporanHarianView: React.FC<LaporanHarianViewProps> = ({ dataset, onAddReport }) => {
  const [afdeling, setAfdeling] = useState<AfdelingCode>('AFD 1');
  const [harvestTon, setHarvestTon] = useState('42.0');
  const [restanTon, setRestanTon] = useState('1.5');
  const [rainfallMm, setRainfallMm] = useState('12');
  const [summary, setSummary] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    onAddReport({
      date: '2026-10-29',
      afdeling,
      harvestTon: Number(harvestTon) || 0,
      restanTon: Number(restanTon) || 0,
      rainfallMm: Number(rainfallMm) || 0,
      attendancePct: 92.5,
      summary: summary.trim(),
      preparedBy: `Asisten ${afdeling}`,
    });
    setSummary('');
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <div className="text-[11px] font-bold tracking-[0.12em] text-[#9E1C35]">
          OPERASIONAL KEBUN / LAPORAN HARIAN
        </div>
        <h1 className="mt-1 text-2xl font-extrabold text-[#1F1518]">Laporan Harian Estate</h1>
        <p className="text-sm text-[#6B5A5F]">Catatan harian panen, restan, curah hujan, dan kendala lapangan</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#EBE2DF] p-5 space-y-3">
        <h2 className="text-base font-bold text-[#1F1518]">Buat Laporan Harian Baru</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <select
            aria-label="Afdeling Laporan"
            value={afdeling}
            onChange={(e) => setAfdeling(e.target.value as AfdelingCode)}
            className="h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs bg-white"
          >
            {AFDELING_LIST.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <input
            aria-label="Panen Ton"
            type="number"
            step="0.1"
            value={harvestTon}
            onChange={(e) => setHarvestTon(e.target.value)}
            placeholder="Panen (Ton)"
            className="h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
          />
          <input
            aria-label="Restan Ton"
            type="number"
            step="0.1"
            value={restanTon}
            onChange={(e) => setRestanTon(e.target.value)}
            placeholder="Restan (Ton)"
            className="h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
          />
          <input
            aria-label="Curah Hujan mm"
            type="number"
            value={rainfallMm}
            onChange={(e) => setRainfallMm(e.target.value)}
            placeholder="Hujan (mm)"
            className="h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
          />
        </div>
        <textarea
          aria-label="Ringkasan Lapangan"
          rows={2}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          required
          placeholder="Ringkasan kegiatan panen, evakuasi buah, dan kendala jalan..."
          className="w-full rounded-xl border border-[#E2D5D2] p-3 text-xs"
        />
        <button
          type="submit"
          className="px-4 py-2.5 rounded-xl bg-[#9E1C35] hover:bg-[#82152A] text-white text-xs font-semibold cursor-pointer"
        >
          Publikasikan Laporan Harian
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {dataset.dailyReports.map((rep) => (
          <article key={rep.id} className="bg-white rounded-2xl border border-[#EBE2DF] p-5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <strong className="text-sm font-bold text-[#1F1518]">{rep.afdeling}</strong>
              <span className="font-data text-[#7A686D]">{rep.date}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-data text-[#4A383D]">
              <span>Panen: <strong>{formatIdNumber(rep.harvestTon, 1)} Ton</strong></span>
              <span>Restan: <strong className="text-[#BE123C]">{formatIdNumber(rep.restanTon, 1)} Ton</strong></span>
              <span>Hujan: <strong>{rep.rainfallMm} mm</strong></span>
            </div>
            <p className="text-xs text-[#5C494E] leading-relaxed">{rep.summary}</p>
            <div className="text-[11px] text-[#7A686D]">Pelapor: {rep.preparedBy}</div>
          </article>
        ))}
      </div>
    </div>
  );
};
