import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  AfdelingPerformanceItem,
  BlockDeviationRow,
  CostCategoryAgg,
  DashboardKpis,
  FertilizerTypeAgg,
  formatIdNumber,
  ManagementSummary,
} from '../utils/estateCalculations';
import { DashboardFilters, EstateProfile } from '../types/estate';
import { MONTH_LABELS } from '../data/seedEstateData';

interface PresentationOverlayProps {
  estate: EstateProfile;
  filters: DashboardFilters;
  kpis: DashboardKpis;
  summary: ManagementSummary;
  afdBreakdown: AfdelingPerformanceItem[];
  belowBudget: BlockDeviationRow[];
  fertilizerByType: FertilizerTypeAgg[];
  costByCategory: CostCategoryAgg[];
  onClose: () => void;
}

export const PresentationOverlay: React.FC<PresentationOverlayProps> = ({
  estate,
  filters,
  kpis,
  summary,
  afdBreakdown,
  belowBudget,
  fertilizerByType,
  costByCategory,
  onClose,
}) => {
  const [slide, setSlide] = useState(0);
  const totalSlides = 3;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mode Presentasi Eksekutif"
      className="fixed inset-0 z-50 bg-[#1B0C11] text-white flex flex-col"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
        <div>
          <div className="text-xs font-semibold tracking-wider text-[#F3B09D]">
            MODE PRESENTASI EKSEKUTIF · {estate.name}
          </div>
          <div className="text-sm font-bold text-white mt-0.5">
            Periode {filters.period} · {MONTH_LABELS[filters.month - 1]} {filters.year} ·{' '}
            {filters.afdeling === 'ALL' ? 'Semua AFD' : filters.afdeling}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-data text-white/60">
            Slide {slide + 1} / {totalSlides}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {/* Slide Stage */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 lg:p-10 flex justify-center">
        <div className="max-w-5xl w-full my-auto">
          {slide === 0 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl lg:text-3xl font-extrabold tracking-tight">
                  Ringkasan Kinerja Utama Estate
                </h2>
                <p className="mt-2 text-sm text-white/70">{summary.subtext}</p>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Produksi Aktual', val: `${formatIdNumber(kpis.actualTon, 1)} Ton` },
                  { label: 'Capaian Budget', val: `${formatIdNumber(kpis.achievementPct, 1)}%` },
                  { label: 'Produktivitas', val: `${formatIdNumber(kpis.productivityTonHa, 2)} Ton/Ha` },
                  { label: 'BJR Rata-rata', val: `${formatIdNumber(kpis.bjrKgPerJjg, 2)} Kg/Jjg` },
                  { label: 'Prestasi Panen', val: `${formatIdNumber(kpis.harvestKgPerHk, 0)} Kg/HK` },
                  { label: 'AKP Tertimbang', val: `${formatIdNumber(kpis.akpPct, 1)}%` },
                  { label: 'Biaya Aktual', val: `${formatIdNumber(kpis.costRpPerKg, 0)} Rp/Kg` },
                  { label: 'Biaya per Hektare', val: `${formatIdNumber(kpis.costRpPerHa, 0)} Rp/Ha` },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl bg-white/[0.06] border border-white/10 p-5"
                  >
                    <div className="text-xs text-white/60">{item.label}</div>
                    <div className="mt-2 text-2xl font-bold font-data text-white">{item.val}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {slide === 1 && (
            <div className="space-y-6">
              <h2 className="text-2xl lg:text-3xl font-extrabold tracking-tight">
                Performa Afdeling &amp; Prioritas Blok di Bawah Budget
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-5 space-y-3">
                  <div className="text-sm font-semibold text-[#F3B09D]">Kontribusi per Afdeling</div>
                  {afdBreakdown.map((a) => (
                    <div key={a.afdeling} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-data">
                        <span className="font-sans font-semibold">{a.afdeling}</span>
                        <span>
                          {formatIdNumber(a.actualTon, 1)} Ton ({formatIdNumber(a.sharePct, 1)}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#C82342] to-[#E25A3C]"
                          style={{ width: `${Math.min(100, a.sharePct * 3.5)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-5">
                  <div className="text-sm font-semibold text-[#F3B09D] mb-3">
                    5 Blok Deviasi Terbesar
                  </div>
                  <div className="space-y-2">
                    {belowBudget.slice(0, 5).map((b) => (
                      <div
                        key={b.code}
                        className="flex items-center justify-between text-xs py-2 border-b border-white/10 last:border-0"
                      >
                        <div>
                          <span className="font-bold">{b.code}</span>
                          <span className="text-white/55 ml-2">{b.afdeling}</span>
                        </div>
                        <div className="font-data">
                          {formatIdNumber(b.actualTonHa, 2)} / {formatIdNumber(b.comparatorTonHa, 2)} Ton/Ha
                          <span className="ml-3 text-[#FB7185] font-semibold">
                            {formatIdNumber(b.gapPct, 1)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {slide === 2 && (
            <div className="space-y-6">
              <h2 className="text-2xl lg:text-3xl font-extrabold tracking-tight">
                Realisasi Pemupukan &amp; Pengendalian Biaya
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-5 space-y-2.5">
                  <div className="text-sm font-semibold text-[#F3B09D]">
                    Program vs Aktual Pemupukan (Ton)
                  </div>
                  {fertilizerByType.map((f) => (
                    <div
                      key={f.type}
                      className="flex items-center justify-between text-xs py-1.5 border-b border-white/10 last:border-0"
                    >
                      <span className="font-semibold">{f.type}</span>
                      <span className="font-data">
                        {formatIdNumber(f.actualTon, 1)} / {formatIdNumber(f.programTon, 1)} Ton (
                        {formatIdNumber(f.achievementPct, 1)}%)
                      </span>
                    </div>
                  ))}
                </div>
                <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-5 space-y-2.5">
                  <div className="text-sm font-semibold text-[#F3B09D]">
                    Budget vs Aktual Biaya (Rp Juta)
                  </div>
                  {costByCategory.map((c) => (
                    <div
                      key={c.category}
                      className="flex items-center justify-between text-xs py-1.5 border-b border-white/10 last:border-0"
                    >
                      <span className="font-semibold">{c.category}</span>
                      <span className="font-data">
                        {formatIdNumber(c.actualRpJuta, 0)} / {formatIdNumber(c.budgetRpJuta, 0)} Jt
                        <span
                          className={`ml-2 ${
                            c.varianceRpJuta <= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          ({c.varianceRpJuta <= 0 ? '' : '+'}
                          {formatIdNumber(c.varianceRpJuta, 0)})
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setSlide((s) => (s === 0 ? totalSlides - 1 : s - 1))}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Sebelumnya</span>
        </button>
        <div className="flex items-center gap-2">
          {[0, 1, 2].map((idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Slide ${idx + 1}`}
              onClick={() => setSlide(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                slide === idx ? 'w-8 bg-[#E25A3C]' : 'w-2 bg-white/30'
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => setSlide((s) => (s === totalSlides - 1 ? 0 : s + 1))}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C82342] hover:bg-[#A91C36] text-xs font-semibold cursor-pointer"
        >
          <span>Berikutnya</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
