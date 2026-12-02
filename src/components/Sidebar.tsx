import React from 'react';
import {
  BarChart3,
  Calendar,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  Database,
  DollarSign,
  FileSpreadsheet,
  FlaskConical,
  History,
  LayoutGrid,
  Layers,
  Map as MapIcon,
  ShieldCheck,
  Sprout,
  TrendingUp,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { EstateProfile, NavModuleId } from '../types/estate';

export interface NavItemConfig {
  id: NavModuleId;
  label: string;
  group: 'UTAMA' | 'OPERASIONAL KEBUN' | 'PENGELOLAAN';
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'UTAMA', icon: LayoutGrid },
  { id: 'produksi', label: 'Produksi', group: 'UTAMA', icon: TrendingUp },
  { id: 'historis', label: 'Historis Produksi', group: 'UTAMA', icon: History },

  { id: 'rkt', label: 'RKT • Tahunan', group: 'OPERASIONAL KEBUN', icon: Calendar },
  { id: 'rkb', label: 'RKB • Bulanan', group: 'OPERASIONAL KEBUN', icon: CalendarRange },
  { id: 'rkh', label: 'RKH • Harian', group: 'OPERASIONAL KEBUN', icon: CalendarDays },
  { id: 'monitoring_mingguan', label: 'Monitoring Mingguan', group: 'OPERASIONAL KEBUN', icon: BarChart3 },
  { id: 'pemeliharaan', label: 'Pemeliharaan', group: 'OPERASIONAL KEBUN', icon: Sprout },
  { id: 'pemupukan', label: 'Pemupukan', group: 'OPERASIONAL KEBUN', icon: FlaskConical },
  { id: 'unit_kebun', label: 'Unit Kebun', group: 'OPERASIONAL KEBUN', icon: Truck },
  { id: 'biaya', label: 'Biaya Operasional', group: 'OPERASIONAL KEBUN', icon: DollarSign },
  { id: 'tenaga_kerja', label: 'Tenaga Kerja', group: 'OPERASIONAL KEBUN', icon: Users },
  { id: 'laporan_harian', label: 'Laporan Harian', group: 'OPERASIONAL KEBUN', icon: ClipboardList },

  { id: 'peta_gis', label: 'Peta GIS', group: 'PENGELOLAAN', icon: MapIcon },
  { id: 'master_blok', label: 'Master Blok', group: 'PENGELOLAAN', icon: Layers },
  { id: 'master_excel', label: 'Master Data Excel', group: 'PENGELOLAAN', icon: FileSpreadsheet },
  { id: 'user_role', label: 'User & Role', group: 'PENGELOLAAN', icon: ShieldCheck },
];

interface SidebarProps {
  activeModule: NavModuleId;
  onSelectModule: (id: NavModuleId) => void;
  estate: EstateProfile;
  isCloudSynced: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  estate,
  isCloudSynced,
  mobileOpen,
  onCloseMobile,
}) => {
  const groups: ('UTAMA' | 'OPERASIONAL KEBUN' | 'PENGELOLAAN')[] = [
    'UTAMA',
    'OPERASIONAL KEBUN',
    'PENGELOLAAN',
  ];

  const handleNavClick = (id: NavModuleId) => {
    onSelectModule(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#251118] via-[#220F16] to-[#1A0B10] text-white select-none">
      {/* Brand Header */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-full overflow-hidden border border-[#F3E2AE]/40 shrink-0 bg-[#3B1220] flex items-center justify-center">
            <img
              src="/src/assets/images/estate_logo_emblem_1796048234490.jpg"
              alt="Logo Estate Administrasi"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-extrabold tracking-wide text-white truncate">
              ESTATE ADMINISTRASI
            </div>
            <div className="text-[10px] font-medium tracking-wider text-white/55 truncate">
              CORE ESTATE MANAGEMENT
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu navigasi"
          className="lg:hidden p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Estate Context Box */}
      <div className="px-3.5 pb-3">
        <button
          type="button"
          onClick={() => handleNavClick('user_role')}
          className="w-full text-left rounded-xl bg-white/[0.05] hover:bg-white/[0.08] border border-white/10 px-3 py-2 transition-colors cursor-pointer"
        >
          <div className="text-xs font-semibold text-white truncate">{estate.name}</div>
          <div className="mt-0.5 text-[11px] text-white/60 flex items-center gap-1.5">
            <span>{estate.region}</span>
            <span aria-hidden="true">·</span>
            <span>{isCloudSynced ? 'Cloud Aktif' : 'Mode Simulasi'}</span>
          </div>
        </button>
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-3">
        {groups.map((group) => {
          const items = NAV_ITEMS.filter((i) => i.group === group);
          return (
            <div key={group}>
              <div className="px-3 pb-1 text-[10px] font-bold tracking-[0.12em] text-white/40">
                {group}
              </div>
              <nav aria-label={group} className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-gradient-to-r from-[#C82342] to-[#E25A3C] text-white font-semibold shadow-sm'
                          : 'text-white/75 hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0 opacity-90" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          );
        })}
      </div>

      {/* Compact Footer */}
      <div className="px-4 py-3.5 border-t border-white/10 text-[11px] text-white/50">
        <div className="flex items-center gap-2 font-semibold text-white/80">
          <Database className="w-3.5 h-3.5 text-[#E25A3C]" aria-hidden="true" />
          <span>ESTATE ADMINISTRASI</span>
        </div>
        <div className="mt-1 text-[10px] text-white/45">
          {isCloudSynced ? 'Terhubung Firebase Cloud' : 'PWA · Data Simulasi & Cloud'}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-[252px] z-30 border-r border-[#331822]">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[272px] max-w-[84vw] h-full z-10 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
