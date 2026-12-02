import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  CalendarDays,
  FlaskConical,
  LayoutGrid,
  LogIn,
  Menu,
  TrendingUp,
} from 'lucide-react';
import { auth, googleAuthProvider } from './lib/firebase';
import {
  deleteBlockFromFirestore,
  ensureUserAndEstate,
  saveBlockToFirestore,
  saveFertilizerLogToFirestore,
  saveMemberToFirestore,
  saveWorkPlanToFirestore,
  subscribeEstateSubcollections,
} from './services/estateFirestore';
import { createSeedEstateDataset } from './data/seedEstateData';
import {
  AfdelingCode,
  CostCategory,
  DailyReportRecord,
  DashboardFilters,
  EstateDataset,
  EstateMemberRecord,
  EstateProfile,
  FertilizerRecord,
  FleetUnitRecord,
  MaintenanceWorkType,
  MasterBlock,
  NavModuleId,
  WorkforceAttendanceRecord,
  WorkPlanRecord,
} from './types/estate';
import {
  computeAfdelingBreakdown,
  computeBelowBudgetBlocks,
  computeCostSummary,
  computeDashboardKpis,
  computeFertilizerSummary,
  computeManagementSummary,
} from './utils/estateCalculations';
import { NAV_ITEMS, Sidebar } from './components/Sidebar';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PresentationOverlay } from './components/PresentationOverlay';
import { DashboardView } from './views/DashboardView';
import { HistorisProduksiView, ProduksiView } from './views/ProductionViews';
import { MonitoringMingguanView, WorkPlanView } from './views/WorkPlanViews';
import {
  BiayaOperasionalView,
  LaporanHarianView,
  PemeliharaanView,
  PemupukanView,
  TenagaKerjaView,
  UnitKebunView,
} from './views/AgronomyViews';
import {
  MasterBlokView,
  MasterExcelView,
  PetaGisView,
  UserRoleView,
} from './views/ManagementViews';

