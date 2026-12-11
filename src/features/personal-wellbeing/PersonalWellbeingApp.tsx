import React, { useCallback, useMemo, useState } from "react";
import { ArrowLeft, Database, Download, Eye, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { usePersonalWellbeingStore } from "./store";
import type {
  MindfulnessSessionEntry,
  NutritionLogEntry,
  StressCheckInEntry,
  WellbeingDataMode,
  WellbeingTab,
} from "./types";
import { createWellbeingSimulationBundle } from "./wellbeingData";
import {
  MindfulnessPane,
  StressCheckInPane,
  WellbeingTrendsPane,
} from "./components/MentalWellbeingPanes";
import {
  NutritionLogPane,
  SelfCareGuidePane,
} from "./components/NutritionSelfCarePanes";

interface PersonalWellbeingAppProps {
  activeTab: WellbeingTab;
  onChangeTab: (tab: WellbeingTab) => void;
  onBackToHub: () => void;
}

const TAB_HEADINGS: Record<WellbeingTab, { title: string; subtitle: string }> = {
  "stress-checkin": {
    title: "Stress Check-In",
    subtitle:
      "Pemantauan tingkat stres harian, level energi, pemicu utama, dan langkah pemulihan pribadi.",
  },
  mindfulness: {
    title: "Mindfulness Routine",
    subtitle:
      "Timer latihan pernapasan terpandu (Box Breathing, 4-7-8, Coherent) beserta riwayat sesi selesai.",
  },
  "wellbeing-trends": {
    title: "Emotional Wellbeing Trends",
    subtitle:
      "Ringkasan tren stres, energi, dan akumulasi durasi latihan mindfulness yang dihitung dari catatan Anda.",
  },
  "nutrition-log": {
    title: "Personal Nutrition Log",
    subtitle:
      "Pencatatan asupan makanan harian, keseimbangan gizi porsi, dan hidrasi air putih.",
  },
  "self-care-guide": {
    title: "Self-Care Routine Guide",
    subtitle:
      "Panduan kebiasaan merawat diri pagi, siang, malam, hingga mingguan yang dapat diceklis setiap hari.",
  },
};

export const PersonalWellbeingApp: React.FC<PersonalWellbeingAppProps> = ({
  activeTab,
  onChangeTab,
  onBackToHub,
}) => {
  const local = usePersonalWellbeingStore();
  const [dataMode, setDataMode] = useState<WellbeingDataMode>("local");
  const [sim, setSim] = useState(() => createWellbeingSimulationBundle());

  const stressCheckIns =
    dataMode === "local" ? local.stressCheckIns : sim.stressCheckIns;
  const mindfulnessSessions =
    dataMode === "local" ? local.mindfulnessSessions : sim.mindfulnessSessions;
  const nutritionLogs =
    dataMode === "local" ? local.nutritionLogs : sim.nutritionLogs;
  const completedSelfCareIds =
    dataMode === "local" ? local.completedSelfCareIds : sim.completedSelfCareIds;

  const upsertStress = useCallback(
    (item: StressCheckInEntry) => {
      if (dataMode === "local") local.upsertStressCheckIn(item);
      else
        setSim((p) => ({
          ...p,
          stressCheckIns: [item, ...p.stressCheckIns.filter((x) => x.id !== item.id)],
        }));
    },
    [dataMode, local]
  );
  const deleteStress = useCallback(
    (id: string) => {
      if (dataMode === "local") local.deleteStressCheckIn(id);
      else
        setSim((p) => ({
          ...p,
          stressCheckIns: p.stressCheckIns.filter((x) => x.id !== id),
        }));
    },
    [dataMode, local]
  );

  const addMindfulness = useCallback(
    (item: MindfulnessSessionEntry) => {
      if (dataMode === "local") local.addMindfulnessSession(item);
      else
        setSim((p) => ({
          ...p,
          mindfulnessSessions: [item, ...p.mindfulnessSessions],
        }));
    },
    [dataMode, local]
  );
  const deleteMindfulness = useCallback(
    (id: string) => {
      if (dataMode === "local") local.deleteMindfulnessSession(id);
      else
        setSim((p) => ({
          ...p,
          mindfulnessSessions: p.mindfulnessSessions.filter((x) => x.id !== id),
        }));
    },
    [dataMode, local]
  );

  const upsertNutrition = useCallback(
    (item: NutritionLogEntry) => {
      if (dataMode === "local") local.upsertNutritionLog(item);
      else
        setSim((p) => ({
          ...p,
          nutritionLogs: [item, ...p.nutritionLogs.filter((x) => x.id !== item.id)],
        }));
    },
    [dataMode, local]
  );
  const deleteNutrition = useCallback(
    (id: string) => {
      if (dataMode === "local") local.deleteNutritionLog(id);
      else
        setSim((p) => ({
          ...p,
          nutritionLogs: p.nutritionLogs.filter((x) => x.id !== id),
        }));
    },
    [dataMode, local]
  );

  const toggleSelfCare = useCallback(
    (id: string) => {
      if (dataMode === "local") local.toggleSelfCareGuideId(id);
      else
        setSim((p) => ({
          ...p,
          completedSelfCareIds: p.completedSelfCareIds.includes(id)
            ? p.completedSelfCareIds.filter((x) => x !== id)
            : [...p.completedSelfCareIds, id],
        }));
    },
    [dataMode, local]
  );
  const resetSelfCare = useCallback(() => {
    if (dataMode === "local") local.resetSelfCareChecklist();
    else setSim((p) => ({ ...p, completedSelfCareIds: [] }));
  }, [dataMode, local]);

  const hasExportable =
    stressCheckIns.length > 0 ||
    mindfulnessSessions.length > 0 ||
    nutritionLogs.length > 0;

  const handleExportJson = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      mode: dataMode,
      stressCheckIns,
      mindfulnessSessions,
      nutritionLogs,
      completedSelfCareIds,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `personal-wellbeing-${dataMode}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [
    dataMode,
    stressCheckIns,
    mindfulnessSessions,
    nutritionLogs,
    completedSelfCareIds,
  ]);

  const shellSections = useMemo(
    () => [
      {
        id: "stress-checkin",
        label: `Stress Check-In (${stressCheckIns.length})`,
        active: activeTab === "stress-checkin",
        onSelect: () => onChangeTab("stress-checkin"),
      },
      {
        id: "mindfulness",
        label: `Mindfulness (${mindfulnessSessions.length})`,
        active: activeTab === "mindfulness",
        onSelect: () => onChangeTab("mindfulness"),
      },
      {
        id: "wellbeing-trends",
        label: "Emotional Trends",
        active: activeTab === "wellbeing-trends",
        onSelect: () => onChangeTab("wellbeing-trends"),
      },
      {
        id: "nutrition-log",
        label: `Nutrition Log (${nutritionLogs.length})`,
        active: activeTab === "nutrition-log",
        onSelect: () => onChangeTab("nutrition-log"),
      },
      {
        id: "self-care-guide",
        label: "Self-Care Guide",
        active: activeTab === "self-care-guide",
        onSelect: () => onChangeTab("self-care-guide"),
      },
    ],
    [
      activeTab,
      stressCheckIns.length,
      mindfulnessSessions.length,
      nutritionLogs.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);
  const heading = TAB_HEADINGS[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto py-3 space-y-5">
      <ShellHeader>
        <HeaderNavPills
          items={[
            { id: "stress-checkin" as WellbeingTab, label: "Stress Check-In", count: stressCheckIns.length },
            { id: "mindfulness" as WellbeingTab, label: "Mindfulness", count: mindfulnessSessions.length },
            { id: "wellbeing-trends" as WellbeingTab, label: "Trends" },
            { id: "nutrition-log" as WellbeingTab, label: "Nutrition", count: nutritionLogs.length },
            { id: "self-care-guide" as WellbeingTab, label: "Self-Care" },
          ]}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0"
        >
          <div className="relative z-10 flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={onBackToHub}
              title="Kembali ke Personal Life Hub"
              aria-label="Kembali ke Personal Life Hub"
              className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer aspect-square shrink-0"
            >
              <ArrowLeft size={18} className="shrink-0" />
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              disabled={!hasExportable}
              title="Ekspor JSON"
              aria-label="Ekspor JSON"
              className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer aspect-square shrink-0"
            >
              <Download size={18} className="shrink-0" />
            </button>
          </div>
        </div>
      </ShellHeader>

      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-medium text-neutral-900 dark:text-neutral-100">
              Mental Wellbeing &amp; Self-Care
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {dataMode === "local"
                ? "Data tersimpan lokal di browser ini dan belum tersinkron ke server."
                : "Mode Pratinjau Simulasi sementara di memori; tidak disimpan ke penyimpanan lokal."}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            {heading.title}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
            {heading.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900">
            <button
              type="button"
              onClick={() => setDataMode("local")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                dataMode === "local"
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400"
              )}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Data Lokal</span>
            </button>
            <button
              type="button"
              onClick={() => setDataMode("simulation")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                dataMode === "simulation"
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400"
              )}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Pratinjau Simulasi</span>
            </button>
          </div>
          {dataMode === "simulation" && (
            <button
              type="button"
              onClick={() => setSim(createWellbeingSimulationBundle())}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Simulasi</span>
            </button>
          )}
        </div>
      </div>

      {activeTab === "stress-checkin" && (
        <StressCheckInPane
          entries={stressCheckIns}
          dataMode={dataMode}
          onUpsert={upsertStress}
          onDelete={deleteStress}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
      {activeTab === "mindfulness" && (
        <MindfulnessPane
          sessions={mindfulnessSessions}
          onAddSession={addMindfulness}
          onDeleteSession={deleteMindfulness}
        />
      )}
      {activeTab === "wellbeing-trends" && (
        <WellbeingTrendsPane
          entries={stressCheckIns}
          sessions={mindfulnessSessions}
          dataMode={dataMode}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
      {activeTab === "nutrition-log" && (
        <NutritionLogPane
          logs={nutritionLogs}
          dataMode={dataMode}
          onUpsert={upsertNutrition}
          onDelete={deleteNutrition}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
      {activeTab === "self-care-guide" && (
        <SelfCareGuidePane
          completedIds={completedSelfCareIds}
          onToggleId={toggleSelfCare}
          onResetChecklist={resetSelfCare}
        />
      )}
    </div>
  );
};

export default PersonalWellbeingApp;
