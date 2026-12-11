import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Database,
  Download,
  Eye,
  FilePlus2,
  FolderArchive,
  LayoutTemplate,
  RotateCcw,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { useCreativeIdeasStore } from "./store";
import {
  CreativeIdeaDataMode,
  CreativeIdeaDraft,
  CreativeIdeaRecord,
  IdeaBriefTemplate,
} from "./types";
import {
  buildRecordFromDraft,
  calculateIdeaMetrics,
  createBlankDraft,
  createCreativeIdeasSimulationBundle,
  createId,
  formatIdeaPlainTextSummary,
  hasValidationErrors,
  recordToDraft,
  validateIdeaDraft,
} from "./creativeIdeasUtils";
import { IdeaStructuredForm } from "./components/IdeaStructuredForm";
import { IdeaLivePreviewPane } from "./components/IdeaLivePreviewPane";
import { SavedIdeasPanel } from "./components/SavedIdeasPanel";
import { IdeaTemplatesDrawer } from "./components/IdeaTemplatesDrawer";

type RightPanelTab = "preview" | "saved";
type MobilePane = "form" | "preview" | "saved";

export function CreativeIdeasApp() {
  const store = useCreativeIdeasStore();

  // Dual Data Mode: "local" (empty persisted store + blank draft) vs "simulation" (ephemeral in-memory)
  const [dataMode, setDataMode] = useState<CreativeIdeaDataMode>("local");
  const [simBundle, setSimBundle] = useState(() =>
    createCreativeIdeasSimulationBundle()
  );

  // Separate preserved drafts per mode so switching back never discards user input
  const [localDraft, setLocalDraft] = useState<CreativeIdeaDraft>(() =>
    createBlankDraft()
  );

  const [rightTab, setRightTab] = useState<RightPanelTab>("preview");
  const [mobilePane, setMobilePane] = useState<MobilePane>("form");
  const [showValidation, setShowValidation] = useState(false);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const isSimulation = dataMode === "simulation";
  const activeIdeas = isSimulation ? simBundle.ideas : store.ideas;
  const activeDraft = isSimulation ? simBundle.activeDraft : localDraft;

  const setActiveDraft = useCallback(
    (updater: (prev: CreativeIdeaDraft) => CreativeIdeaDraft) => {
      if (isSimulation) {
        setSimBundle((prev) => ({
          ...prev,
          activeDraft: updater(prev.activeDraft),
        }));
      } else {
        setLocalDraft(updater);
      }
    },
    [isSimulation]
  );

  const flashNotice = useCallback((message: string) => {
    setStatusNotice(message);
  }, []);

  useEffect(() => {
    if (!statusNotice) return;
    const t = window.setTimeout(() => setStatusNotice(null), 3600);
    return () => window.clearTimeout(t);
  }, [statusNotice]);

  useEffect(() => {
    if (!copiedSummary) return;
    const t = window.setTimeout(() => setCopiedSummary(false), 2000);
    return () => window.clearTimeout(t);
  }, [copiedSummary]);

  const validationErrors = useMemo(
    () => validateIdeaDraft(activeDraft),
    [activeDraft]
  );
  const calc = useMemo(
    () => calculateIdeaMetrics(activeDraft),
    [activeDraft]
  );

  const editingRecord = useMemo(
    () =>
      activeDraft.id
        ? activeIdeas.find((i) => i.id === activeDraft.id) ?? null
        : null,
    [activeDraft.id, activeIdeas]
  );

  const handleCreateNewDraft = useCallback(() => {
    setActiveDraft(() => createBlankDraft());
    setShowValidation(false);
    setMobilePane("form");
    window.setTimeout(() => titleInputRef.current?.focus(), 60);
  }, [setActiveDraft]);

  const handleResetDraft = useCallback(() => {
    if (editingRecord) {
      setActiveDraft(() => recordToDraft(editingRecord));
      flashNotice("Draft dikembalikan ke versi terakhir yang tersimpan.");
    } else {
      setActiveDraft(() => createBlankDraft());
      flashNotice("Draft formulir dikosongkan.");
    }
    setShowValidation(false);
  }, [editingRecord, setActiveDraft, flashNotice]);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setShowValidation(true);
      const currentErrors = validateIdeaDraft(activeDraft);
      if (hasValidationErrors(currentErrors)) {
        flashNotice("Periksa kembali kolom yang ditandai sebelum menyimpan.");
        return;
      }

      const savedRecord = buildRecordFromDraft(
        activeDraft,
        editingRecord ?? undefined
      );

      if (isSimulation) {
        setSimBundle((prev) => {
          const exists = prev.ideas.some((i) => i.id === savedRecord.id);
          return {
            ideas: exists
              ? prev.ideas.map((i) =>
                  i.id === savedRecord.id ? savedRecord : i
                )
              : [savedRecord, ...prev.ideas],
            activeDraft: recordToDraft(savedRecord),
          };
        });
        flashNotice(
          editingRecord
            ? "Perubahan disimpan ke memori simulasi."
            : "Ide baru ditambahkan ke memori simulasi."
        );
      } else {
        store.saveIdea(savedRecord);
        setLocalDraft(recordToDraft(savedRecord));
        flashNotice(
          editingRecord
            ? "Perubahan ide tersimpan di penyimpanan lokal browser."
            : "Ide baru tersimpan di penyimpanan lokal browser."
        );
      }

      setShowValidation(false);
    },
    [activeDraft, editingRecord, isSimulation, store, flashNotice]
  );

  const handleSelectSavedIdea = useCallback(
    (record: CreativeIdeaRecord) => {
      setActiveDraft(() => recordToDraft(record));
      setShowValidation(false);
      setRightTab("preview");
      setMobilePane("form");
      flashNotice(`Membuka "${record.title}" ke formulir dan pratinjau.`);
    },
    [setActiveDraft, flashNotice]
  );

  const handleDuplicateIdea = useCallback(
    (record: CreativeIdeaRecord) => {
      const cloned = recordToDraft(record);
      setActiveDraft(() => ({
        ...cloned,
        id: null,
        title: `${record.title} (Salinan)`,
        experiments: cloned.experiments.map((row) => ({
          ...row,
          id: createId("exp"),
        })),
      }));
      setShowValidation(false);
      setRightTab("preview");
      setMobilePane("form");
      flashNotice("Salinan dimuat sebagai draft baru. Klik Simpan Ide untuk menyimpan.");
    },
    [setActiveDraft, flashNotice]
  );

  const handleDeleteIdea = useCallback(
    (id: string) => {
      if (isSimulation) {
        setSimBundle((prev) => ({
          ideas: prev.ideas.filter((i) => i.id !== id),
          activeDraft:
            prev.activeDraft.id === id ? createBlankDraft() : prev.activeDraft,
        }));
      } else {
        store.deleteIdea(id);
        if (localDraft.id === id) {
          setLocalDraft(createBlankDraft());
        }
      }
      flashNotice("Ide dihapus dari daftar.");
    },
    [isSimulation, store, localDraft.id, flashNotice]
  );

  const handleToggleStar = useCallback(
    (id: string) => {
      if (isSimulation) {
        setSimBundle((prev) => ({
          ...prev,
          ideas: prev.ideas.map((i) =>
            i.id === id ? { ...i, isStarred: !i.isStarred } : i
          ),
        }));
      } else {
        store.toggleStar(id);
      }
    },
    [isSimulation, store]
  );

  const handleUpvote = useCallback(
    (id: string) => {
      if (isSimulation) {
        setSimBundle((prev) => ({
          ...prev,
          ideas: prev.ideas.map((i) =>
            i.id === id ? { ...i, votes: i.votes + 1 } : i
          ),
        }));
      } else {
        store.upvoteIdea(id);
      }
    },
    [isSimulation, store]
  );

  const handleApplyTemplate = useCallback(
    (template: IdeaBriefTemplate) => {
      setActiveDraft(() => ({
        ...template.draft,
        id: null,
        experiments: template.draft.experiments.map((row) => ({
          ...row,
          id: createId("exp"),
        })),
      }));
      setShowValidation(false);
      setRightTab("preview");
      setMobilePane("form");
      flashNotice(
        `Template "${template.name}" diterapkan ke draft. Isi judul & ringkasan lalu simpan.`
      );
      window.setTimeout(() => titleInputRef.current?.focus(), 80);
    },
    [setActiveDraft, flashNotice]
  );

  const handleResetSimulation = useCallback(() => {
    setSimBundle(createCreativeIdeasSimulationBundle());
    setShowValidation(false);
    flashNotice("Data pratinjau simulasi dikembalikan ke kondisi awal.");
  }, [flashNotice]);

  const handleCopySummary = useCallback(() => {
    const text = formatIdeaPlainTextSummary(activeDraft, calc);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setCopiedSummary(true);
          flashNotice("Ringkasan brief disalin ke clipboard.");
        })
        .catch(() => {
          flashNotice("Tidak dapat mengakses clipboard browser.");
        });
    }
  }, [activeDraft, calc, flashNotice]);

  const handleDownloadTextBrief = useCallback(() => {
    const text = formatIdeaPlainTextSummary(activeDraft, calc);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = (activeDraft.title.trim() || "draft-ide")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    a.href = url;
    a.download = `brief-ide-${slug || "kreatif"}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    flashNotice("Ringkasan brief (.txt) diunduh.");
  }, [activeDraft, calc, flashNotice]);

  const handleExportJSON = useCallback(() => {
    const blob = new Blob([JSON.stringify(activeIdeas, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `creative-ideas-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashNotice(`Mengekspor ${activeIdeas.length} ide ke file JSON.`);
  }, [activeIdeas, flashNotice]);

  const handleImportJSON = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(String(ev.target?.result ?? "[]"));
          if (!Array.isArray(parsed)) {
            flashNotice("Format JSON harus berupa daftar array ide.");
            return;
          }
          const validRecords: CreativeIdeaRecord[] = parsed
            .filter(
              (item): item is Record<string, unknown> =>
                Boolean(item) &&
                typeof item === "object" &&
                typeof (item as Record<string, unknown>).title === "string" &&
                String((item as Record<string, unknown>).title).trim().length > 0
            )
            .map((item) => {
              const now = new Date().toISOString();
              return {
                id:
                  typeof item.id === "string" && item.id
                    ? item.id
                    : createId("idea"),
                title: String(item.title).trim(),
                category:
                  (item.category as CreativeIdeaRecord["category"]) ||
                  "Desain & Brand",
                stage:
                  (item.stage as CreativeIdeaRecord["stage"]) ||
                  "Brainstorming",
                targetAudience:
                  typeof item.targetAudience === "string"
                    ? item.targetAudience
                    : "",
                summary:
                  typeof item.summary === "string"
                    ? item.summary
                    : typeof item.description === "string"
                      ? item.description
                      : "",
                tags: Array.isArray(item.tags)
                  ? item.tags.map(String).filter(Boolean)
                  : [],
                impactScore: Number(item.impactScore) || 7,
                noveltyScore: Number(item.noveltyScore) || 7,
                feasibilityScore: Number(item.feasibilityScore) || 7,
                baseHours: Number(item.baseHours) || 0,
                baseBudget: Number(item.baseBudget) || 0,
                validationDays: Number(item.validationDays) || 14,
                notes: typeof item.notes === "string" ? item.notes : "",
                experiments: Array.isArray(item.experiments)
                  ? item.experiments.map((exp: Record<string, unknown>) => ({
                      id:
                        typeof exp.id === "string" ? exp.id : createId("exp"),
                      activity: String(exp.activity ?? ""),
                      hours: Number(exp.hours) || 0,
                      cost: Number(exp.cost) || 0,
                      done: Boolean(exp.done),
                    }))
                  : [],
                votes: Number(item.votes) || 0,
                isStarred: Boolean(item.isStarred),
                createdAt:
                  typeof item.createdAt === "string" ? item.createdAt : now,
                updatedAt:
                  typeof item.updatedAt === "string" ? item.updatedAt : now,
              };
            });

          if (validRecords.length === 0) {
            flashNotice("Tidak ada entri ide yang valid di dalam file JSON.");
            return;
          }

          if (isSimulation) {
            setSimBundle((prev) => ({
              ...prev,
              ideas: validRecords,
            }));
          } else {
            store.replaceIdeas(validRecords);
          }
          setRightTab("saved");
          flashNotice(`Berhasil mengimpor ${validRecords.length} ide.`);
        } catch {
          flashNotice("Gagal membaca file JSON. Pastikan format file valid.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    },
    [isSimulation, store, flashNotice]
  );

  // Register section switcher in AppShell
  useShellSections([
    {
      id: "form-preview",
      label: "Formulir & Pratinjau",
      active: rightTab === "preview" && mobilePane !== "saved",
      onSelect: () => {
        setRightTab("preview");
        setMobilePane("form");
      },
    },
    {
      id: "saved-ideas",
      label: `Ide Tersimpan (${activeIdeas.length})`,
      active: rightTab === "saved" || mobilePane === "saved",
      onSelect: () => {
        setRightTab("saved");
        setMobilePane("saved");
      },
    },
    {
      id: "templates",
      label: "Katalog Template",
      active: isTemplatesOpen,
      onSelect: () => setIsTemplatesOpen(true),
    },
  ]);

  return (
    <div className="h-[calc(100vh-88px)] min-h-[620px] flex flex-col bg-background border border-border rounded-xl overflow-hidden">
      {/* Hidden JSON import input */}
      <input
        ref={importInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={handleImportJSON}
      />

      {/* Floating ShellHeader Icon Pill */}
      <ShellHeader>
        <div
          data-floating-icon-bar="true"
          className="inline-flex items-center gap-1 h-[46px] p-1 rounded-full liquid-glass-header-pill"
        >
          <button
            type="button"
            onClick={handleCreateNewDraft}
            title="Buat draft ide baru"
            aria-label="Buat draft ide baru"
            className="h-9 w-9 inline-flex items-center justify-center rounded-full text-foreground hover:bg-muted/80 transition-colors"
          >
            <FilePlus2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsTemplatesOpen(true)}
            title="Katalog template brief"
            aria-label="Katalog template brief"
            className="h-9 w-9 inline-flex items-center justify-center rounded-full text-foreground hover:bg-muted/80 transition-colors"
          >
            <LayoutTemplate className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            title="Impor JSON ide"
            aria-label="Impor JSON ide"
            className="h-9 w-9 inline-flex items-center justify-center rounded-full text-foreground hover:bg-muted/80 transition-colors"
          >
            <Upload className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleExportJSON}
            title="Ekspor daftar ide (JSON)"
            aria-label="Ekspor daftar ide (JSON)"
            className="h-9 w-9 inline-flex items-center justify-center rounded-full text-foreground hover:bg-muted/80 transition-colors"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </ShellHeader>

      {/* Top Workspace Control Bar */}
      <header className="shrink-0 border-b border-border bg-card px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h1 className="text-base font-semibold tracking-tight text-foreground whitespace-nowrap">
              Creative Ideas
            </h1>
            <span aria-hidden="true" className="text-border">
              /
            </span>
            <span className="text-xs text-muted-foreground truncate">
              {isSimulation
                ? "Pratinjau Simulasi di memori · tidak menulis ke penyimpanan lokal"
                : "Tersimpan secara lokal di browser ini · belum tersinkron ke server"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Dual Data Mode Segmented Toggle */}
          <div
            role="group"
            aria-label="Mode sumber data"
            className="inline-flex items-center p-0.5 rounded-lg border border-border bg-muted/50"
          >
            <button
              type="button"
              onClick={() => {
                setDataMode("local");
                setShowValidation(false);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0",
                !isSimulation
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Database className="w-3.5 h-3.5" />
              Data Lokal
            </button>
            <button
              type="button"
              onClick={() => {
                setDataMode("simulation");
                setShowValidation(false);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0",
                isSimulation
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Eye className="w-3.5 h-3.5" />
              Pratinjau Simulasi
            </button>
          </div>

          {isSimulation && (
            <button
              type="button"
              onClick={handleResetSimulation}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-border bg-background text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Simulasi
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsTemplatesOpen(true)}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-border bg-background text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            Template Brief
          </button>

          <button
            type="button"
            onClick={handleCreateNewDraft}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Ide Baru
          </button>
        </div>
      </header>

      {/* Inline Status Notice (replaces window.alert) */}
      {statusNotice && (
        <div
          role="status"
          aria-live="polite"
          className="shrink-0 px-5 py-2 border-b border-border bg-muted/40 text-xs text-foreground flex items-center justify-between gap-2"
        >
          <span>{statusNotice}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="text-muted-foreground hover:text-foreground font-medium whitespace-nowrap"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Mobile / Tablet Pane Switcher (keeps draft intact when switching) */}
      <div className="lg:hidden shrink-0 border-b border-border bg-card px-4 py-2">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-muted/60">
          <button
            type="button"
            onClick={() => setMobilePane("form")}
            className={cn(
              "h-8 rounded-md text-xs font-medium transition-colors whitespace-nowrap",
              mobilePane === "form"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Formulir
          </button>
          <button
            type="button"
            onClick={() => {
              setMobilePane("preview");
              setRightTab("preview");
            }}
            className={cn(
              "h-8 rounded-md text-xs font-medium transition-colors whitespace-nowrap",
              mobilePane === "preview"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Pratinjau
          </button>
          <button
            type="button"
            onClick={() => {
              setMobilePane("saved");
              setRightTab("saved");
            }}
            className={cn(
              "h-8 rounded-md text-xs font-medium transition-colors whitespace-nowrap tabular-nums",
              mobilePane === "saved"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Tersimpan ({activeIdeas.length})
          </button>
        </div>
      </div>

      {/* Main T07 2-Column Split: Left Structured Form (~58%) + Right Live Preview / Saved Ideas (~42%) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(360px,1fr)] divide-y lg:divide-y-0 lg:divide-x divide-border">
        {/* Left Pane: Structured Form */}
        <div
          className={cn(
            "min-h-0 flex-col",
            mobilePane === "form" ? "flex" : "hidden lg:flex"
          )}
        >
          <IdeaStructuredForm
            draft={activeDraft}
            errors={validationErrors}
            showValidation={showValidation}
            calc={calc}
            isEditing={Boolean(editingRecord)}
            onChangeDraft={setActiveDraft}
            onSubmit={handleSubmit}
            onResetDraft={handleResetDraft}
            onOpenPreviewMobile={() => {
              setMobilePane("preview");
              setRightTab("preview");
            }}
            titleInputRef={titleInputRef}
          />
        </div>

        {/* Right Pane: Live Preview & Calculation OR Saved Ideas Archive */}
        <div
          className={cn(
            "min-h-0 flex-col",
            mobilePane !== "form" ? "flex" : "hidden lg:flex"
          )}
        >
          {/* Desktop Right Pane Sub-Tabs */}
          <div className="hidden lg:flex shrink-0 items-center justify-between gap-2 px-4 py-2 border-b border-border bg-card">
            <div
              role="tablist"
              aria-label="Panel kanan Creative Ideas"
              className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-muted/60"
            >
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === "preview"}
                onClick={() => {
                  setRightTab("preview");
                  if (mobilePane === "saved") setMobilePane("form");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 h-7 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap",
                  rightTab === "preview"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Eye className="w-3.5 h-3.5" />
                Pratinjau & Kalkulasi
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === "saved"}
                onClick={() => {
                  setRightTab("saved");
                  setMobilePane("saved");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 h-7 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap tabular-nums",
                  rightTab === "saved"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <FolderArchive className="w-3.5 h-3.5" />
                Ide Tersimpan ({activeIdeas.length})
              </button>
            </div>

            <span className="text-[11px] text-muted-foreground tabular-nums whitespace-nowrap">
              {calc.priorityIndex !== null
                ? `Skor ${calc.priorityIndex.toFixed(1)}`
                : "Draft aktif"}
            </span>
          </div>

          <div className="flex-1 min-h-0">
            {rightTab === "saved" ? (
              <SavedIdeasPanel
                ideas={activeIdeas}
                activeIdeaId={activeDraft.id}
                isSimulation={isSimulation}
                onSelectIdea={handleSelectSavedIdea}
                onDuplicateIdea={handleDuplicateIdea}
                onDeleteIdea={handleDeleteIdea}
                onToggleStar={handleToggleStar}
                onUpvote={handleUpvote}
                onCreateNew={handleCreateNewDraft}
                onOpenTemplates={() => setIsTemplatesOpen(true)}
                onSwitchToSimulation={() => {
                  setDataMode("simulation");
                  setRightTab("preview");
                  setMobilePane("form");
                }}
              />
            ) : (
              <IdeaLivePreviewPane
                draft={activeDraft}
                calc={calc}
                isEditing={Boolean(editingRecord)}
                copiedSummary={copiedSummary}
                onCopySummary={handleCopySummary}
                onDownloadTextBrief={handleDownloadTextBrief}
                onBackToFormMobile={() => setMobilePane("form")}
                onOpenTemplates={() => setIsTemplatesOpen(true)}
              />
            )}
          </div>
        </div>
      </div>

      {/* Public Templates Modal */}
      <IdeaTemplatesDrawer
        open={isTemplatesOpen}
        onClose={() => setIsTemplatesOpen(false)}
        onApplyTemplate={handleApplyTemplate}
      />
    </div>
  );
}