export default function App() {
  const [dataset, setDataset] = useState<EstateDataset>(() => createSeedEstateDataset());
  const [activeModule, setActiveModule] = useState<NavModuleId>('dashboard');
  const [filters, setFilters] = useState<DashboardFilters>({
    period: 'BI',
    year: 2026,
    month: 10,
    afdeling: 'ALL',
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [presentationOpen, setPresentationOpen] = useState(false);

  // Firebase Auth & Cloud Sync State
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [cloudEstateId, setCloudEstateId] = useState<string | null>(null);

  useEffect(() => {
    let unsubCloud: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (unsubCloud) {
        unsubCloud();
        unsubCloud = null;
      }
      if (nextUser) {
        try {
          const estateId = await ensureUserAndEstate(nextUser, dataset.estate);
          setCloudEstateId(estateId);
          unsubCloud = subscribeEstateSubcollections(nextUser.uid, estateId, {
            onBlocks: (cloudBlocks) => {
              setDataset((prev) => {
                const map = new Map(prev.blocks.map((b) => [b.code, b]));
                cloudBlocks.forEach((cb) => map.set(cb.code, cb));
                return { ...prev, blocks: Array.from(map.values()) };
              });
            },
            onFertilizerLogs: (cloudLogs) => {
              setDataset((prev) => {
                const ids = new Set(cloudLogs.map((l) => l.id));
                return {
                  ...prev,
                  fertilizerLogs: [...cloudLogs, ...prev.fertilizerLogs.filter((l) => !ids.has(l.id))],
                };
              });
            },
            onWorkPlans: (cloudPlans) => {
              setDataset((prev) => {
                const ids = new Set(cloudPlans.map((p) => p.id));
                return {
                  ...prev,
                  workPlans: [...cloudPlans, ...prev.workPlans.filter((p) => !ids.has(p.id))],
                };
              });
            },
            onMembers: (cloudMembers) => {
              setDataset((prev) => {
                const ids = new Set(cloudMembers.map((m) => m.id));
                return {
                  ...prev,
                  members: [...cloudMembers, ...prev.members.filter((m) => !ids.has(m.id))],
                };
              });
            },
          });
        } catch (err) {
          console.error('Firebase sync initialization failed:', err);
        }
      } else {
        setCloudEstateId(null);
      }
    });

    return () => {
      unsubAuth();
      if (unsubCloud) unsubCloud();
    };
  }, []);

  const handleSignIn = async () => {
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      console.error('Google Sign-In cancelled or failed:', err);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthLoading(true);
    try {
      await signOut(auth);
    } finally {
      setAuthLoading(false);
    }
  };

  const activeNavLabel =
    NAV_ITEMS.find((i) => i.id === activeModule)?.label ?? 'Dashboard';

  // Handlers mutating dataset (and persisting to Firestore when authenticated)
  const handleAddProduction = (entry: {
    year: number;
    month: number;
    afdeling: AfdelingCode;
    actualTon: number;
    bunches: number;
    hk: number;
  }) => {
    setDataset((prev) => ({
      ...prev,
      monthlyProduction: prev.monthlyProduction.map((p) => {
        if (p.year === entry.year && p.month === entry.month && p.afdeling === entry.afdeling) {
          const nextActual = Number(((p.actualTon ?? 0) + entry.actualTon).toFixed(1));
          const nextBunches = p.bunches + entry.bunches;
          const nextHk = p.hk + entry.hk;
          return {
            ...p,
            actualTon: nextActual,
            bunches: nextBunches,
            hk: nextHk,
            bjr: nextBunches > 0 ? Number(((nextActual * 1000) / nextBunches).toFixed(2)) : p.bjr,
          };
        }
        return p;
      }),
    }));
  };

  const handleAddFertilizer = (record: Omit<FertilizerRecord, 'id'>) => {
    const newRecord: FertilizerRecord = {
      ...record,
      id: `fert-${Date.now()}`,
    };
    setDataset((prev) => ({
      ...prev,
      fertilizerLogs: [newRecord, ...prev.fertilizerLogs],
    }));
    if (user && cloudEstateId) {
      saveFertilizerLogToFirestore(user, cloudEstateId, newRecord).catch(() => {});
    }
  };

  const handleAddWorkPlan = (plan: Omit<WorkPlanRecord, 'id'>) => {
    const newPlan: WorkPlanRecord = { ...plan, id: `wp-${Date.now()}` };
    setDataset((prev) => ({
      ...prev,
      workPlans: [newPlan, ...prev.workPlans],
    }));
    if (user && cloudEstateId) {
      saveWorkPlanToFirestore(user, cloudEstateId, newPlan).catch(() => {});
    }
  };

  const handleCompleteWorkPlan = (id: string) => {
    setDataset((prev) => ({
      ...prev,
      workPlans: prev.workPlans.map((w) =>
        w.id === id ? { ...w, status: 'Selesai', actualVolume: w.targetVolume } : w
      ),
    }));
  };

  const handleAddMaintenance = (entry: {
    workType: MaintenanceWorkType;
    afdeling: AfdelingCode;
    actualHa: number;
  }) => {
    setDataset((prev) => ({
      ...prev,
      maintenanceMonthly: prev.maintenanceMonthly.map((m) =>
        m.workType === entry.workType &&
        m.afdeling === entry.afdeling &&
        m.month === Math.min(filters.month, 10)
          ? { ...m, actualHa: Math.round(m.actualHa + entry.actualHa) }
          : m
      ),
    }));
  };

  const handleAddUnit = (unit: Omit<FleetUnitRecord, 'id'>) => {
    setDataset((prev) => ({
      ...prev,
      fleetUnits: [{ ...unit, id: `unit-${Date.now()}` }, ...prev.fleetUnits],
    }));
  };

  const handleAddCost = (entry: {
    afdeling: AfdelingCode;
    category: CostCategory;
    actualRpJuta: number;
    description: string;
  }) => {
    setDataset((prev) => ({
      ...prev,
      costRecords: [
        ...prev.costRecords,
        {
          id: `cost-${Date.now()}`,
          year: filters.year,
          month: filters.month,
          afdeling: entry.afdeling,
          category: entry.category,
          description: entry.description,
          budgetRpJuta: 0,
          actualRpJuta: entry.actualRpJuta,
        },
      ],
    }));
  };

  const handleAddAttendance = (record: Omit<WorkforceAttendanceRecord, 'id'>) => {
    setDataset((prev) => ({
      ...prev,
      attendanceRecords: [{ ...record, id: `tk-${Date.now()}` }, ...prev.attendanceRecords],
    }));
  };

  const handleAddReport = (report: Omit<DailyReportRecord, 'id'>) => {
    setDataset((prev) => ({
      ...prev,
      dailyReports: [{ ...report, id: `lap-${Date.now()}` }, ...prev.dailyReports],
    }));
  };

  const handleAddBlock = (block: Omit<MasterBlock, 'id'>) => {
    const newBlock: MasterBlock = { ...block, id: `blk-${Date.now()}` };
    setDataset((prev) => ({
      ...prev,
      blocks: [newBlock, ...prev.blocks],
      estate: {
        ...prev.estate,
        blockCount: prev.blocks.length + 1,
        totalHa: Number((prev.estate.totalHa + newBlock.areaHa).toFixed(1)),
      },
    }));
    if (user && cloudEstateId) {
      saveBlockToFirestore(user, cloudEstateId, newBlock).catch(() => {});
    }
  };

  const handleDeleteBlock = (id: string, code: string) => {
    setDataset((prev) => {
      const target = prev.blocks.find((b) => b.id === id);
      const nextBlocks = prev.blocks.filter((b) => b.id !== id);
      return {
        ...prev,
        blocks: nextBlocks,
        estate: {
          ...prev.estate,
          blockCount: nextBlocks.length,
          totalHa: Math.max(0, Number((prev.estate.totalHa - (target?.areaHa ?? 0)).toFixed(1))),
        },
      };
    });
    if (user && cloudEstateId) {
      deleteBlockFromFirestore(cloudEstateId, code).catch(() => {});
    }
  };

  const handleUpdateEstate = (nextEstate: EstateProfile) => {
    setDataset((prev) => ({ ...prev, estate: nextEstate }));
  };

  const handleAddMember = (member: Omit<EstateMemberRecord, 'id'>) => {
    const newMember: EstateMemberRecord = { ...member, id: `mem-${Date.now()}` };
    setDataset((prev) => ({
      ...prev,
      members: [newMember, ...prev.members],
    }));
    if (user && cloudEstateId) {
      saveMemberToFirestore(user, cloudEstateId, newMember).catch(() => {});
    }
  };

  // Presentation data memos
  const presentationProps = useMemo(() => {
    const kpis = computeDashboardKpis(dataset, filters);
    const afdBreakdown = computeAfdelingBreakdown(dataset, filters);
    const fertSummary = computeFertilizerSummary(dataset, filters.afdeling);
    const costByCategory = computeCostSummary(dataset, filters.afdeling);
    const belowBudget = computeBelowBudgetBlocks(dataset.blocks, filters.afdeling, 5).rows;
    const summary = computeManagementSummary(kpis, afdBreakdown, fertSummary, filters);
    return {
      kpis,
      afdBreakdown,
      fertilizerByType: fertSummary.byType,
      costByCategory,
      belowBudget,
      summary,
    };
  }, [dataset, filters]);

  const userInitials = user?.displayName
    ? user.displayName
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'EM';

  return (
    <div className="min-h-screen bg-[#F8F6F5] text-[#1F1518]">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        estate={dataset.estate}
        isCloudSynced={!!user}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Viewport Shell */}
      <div className="lg:pl-[252px] flex flex-col min-h-screen">
        {/* Top Bar (Compact 56px height to keep mobile sticky surface under 15%) */}
        <header className="sticky top-0 z-20 h-14 bg-white/95 backdrop-blur-md border-b border-[#EBE2DF] px-4 lg:px-7 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden min-w-[40px] min-h-[40px] -ml-1.5 rounded-xl flex items-center justify-center text-[#2A191D] hover:bg-[#FAF4F2] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0 truncate">
              <span className="text-[#7A686D] hidden sm:inline">Estate Administrasi</span>
              <span className="text-[#C4B5B9] hidden sm:inline" aria-hidden="true">/</span>
              <strong className="font-bold text-[#1F1518] truncate">{activeNavLabel}</strong>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton />
            {user ? (
              <button
                type="button"
                onClick={() => setActiveModule('user_role')}
                title={user.email || 'Akun Google'}
                className="w-9 h-9 rounded-xl bg-[#FDF2F4] border border-[#F0D5DB] text-[#9E1C35] text-xs font-extrabold flex items-center justify-center hover:bg-[#FCE6EA] cursor-pointer"
              >
                {userInitials}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={authLoading}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FAF4F2] border border-[#E7DCD9] hover:bg-[#F3E9E6] text-xs font-semibold text-[#3F2E33] cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5 text-[#9E1C35]" aria-hidden="true" />
                <span className="hidden sm:inline">Masuk Cloud</span>
              </button>
            )}
          </div>
        </header>

        {/* Active Module Content */}
        <main className="flex-1 px-4 lg:px-7 pt-5 pb-20 lg:pb-8 max-w-[1440px] w-full mx-auto">
          {activeModule === 'dashboard' && (
            <DashboardView
              dataset={dataset}
              filters={filters}
              onChangeFilters={setFilters}
              onNavigate={setActiveModule}
              onOpenPresentation={() => setPresentationOpen(true)}
              isCloudSynced={!!user}
            />
          )}
          {activeModule === 'produksi' && (
            <ProduksiView
              dataset={dataset}
              filters={filters}
              onChangeFilters={setFilters}
              onNavigate={setActiveModule}
              onAddProduction={handleAddProduction}
            />
          )}
          {activeModule === 'historis' && (
            <HistorisProduksiView
              dataset={dataset}
              filters={filters}
              onChangeFilters={setFilters}
            />
          )}
          {activeModule === 'rkt' && (
            <WorkPlanView
              planType="RKT"
              dataset={dataset}
              onNavigate={setActiveModule}
              onAddPlan={handleAddWorkPlan}
              onCompletePlan={handleCompleteWorkPlan}
            />
          )}
          {activeModule === 'rkb' && (
            <WorkPlanView
              planType="RKB"
              dataset={dataset}
              onNavigate={setActiveModule}
              onAddPlan={handleAddWorkPlan}
              onCompletePlan={handleCompleteWorkPlan}
            />
          )}
          {activeModule === 'rkh' && (
            <WorkPlanView
              planType="RKH"
              dataset={dataset}
              onNavigate={setActiveModule}
              onAddPlan={handleAddWorkPlan}
              onCompletePlan={handleCompleteWorkPlan}
            />
          )}
          {activeModule === 'monitoring_mingguan' && (
            <MonitoringMingguanView dataset={dataset} onNavigate={setActiveModule} />
          )}
          {activeModule === 'pemeliharaan' && (
            <PemeliharaanView
              dataset={dataset}
              filters={filters}
              onChangeFilters={setFilters}
              onAddMaintenance={handleAddMaintenance}
            />
          )}
          {activeModule === 'pemupukan' && (
            <PemupukanView
              dataset={dataset}
              filters={filters}
              onChangeFilters={setFilters}
              onAddFertilizer={handleAddFertilizer}
            />
          )}
          {activeModule === 'unit_kebun' && (
            <UnitKebunView dataset={dataset} onAddUnit={handleAddUnit} />
          )}
          {activeModule === 'biaya' && (
            <BiayaOperasionalView
              dataset={dataset}
              filters={filters}
              onChangeFilters={setFilters}
              onAddCost={handleAddCost}
            />
          )}
          {activeModule === 'tenaga_kerja' && (
            <TenagaKerjaView dataset={dataset} onAddAttendance={handleAddAttendance} />
          )}
          {activeModule === 'laporan_harian' && (
            <LaporanHarianView dataset={dataset} onAddReport={handleAddReport} />
          )}
          {activeModule === 'peta_gis' && <PetaGisView dataset={dataset} />}
          {activeModule === 'master_blok' && (
            <MasterBlokView
              dataset={dataset}
              onAddBlock={handleAddBlock}
              onDeleteBlock={handleDeleteBlock}
            />
          )}
          {activeModule === 'master_excel' && (
            <MasterExcelView
              dataset={dataset}
              onImportDataset={(partial) => setDataset((prev) => ({ ...prev, ...partial }))}
              onResetDemo={() => setDataset(createSeedEstateDataset())}
            />
          )}
          {activeModule === 'user_role' && (
            <UserRoleView
              dataset={dataset}
              user={user}
              authLoading={authLoading}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onUpdateEstate={handleUpdateEstate}
              onAddMember={handleAddMember}
            />
          )}
        </main>
      </div>

      {/* Compact Mobile Thumb Bottom Tab Bar (56px height; total header+footer = 112px <= 15% of 844px) */}
      <nav
        aria-label="Navigasi cepat mobile"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/95 backdrop-blur-md border-t border-[#EBE2DF] grid grid-cols-5 items-center no-print"
      >
        {[
          { id: 'dashboard' as NavModuleId, label: 'Dashboard', icon: LayoutGrid },
          { id: 'produksi' as NavModuleId, label: 'Produksi', icon: TrendingUp },
          { id: 'pemupukan' as NavModuleId, label: 'Pupuk', icon: FlaskConical },
          { id: 'rkh' as NavModuleId, label: 'RKH', icon: CalendarDays },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeModule === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveModule(tab.id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
                active ? 'text-[#9E1C35]' : 'text-[#6B5A5F]'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#6B5A5F] cursor-pointer"
        >
          <Menu className="w-[18px] h-[18px]" aria-hidden="true" />
          <span>Menu</span>
        </button>
      </nav>

      {presentationOpen && (
        <PresentationOverlay
          estate={dataset.estate}
          filters={filters}
          kpis={presentationProps.kpis}
          summary={presentationProps.summary}
          afdBreakdown={presentationProps.afdBreakdown}
          belowBudget={presentationProps.belowBudget}
          fertilizerByType={presentationProps.fertilizerByType}
          costByCategory={presentationProps.costByCategory}
          onClose={() => setPresentationOpen(false)}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
