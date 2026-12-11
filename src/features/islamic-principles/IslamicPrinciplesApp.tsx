import React, { useCallback, useMemo, useState } from "react";
import {
  ArrowLeft,
  Database,
  Download,
  Eye,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { useIslamicPrinciplesStore } from "./store";
import {
  EthicalAssessmentRecord,
  PrinciplesDataMode,
  PrinciplesTab,
  StudyNoteRecord,
} from "./types";
import {
  ISLAMIC_PRINCIPLES_CATALOG,
  MAQASID_PILLARS,
  createPrinciplesSimulationBundle,
} from "./principlesData";
import { PrinciplesLibraryPane } from "./components/PrinciplesLibraryPane";
import { MaqasidFrameworkPane } from "./components/MaqasidFrameworkPane";
import { EthicsGuidePane } from "./components/EthicsGuidePane";
import { EthicalAssessmentPane } from "./components/EthicalAssessmentPane";

interface IslamicPrinciplesAppProps {
  activeTab: PrinciplesTab;
  onChangeTab: (tab: PrinciplesTab) => void;
  onBackToHub: () => void;
}

const TAB_TITLES: Record<PrinciplesTab, { title: string; subtitle: string }> = {
  library: {
    title: "Islamic Principles Library",
    subtitle:
      "Referensi edukatif kaidah fikih muamalah dan prinsip dasar syariah beserta penerapan bisnis dan catatan studi lokal.",
  },
  maqasid: {
    title: "Maqasid al-Sharia Framework",
    subtitle:
      "Kerangka lima pilar penjagaan dan tiga tingkatan prioritas untuk menimbang manfaat serta risiko keputusan bisnis.",
  },
  "ethics-guide": {
    title: "Islamic Ethics Guide",
    subtitle:
      "Panduan etika bisnis Islami (shiddiq, amanah, 'adl, ihsan, pemasaran sehat, dan mas'uliyyah) disertai daftar periksa praktis.",
  },
  assessment: {
    title: "Ethical Decision Assessment",
    subtitle:
      "Formulir terstruktur dan pratinjau lembar refleksi keputusan etis (alat evaluasi edukatif, bukan penetapan fatwa otomatis).",
  },
};

export const IslamicPrinciplesApp: React.FC<IslamicPrinciplesAppProps> = ({
  activeTab,
  onChangeTab,
  onBackToHub,
}) => {
  const localAssessments = useIslamicPrinciplesStore((s) => s.assessments);
  const localNotes = useIslamicPrinciplesStore((s) => s.studyNotes);
  const upsertLocalAssessment = useIslamicPrinciplesStore(
    (s) => s.upsertAssessment
  );
  const deleteLocalAssessment = useIslamicPrinciplesStore(
    (s) => s.deleteAssessment
  );
  const upsertLocalNote = useIslamicPrinciplesStore((s) => s.upsertStudyNote);
  const deleteLocalNote = useIslamicPrinciplesStore((s) => s.deleteStudyNote);

  const [dataMode, setDataMode] = useState<PrinciplesDataMode>("local");
  const [simBundle, setSimBundle] = useState(() =>
    createPrinciplesSimulationBundle()
  );

  const assessments =
    dataMode === "local" ? localAssessments : simBundle.assessments;
  const studyNotes =
    dataMode === "local" ? localNotes : simBundle.studyNotes;

  const handleSaveAssessment = useCallback(
    (record: EthicalAssessmentRecord) => {
      if (dataMode === "local") {
        upsertLocalAssessment(record);
      } else {
        setSimBundle((prev) => {
          const exists = prev.assessments.some((a) => a.id === record.id);
          return {
            ...prev,
            assessments: exists
              ? prev.assessments.map((a) => (a.id === record.id ? record : a))
              : [record, ...prev.assessments],
          };
        });
      }
    },
    [dataMode, upsertLocalAssessment]
  );

  const handleDeleteAssessment = useCallback(
    (id: string) => {
      if (dataMode === "local") {
        deleteLocalAssessment(id);
      } else {
        setSimBundle((prev) => ({
          ...prev,
          assessments: prev.assessments.filter((a) => a.id !== id),
        }));
      }
    },
    [dataMode, deleteLocalAssessment]
  );

  const handleSaveNote = useCallback(
    (note: StudyNoteRecord) => {
      if (dataMode === "local") {
        upsertLocalNote(note);
      } else {
        setSimBundle((prev) => {
          const exists = prev.studyNotes.some((n) => n.id === note.id);
          return {
            ...prev,
            studyNotes: exists
              ? prev.studyNotes.map((n) => (n.id === note.id ? note : n))
              : [note, ...prev.studyNotes],
          };
        });
      }
    },
    [dataMode, upsertLocalNote]
  );

  const handleDeleteNote = useCallback(
    (id: string) => {
      if (dataMode === "local") {
        deleteLocalNote(id);
      } else {
        setSimBundle((prev) => ({
          ...prev,
          studyNotes: prev.studyNotes.filter((n) => n.id !== id),
        }));
      }
    },
    [dataMode, deleteLocalNote]
  );

  const handleResetSimulation = useCallback(() => {
    setSimBundle(createPrinciplesSimulationBundle());
  }, []);

  const handleExportJson = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      mode: dataMode,
      assessments,
      studyNotes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `islamic-principles-${dataMode}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [dataMode, assessments, studyNotes]);

  const shellSections = useMemo(
    () => [
      {
        id: "library",
        label: "Islamic Principles Library",
        active: activeTab === "library",
        onSelect: () => onChangeTab("library"),
      },
      {
        id: "maqasid",
        label: "Maqasid al-Sharia Framework",
        active: activeTab === "maqasid",
        onSelect: () => onChangeTab("maqasid"),
      },
      {
        id: "ethics-guide",
        label: "Islamic Ethics Guide",
        active: activeTab === "ethics-guide",
        onSelect: () => onChangeTab("ethics-guide"),
      },
      {
        id: "assessment",
        label: `Ethical Decision Assessment (${assessments.length})`,
        active: activeTab === "assessment",
        onSelect: () => onChangeTab("assessment"),
      },
    ],
    [activeTab, assessments.length, onChangeTab]
  );

  useShellSections(shellSections);

  const currentHeading = TAB_TITLES[activeTab];
  const hasExportableData = assessments.length > 0 || studyNotes.length > 0;

  return (
    <div className="w-full max-w-[1520px] mx-auto py-3 space-y-5">
      <ShellHeader>
        <HeaderNavPills
          items={[
            { id: "library" as PrinciplesTab, label: "Principles Library" },
            { id: "maqasid" as PrinciplesTab, label: "Maqasid" },
            { id: "ethics-guide" as PrinciplesTab, label: "Ethics Guide" },
            { id: "assessment" as PrinciplesTab, label: "Assessment", count: assessments.length },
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
              title="Kembali ke Semua Modul Syariah"
              aria-label="Kembali ke Semua Modul Syariah"
              className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer aspect-square shrink-0"
            >
              <ArrowLeft size={18} className="shrink-0" />
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              disabled={!hasExportableData}
              title="Ekspor JSON"
              aria-label="Ekspor JSON"
              className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer aspect-square shrink-0"
            >
              <Download size={18} className="shrink-0" />
            </button>
          </div>
        </div>
      </ShellHeader>

      {/* Header & Mode Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-medium text-neutral-900 dark:text-neutral-100">
              Islamic Principles & Business Ethics
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {dataMode === "local"
                ? "Catatan & asesmen tersimpan lokal di browser ini dan belum tersinkron ke server."
                : "Mode Pratinjau Simulasi sementara di memori; tidak disimpan ke penyimpanan lokal."}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            {currentHeading.title}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
            {currentHeading.subtitle}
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
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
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
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
              )}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Pratinjau Simulasi</span>
            </button>
          </div>
          {dataMode === "simulation" && (
            <button
              type="button"
              onClick={handleResetSimulation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Simulasi</span>
            </button>
          )}
        </div>
      </div>

      {/* Unboxed Real Counts */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
        <span>{ISLAMIC_PRINCIPLES_CATALOG.length} Kaidah</span>
        <span aria-hidden="true">·</span>
        <span>{MAQASID_PILLARS.length} Pilar Maqasid</span>
        <span aria-hidden="true">·</span>
        <span>{assessments.length} Asesmen</span>
        <span aria-hidden="true">·</span>
        <span>{studyNotes.length} Catatan Studi</span>
      </div>

      {/* Active Workspace Pane */}
      {activeTab === "library" && (
        <PrinciplesLibraryPane
          studyNotes={studyNotes}
          onSaveNote={handleSaveNote}
          onDeleteNote={handleDeleteNote}
        />
      )}
      {activeTab === "maqasid" && (
        <MaqasidFrameworkPane
          studyNotes={studyNotes}
          onSaveNote={handleSaveNote}
          onDeleteNote={handleDeleteNote}
          onStartAssessment={() => onChangeTab("assessment")}
        />
      )}
      {activeTab === "ethics-guide" && (
        <EthicsGuidePane
          studyNotes={studyNotes}
          onSaveNote={handleSaveNote}
          onDeleteNote={handleDeleteNote}
        />
      )}
      {activeTab === "assessment" && (
        <EthicalAssessmentPane
          assessments={assessments}
          dataMode={dataMode}
          onSaveAssessment={handleSaveAssessment}
          onDeleteAssessment={handleDeleteAssessment}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
    </div>
  );
};

export default IslamicPrinciplesApp;
