import React from 'react';
import { AfdelingFilter, DashboardFilters, PeriodMode } from '../types/estate';
import { AFDELING_LIST, MONTH_LABELS } from '../data/seedEstateData';

interface FilterBarProps {
  filters: DashboardFilters;
  onChange: (next: DashboardFilters) => void;
  showPeriod?: boolean;
}

const PERIOD_OPTIONS: { value: PeriodMode; label: string; title: string }[] = [
  { value: 'BI', label: 'BI', title: 'Bulan Ini' },
  { value: 'SBI', label: 'SBI', title: 'Sampai Bulan Ini (Kumulatif)' },
  { value: 'YTH', label: 'YTH', title: 'Year to Harvest / Tahunan' },
];

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  onChange,
  showPeriod = true,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-1">
      {showPeriod ? (
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold text-[#6B5A5F]">Periode</span>
          <div
            role="group"
            aria-label="Pilih periode"
            className="inline-flex items-center p-1 rounded-xl bg-white border border-[#E7DCD9] shadow-2xs"
          >
            {PERIOD_OPTIONS.map((opt) => {
              const active = filters.period === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  title={opt.title}
                  aria-pressed={active}
                  onClick={() => onChange({ ...filters, period: opt.value })}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#9E1C35] text-white shadow-xs'
                      : 'text-[#5C494E] hover:text-[#1F1518] hover:bg-[#FAF5F3]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div />
      )}

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-[#6B5A5F] mr-0.5">Filter</span>
        <select
          aria-label="Tahun"
          value={filters.year}
          onChange={(e) => onChange({ ...filters, year: Number(e.target.value) })}
          className="h-9 rounded-xl bg-white border border-[#E7DCD9] px-3 text-xs font-semibold text-[#1F1518] focus:outline-none focus:ring-2 focus:ring-[#9E1C35]/25 cursor-pointer"
        >
          {[2024, 2025, 2026].map((yr) => (
            <option key={yr} value={yr}>
              {yr}
            </option>
          ))}
        </select>

        <select
          aria-label="Bulan"
          value={filters.month}
          onChange={(e) => onChange({ ...filters, month: Number(e.target.value) })}
          className="h-9 rounded-xl bg-white border border-[#E7DCD9] px-3 text-xs font-semibold text-[#1F1518] focus:outline-none focus:ring-2 focus:ring-[#9E1C35]/25 cursor-pointer"
        >
          {MONTH_LABELS.map((label, idx) => (
            <option key={label} value={idx + 1}>
              {label}
            </option>
          ))}
        </select>

        <select
          aria-label="Afdeling"
          value={filters.afdeling}
          onChange={(e) => onChange({ ...filters, afdeling: e.target.value as AfdelingFilter })}
          className="h-9 rounded-xl bg-white border border-[#E7DCD9] px-3 text-xs font-semibold text-[#1F1518] focus:outline-none focus:ring-2 focus:ring-[#9E1C35]/25 cursor-pointer"
        >
          <option value="ALL">Semua AFD</option>
          {AFDELING_LIST.map((afd) => (
            <option key={afd} value={afd}>
              {afd}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
