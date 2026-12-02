import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { User } from 'firebase/auth';
import {
  Cloud,
  Download,
  FileJson,
  FileSpreadsheet,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AfdelingCode,
  AfdelingFilter,
  EstateDataset,
  EstateMemberRecord,
  EstateProfile,
  MasterBlock,
} from '../types/estate';
import { AFDELING_LIST } from '../data/seedEstateData';
import { exportRowsToCsv, formatIdNumber } from '../utils/estateCalculations';

/* ---------------- PETA GIS VIEW ---------------- */
interface PetaGisViewProps {
  dataset: EstateDataset;
}

export const PetaGisView: React.FC<PetaGisViewProps> = ({ dataset }) => {
  const [layer, setLayer] = useState<'productivity' | 'budgetGap' | 'fertilizer'>('productivity');
  const [afdFilter, setAfdFilter] = useState<AfdelingFilter>('ALL');
  const [selectedBlock, setSelectedBlock] = useState<MasterBlock | null>(dataset.blocks[0] ?? null);

  const visibleBlocks = useMemo(() => {
    return afdFilter === 'ALL'
      ? dataset.blocks
      : dataset.blocks.filter((b) => b.afdeling === afdFilter);
  }, [dataset.blocks, afdFilter]);

  const getBlockColor = (b: MasterBlock): string => {
    if (layer === 'fertilizer') {
      if (b.fertilizerStatus === 'Selesai') return '#2F6F5E';
      if (b.fertilizerStatus === 'Sebagian') return '#D97706';
      return '#BE123C';
    }
    if (layer === 'budgetGap') {
      const gap = ((b.actualTonHa - b.budgetTonHa) / b.budgetTonHa) * 100;
      if (gap >= 0) return '#2F6F5E';
      if (gap >= -15) return '#D97706';
      return '#BE123C';
    }
    if (b.actualTonHa >= 1.35) return '#15803D';
    if (b.actualTonHa >= 1.15) return '#65A30D';
    if (b.actualTonHa >= 1.0) return '#D97706';
    return '#BE123C';
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.12em] text-[#9E1C35]">
            PENGELOLAAN / PETA GIS
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-[#1F1518]">Peta GIS Spasial Blok Kebun</h1>
          <p className="text-sm text-[#6B5A5F]">
            Visualisasi interaktif {dataset.blocks.length} blok lintas 4 Afdeling ({formatIdNumber(dataset.estate.totalHa, 0)} Ha)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter Afdeling Peta"
            value={afdFilter}
            onChange={(e) => setAfdFilter(e.target.value as AfdelingFilter)}
            className="h-9 rounded-xl bg-white border border-[#E2D5D2] px-3 text-xs font-semibold"
          >
            <option value="ALL">Semua AFD</option>
            {AFDELING_LIST.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <div className="inline-flex p-1 rounded-xl bg-white border border-[#EBE2DF]">
            {[
              { id: 'productivity', label: 'Ton/Ha' },
              { id: 'budgetGap', label: 'Capaian Budget' },
              { id: 'fertilizer', label: 'Pemupukan' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLayer(item.id as typeof layer)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  layer === item.id ? 'bg-[#9E1C35] text-white' : 'text-[#5C494E]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-[#EBE2DF] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-bold text-[#1F1518]">
              Grid Parcel Blok · Klik blok untuk inspeksi detail
            </h2>
            <div className="flex items-center gap-3 text-[11px] text-[#6B5A5F]">
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-[#15803D]" /> Optimal</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]" /> Perhatian</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-[#BE123C]" /> Prioritas</span>
            </div>
          </div>

          <div className="space-y-5" data-testid="gis-block-grid">
            {(afdFilter === 'ALL' ? AFDELING_LIST : [afdFilter]).map((afd) => {
              const afdBlocks = visibleBlocks.filter((b) => b.afdeling === afd);
              if (afdBlocks.length === 0) return null;
              const avgTonHa =
                afdBlocks.reduce((s, b) => s + b.actualTonHa, 0) / afdBlocks.length;
              return (
                <div key={afd}>
                  <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-[#F2EAE7]">
                    <span className="text-xs font-bold text-[#1F1518]">{afd}</span>
                    <span className="text-[11px] font-data text-[#6B5A5F]">
                      {afdBlocks.length} blok · Rata-rata {formatIdNumber(avgTonHa, 2)} Ton/Ha
                    </span>
                  </div>
                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                    {afdBlocks.map((b) => {
                      const isSelected = selectedBlock?.id === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSelectedBlock(b)}
                          title={`${b.code} (${b.afdeling}) · ${formatIdNumber(b.actualTonHa, 2)} Ton/Ha`}
                          style={{ backgroundColor: getBlockColor(b) }}
                          className={`h-9 rounded-lg text-[10px] font-data font-bold text-white flex items-center justify-center transition-transform hover:scale-105 cursor-pointer ${
                            isSelected ? 'ring-2 ring-[#1F1518] ring-offset-2 scale-105' : ''
                          }`}
                        >
                          {b.code.includes('-') ? b.code.split('-')[1] : b.code}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Block Inspector */}
        <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5 space-y-4">
          <div>
            <div className="text-[10px] font-bold tracking-[0.12em] text-[#9E1C35]">INSPEKTOR BLOK</div>
            <h2 className="mt-1 text-xl font-extrabold font-data text-[#1F1518]">
              {selectedBlock ? selectedBlock.code : 'Pilih Blok'}
            </h2>
            {selectedBlock && (
              <p className="text-xs text-[#6B5A5F]">
                {selectedBlock.afdeling} · Tahun Tanam {selectedBlock.plantingYear}
              </p>
            )}
          </div>

          {selectedBlock && (
            <dl className="divide-y divide-[#F5EEEC] text-xs">
              {[
                { label: 'Luas Produktif', value: `${formatIdNumber(selectedBlock.areaHa, 1)} Ha` },
                { label: 'Jumlah Pokok', value: `${formatIdNumber(selectedBlock.palms, 0)} Pkk (${Math.round(selectedBlock.palms / selectedBlock.areaHa)} SPH)` },
                { label: 'Produktivitas Aktual', value: `${formatIdNumber(selectedBlock.actualTonHa, 2)} Ton/Ha` },
                { label: 'Target Budget', value: `${formatIdNumber(selectedBlock.budgetTonHa, 2)} Ton/Ha` },
                {
                  label: 'Gap terhadap Budget',
                  value: `${formatIdNumber(((selectedBlock.actualTonHa - selectedBlock.budgetTonHa) / selectedBlock.budgetTonHa) * 100, 1)}%`,
                },
                { label: 'BJR Blok', value: `${formatIdNumber(selectedBlock.bjr, 2)} Kg/Jjg` },
                { label: 'Status Pemupukan', value: selectedBlock.fertilizerStatus },
              ].map((row) => (
                <div key={row.label} className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-[#6B5A5F]">{row.label}</dt>
                  <dd className="font-data font-bold text-[#1F1518]">{row.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- MASTER BLOK VIEW ---------------- */
interface MasterBlokViewProps {
  dataset: EstateDataset;
  onAddBlock: (block: Omit<MasterBlock, 'id'>) => void;
  onDeleteBlock: (id: string, code: string) => void;
}

export const MasterBlokView: React.FC<MasterBlokViewProps> = ({
  dataset,
  onAddBlock,
  onDeleteBlock,
}) => {
  const [search, setSearch] = useState('');
  const [afdFilter, setAfdFilter] = useState<AfdelingFilter>('ALL');
  const [code, setCode] = useState('A1-B051');
  const [afdeling, setAfdeling] = useState<AfdelingCode>('AFD 1');
  const [areaHa, setAreaHa] = useState('15');
  const [plantingYear, setPlantingYear] = useState('2018');
  const [budgetTonHa, setBudgetTonHa] = useState('1.35');
  const [actualTonHa, setActualTonHa] = useState('1.28');
  const [feedback, setFeedback] = useState('');

  const filteredBlocks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dataset.blocks.filter((b) => {
      if (afdFilter !== 'ALL' && b.afdeling !== afdFilter) return false;
      if (q && !b.code.toLowerCase().includes(q) && !b.afdeling.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [dataset.blocks, afdFilter, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    const area = Math.max(0.5, Number(areaHa) || 15);
    onAddBlock({
      code: cleaned,
      afdeling,
      areaHa: area,
      plantingYear: Number(plantingYear) || 2018,
      palms: Math.round(area * 136),
      budgetTonHa: Number(budgetTonHa) || 1.35,
      actualTonHa: Number(actualTonHa) || 1.2,
      lastYearTonHa: Number(actualTonHa) || 1.15,
      bjr: 11.2,
      fertilizerStatus: 'Sebagian',
    });
    setFeedback(`Master Blok ${cleaned} berhasil ditambahkan.`);
    setCode(`A1-B${String(dataset.blocks.length + 2).padStart(3, '0')}`);
  };

  const handleExportCsv = () => {
    const csv = exportRowsToCsv(
      ['Kode Blok', 'Afdeling', 'Luas (Ha)', 'Tahun Tanam', 'Pokok', 'Budget Ton/Ha', 'Aktual Ton/Ha', 'BJR'],
      filteredBlocks.map((b) => [
        b.code,
        b.afdeling,
        b.areaHa,
        b.plantingYear,
        b.palms,
        b.budgetTonHa,
        b.actualTonHa,
        b.bjr,
      ])
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'master-blok-estate.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.12em] text-[#9E1C35]">
            PENGELOLAAN / MASTER BLOK
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-[#1F1518]">Master Blok ({dataset.blocks.length})</h1>
          <p className="text-sm text-[#6B5A5F]">Registri luas produktif, populasi pokok, tahun tanam, dan target blok</p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#E2D5D2] hover:bg-[#FAF4F2] text-xs font-semibold text-[#1F1518] cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#9E1C35]" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#EBE2DF] p-5 space-y-3">
          <h2 className="text-base font-bold text-[#1F1518]">Tambah Master Blok</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="blk-code" className="block text-xs font-semibold text-[#4A383D] mb-1">Kode Blok</label>
              <input
                id="blk-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
              />
            </div>
            <div>
              <label htmlFor="blk-afd" className="block text-xs font-semibold text-[#4A383D] mb-1">Afdeling</label>
              <select
                id="blk-afd"
                value={afdeling}
                onChange={(e) => setAfdeling(e.target.value as AfdelingCode)}
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs bg-white"
              >
                {AFDELING_LIST.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="blk-ha" className="block text-xs font-semibold text-[#4A383D] mb-1">Luas (Ha)</label>
              <input
                id="blk-ha"
                type="number"
                step="0.1"
                value={areaHa}
                onChange={(e) => setAreaHa(e.target.value)}
                required
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
              />
            </div>
            <div>
              <label htmlFor="blk-yr" className="block text-xs font-semibold text-[#4A383D] mb-1">Tahun Tanam</label>
              <input
                id="blk-yr"
                type="number"
                value={plantingYear}
                onChange={(e) => setPlantingYear(e.target.value)}
                required
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="blk-bgt" className="block text-xs font-semibold text-[#4A383D] mb-1">Budget Ton/Ha</label>
              <input
                id="blk-bgt"
                type="number"
                step="0.01"
                value={budgetTonHa}
                onChange={(e) => setBudgetTonHa(e.target.value)}
                required
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
              />
            </div>
            <div>
              <label htmlFor="blk-act" className="block text-xs font-semibold text-[#4A383D] mb-1">Aktual Ton/Ha</label>
              <input
                id="blk-act"
                type="number"
                step="0.01"
                value={actualTonHa}
                onChange={(e) => setActualTonHa(e.target.value)}
                required
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs font-data"
              />
            </div>
          </div>
          {feedback && <p className="text-xs font-medium text-[#15803D]">{feedback}</p>}
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#9E1C35] hover:bg-[#82152A] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Simpan Blok</span>
          </button>
        </form>

        <div className="xl:col-span-2 bg-white rounded-2xl border border-[#EBE2DF] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-bold text-[#1F1518]">Daftar Master Blok</h2>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#7A686D] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  aria-label="Cari kode blok"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari blok..."
                  className="h-9 pl-8 pr-3 rounded-xl border border-[#E2D5D2] text-xs"
                />
              </div>
              <select
                aria-label="Filter Afdeling Master Blok"
                value={afdFilter}
                onChange={(e) => setAfdFilter(e.target.value as AfdelingFilter)}
                className="h-9 rounded-xl border border-[#E2D5D2] px-2.5 text-xs bg-white"
              >
                <option value="ALL">Semua AFD</option>
                {AFDELING_LIST.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[420px]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-[#EFE6E4] text-[#7A686D]">
                  <th className="py-2 pr-3">Blok</th>
                  <th className="py-2 px-3">AFD</th>
                  <th className="py-2 px-3 text-right">Luas (Ha)</th>
                  <th className="py-2 px-3 text-right">Thn Tanam</th>
                  <th className="py-2 px-3 text-right">Aktual / Budget</th>
                  <th className="py-2 pl-3 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EEEC]">
                {filteredBlocks.slice(0, 50).map((b) => (
                  <tr key={b.id} className="hover:bg-[#FCF9F8]">
                    <td className="py-2 pr-3 font-bold font-data text-[#1F1518]">{b.code}</td>
                    <td className="py-2 px-3 text-[#6B5A5F]">{b.afdeling}</td>
                    <td className="py-2 px-3 text-right font-data">{formatIdNumber(b.areaHa, 1)}</td>
                    <td className="py-2 px-3 text-right font-data">{b.plantingYear}</td>
                    <td className="py-2 px-3 text-right font-data">
                      <strong>{formatIdNumber(b.actualTonHa, 2)}</strong> / {formatIdNumber(b.budgetTonHa, 2)}
                    </td>
                    <td className="py-2 pl-3 text-right">
                      <button
                        type="button"
                        aria-label={`Hapus blok ${b.code}`}
                        onClick={() => onDeleteBlock(b.id, b.code)}
                        className="p-1.5 rounded-lg text-[#BE123C] hover:bg-[#FFF1F2] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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

/* ---------------- MASTER DATA EXCEL VIEW ---------------- */
interface MasterExcelViewProps {
  dataset: EstateDataset;
  onImportDataset: (next: Partial<EstateDataset>) => void;
  onResetDemo: () => void;
}

export const MasterExcelView: React.FC<MasterExcelViewProps> = ({
  dataset,
  onImportDataset,
  onResetDemo,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  const handleDownloadExcel = () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dataset.blocks), 'Master_Blok');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dataset.monthlyProduction), 'Produksi_Bulanan');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dataset.fertilizerLogs), 'Pemupukan');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dataset.costRecords), 'Biaya_Operasional');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dataset.workPlans), 'RKT_RKB_RKH');
    XLSX.writeFile(wb, `${dataset.estate.code.toLowerCase()}-master-data-estate.xlsx`);
    setStatusMsg('File Master Data Excel (.xlsx) berisi 5 sheet berhasil diunduh.');
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(dataset, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${dataset.estate.code.toLowerCase()}-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup JSON seluruh data estate berhasil diunduh.');
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (file.name.endsWith('.json')) {
        const text = await file.text();
        const parsed = JSON.parse(text) as Partial<EstateDataset>;
        onImportDataset(parsed);
        setStatusMsg(`Berhasil memulihkan data dari backup JSON: ${file.name}`);
      } else {
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(buffer);
        const firstSheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet);
        if (rows.length > 0 && 'code' in rows[0] && 'afdeling' in rows[0]) {
          const importedBlocks: MasterBlock[] = rows.map((r, i) => ({
            id: `imp-${Date.now()}-${i}`,
            code: String(r.code),
            afdeling: (['AFD 1', 'AFD 2', 'AFD 3', 'AFD 4'].includes(String(r.afdeling))
              ? String(r.afdeling)
              : 'AFD 1') as AfdelingCode,
            areaHa: Number(r.areaHa) || 15,
            plantingYear: Number(r.plantingYear) || 2016,
            palms: Number(r.palms) || 2040,
            budgetTonHa: Number(r.budgetTonHa) || 1.35,
            actualTonHa: Number(r.actualTonHa) || 1.2,
            lastYearTonHa: null,
            bjr: Number(r.bjr) || 11.0,
            fertilizerStatus: 'Sebagian',
          }));
          onImportDataset({ blocks: importedBlocks });
          setStatusMsg(`Berhasil mengimpor ${importedBlocks.length} baris Master Blok dari ${file.name}.`);
        } else {
          setStatusMsg(`File ${file.name} terbaca (${rows.length} baris). Pastikan header kolom mengikuti template Master Blok.`);
        }
      }
    } catch {
      setStatusMsg('Gagal membaca file. Pastikan format .xlsx atau .json valid.');
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <div className="text-[11px] font-bold tracking-[0.12em] text-[#9E1C35]">
          PENGELOLAAN / MASTER DATA EXCEL
        </div>
        <h1 className="mt-1 text-2xl font-extrabold text-[#1F1518]">Master Data Terpadu</h1>
        <p className="text-sm text-[#6B5A5F]">Ekspor template Excel multi-sheet, backup JSON, dan unggah pembaruan data</p>
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-3 text-xs font-semibold text-[#15803D]">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5 flex flex-col justify-between gap-4">
          <div>
            <FileSpreadsheet className="w-7 h-7 text-[#9E1C35]" />
            <h2 className="mt-3 text-base font-bold text-[#1F1518]">Unduh Semua Data</h2>
            <p className="mt-1 text-xs text-[#6B5A5F]">
              Ekspor workbook Excel berisi Master Blok, Produksi, Pemupukan, Biaya, dan RKT/RKB/RKH.
            </p>
          </div>
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleDownloadExcel}
              className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-xl bg-[#9E1C35] hover:bg-[#82152A] text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Semua Master Excel</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-xl bg-white border border-[#E2D5D2] hover:bg-[#FAF4F2] text-xs font-semibold text-[#1F1518] cursor-pointer"
            >
              <FileJson className="w-4 h-4 text-[#9E1C35]" />
              <span>Unduh Backup JSON</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5 flex flex-col justify-between gap-4">
          <div>
            <Upload className="w-7 h-7 text-[#9E1C35]" />
            <h2 className="mt-3 text-base font-bold text-[#1F1518]">Upload Excel / JSON Master</h2>
            <p className="mt-1 text-xs text-[#6B5A5F]">
              Unggah file .xlsx atau backup .json untuk memperbarui data seluruh menu secara otomatis.
            </p>
          </div>
          <div>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv,.json"
              onChange={handleUploadFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-xl bg-[#231118] hover:bg-[#3A1C27] text-white text-xs font-semibold cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload &amp; Validasi Master</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5 flex flex-col justify-between gap-4">
          <div>
            <RefreshCw className="w-7 h-7 text-[#9E1C35]" />
            <h2 className="mt-3 text-base font-bold text-[#1F1518]">Kontrol Data Simulasi</h2>
            <p className="mt-1 text-xs text-[#6B5A5F]">
              Muat ulang dataset demo lengkap Estate Kalimantan (200 blok · 4 Afdeling · 3.000 Ha).
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onResetDemo();
              setStatusMsg('Dataset demo lengkap Estate Kalimantan berhasil dimuat ulang.');
            }}
            className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-xl bg-white border border-[#E2D5D2] hover:bg-[#FAF4F2] text-xs font-semibold text-[#1F1518] cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 text-[#9E1C35]" />
            <span>Muat Ulang Data Demo</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- USER & ROLE VIEW ---------------- */
interface UserRoleViewProps {
  dataset: EstateDataset;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateEstate: (next: EstateProfile) => void;
  onAddMember: (member: Omit<EstateMemberRecord, 'id'>) => void;
}

export const UserRoleView: React.FC<UserRoleViewProps> = ({
  dataset,
  user,
  authLoading,
  onSignIn,
  onSignOut,
  onUpdateEstate,
  onAddMember,
}) => {
  const [estateName, setEstateName] = useState(dataset.estate.name);
  const [region, setRegion] = useState(dataset.estate.region);
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<EstateMemberRecord['role']>('Asisten Afdeling');
  const [memberAfd, setMemberAfd] = useState<EstateMemberRecord['afdeling']>('AFD 1');
  const [savedMsg, setSavedMsg] = useState('');

  const handleSaveEstate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!estateName.trim()) return;
    onUpdateEstate({
      ...dataset.estate,
      name: estateName.trim(),
      region: region.trim() || 'Kalimantan',
    });
    setSavedMsg('Profil estate berhasil diperbarui.');
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim() || !memberEmail.trim()) return;
    onAddMember({
      name: memberName.trim(),
      email: memberEmail.trim(),
      role: memberRole,
      afdeling: memberAfd,
      active: true,
    });
    setMemberName('');
    setMemberEmail('');
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <div className="text-[11px] font-bold tracking-[0.12em] text-[#9E1C35]">
          PENGELOLAAN / USER &amp; ROLE
        </div>
        <h1 className="mt-1 text-2xl font-extrabold text-[#1F1518]">User, Role &amp; Sinkronisasi Cloud</h1>
        <p className="text-sm text-[#6B5A5F]">Autentikasi Google Firebase, profil estate, dan hak akses tim kebun</p>
      </div>

      {/* Firebase Auth Card */}
      <div className="bg-white rounded-2xl border border-[#EBE2DF] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#FDF2F4] text-[#9E1C35] flex items-center justify-center shrink-0">
            <Cloud className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#1F1518]">
              {user ? `Masuk sebagai ${user.displayName || user.email}` : 'Sinkronisasi Cloud Firebase Firestore'}
            </div>
            <div className="text-xs text-[#6B5A5F]">
              {user
                ? `${user.email} · Perubahan Master Blok, Pemupukan, dan RKT/RKB/RKH otomatis tersimpan ke cloud.`
                : 'Masuk dengan akun Google untuk menyimpan dan menyinkronkan data estate lintas perangkat.'}
            </div>
          </div>
        </div>
        {user ? (
          <button
            type="button"
            disabled={authLoading}
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E2D5D2] hover:bg-[#FAF4F2] text-xs font-semibold text-[#1F1518] cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={authLoading}
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#9E1C35] hover:bg-[#82152A] text-white text-xs font-semibold cursor-pointer shrink-0"
          >
            <LogIn className="w-4 h-4" />
            <span>Masuk dengan Google</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="space-y-5">
          <form onSubmit={handleSaveEstate} className="bg-white rounded-2xl border border-[#EBE2DF] p-5 space-y-3">
            <h2 className="text-base font-bold text-[#1F1518]">Identitas Estate</h2>
            <div>
              <label htmlFor="est-name" className="block text-xs font-semibold text-[#4A383D] mb-1">Nama Estate</label>
              <input
                id="est-name"
                value={estateName}
                onChange={(e) => setEstateName(e.target.value)}
                required
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs"
              />
            </div>
            <div>
              <label htmlFor="est-reg" className="block text-xs font-semibold text-[#4A383D] mb-1">Wilayah / Region</label>
              <input
                id="est-reg"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                required
                className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs"
              />
            </div>
            {savedMsg && <p className="text-xs font-medium text-[#15803D]">{savedMsg}</p>}
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-[#231118] hover:bg-[#3A1C27] text-white text-xs font-semibold cursor-pointer"
            >
              Simpan Identitas Estate
            </button>
          </form>

          <form onSubmit={handleAddMember} className="bg-white rounded-2xl border border-[#EBE2DF] p-5 space-y-3">
            <h2 className="text-base font-bold text-[#1F1518]">Tambah Pengguna &amp; Role</h2>
            <input
              aria-label="Nama Pengguna"
              placeholder="Nama lengkap"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              required
              className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs"
            />
            <input
              aria-label="Email Pengguna"
              type="email"
              placeholder="email@perusahaan.co.id"
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
              required
              className="w-full h-10 rounded-xl border border-[#E2D5D2] px-3 text-xs"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                aria-label="Role Pengguna"
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value as EstateMemberRecord['role'])}
                className="h-10 rounded-xl border border-[#E2D5D2] px-2.5 text-xs bg-white"
              >
                <option value="Estate Manager">Estate Manager</option>
                <option value="Asisten Kepala">Asisten Kepala</option>
                <option value="Asisten Afdeling">Asisten Afdeling</option>
                <option value="Krani Produksi">Krani Produksi</option>
              </select>
              <select
                aria-label="Cakupan Afdeling"
                value={memberAfd}
                onChange={(e) => setMemberAfd(e.target.value as EstateMemberRecord['afdeling'])}
                className="h-10 rounded-xl border border-[#E2D5D2] px-2.5 text-xs bg-white"
              >
                <option value="Semua AFD">Semua AFD</option>
                {AFDELING_LIST.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-[#9E1C35] hover:bg-[#82152A] text-white text-xs font-semibold cursor-pointer"
            >
              Tambah Anggota Tim
            </button>
          </form>
        </div>

        <div className="xl:col-span-2 bg-white rounded-2xl border border-[#EBE2DF] p-5 overflow-x-auto">
          <h2 className="text-base font-bold text-[#1F1518] mb-3">Struktur Akses Tim Estate ({dataset.members.length})</h2>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#EFE6E4] text-[#7A686D]">
                <th className="py-2.5 pr-3">Nama</th>
                <th className="py-2.5 px-3">Email</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Cakupan</th>
                <th className="py-2.5 pl-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EEEC]">
              {dataset.members.map((m) => (
                <tr key={m.id}>
                  <td className="py-2.5 pr-3 font-bold text-[#1F1518]">{m.name}</td>
                  <td className="py-2.5 px-3 font-data text-[#6B5A5F]">{m.email}</td>
                  <td className="py-2.5 px-3 font-semibold text-[#9E1C35]">{m.role}</td>
                  <td className="py-2.5 px-3 text-[#5C494E]">{m.afdeling}</td>
                  <td className="py-2.5 pl-3 font-bold text-[#15803D]">
                    {m.active ? 'Aktif' : 'Nonaktif'}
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
