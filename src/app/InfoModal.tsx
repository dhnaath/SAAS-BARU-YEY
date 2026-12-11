import { Fragment, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Component,
  Database,
  Layers,
  LayoutTemplate,
  Monitor,
  NotebookPen,
  Route as RouteIcon,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { ActivePageTemplateInfo, HeaderNavPillItem } from "./shell-header";
import {
  WEALTH_STAGE_MAIN_BOXES,
  WEALTH_STAGE_PRINCIPLES_I18N,
} from "@/features/launcher/FinancialWealthSection";
import { useLanguage } from "@/features/finance/hooks/useLanguage";
import {
  GLOBAL_TEMPLATE_RULES,
  ORDERED_TEMPLATE_CODES,
  TEMPLATE_SPECS,
  extractTemplateCodes,
  resolveRouteTemplateFallback,
  type TemplateSpec,
} from "@/core/templateRegistry";
import { getRaw, setRaw, removeRaw } from "@/core/rawStorage";

interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories?: readonly HeaderNavPillItem<any>[];
  activeCategory?: string;
  mode?: "categories" | "finplan-definitions" | "template-spec";
  pageTemplateInfo?: ActivePageTemplateInfo | null;
  pathname?: string;
  search?: string;
  currentMode?: string;
  pageTitle?: string;
}

type InfoTab = "current" | "catalog" | "global";

const DEV_NOTE_STORAGE_PREFIX = "aio_dev_template_note:";

function TemplateSpecDetailCard({
  spec,
  compact = false,
}: {
  spec: TemplateSpec;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "space-y-2.5 pt-2" : "space-y-2.5"}>
      {!compact && (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded-lg bg-primary/10 border border-primary/20 text-primary text-[11px] font-bold font-mono shrink-0">
              {spec.code}
            </span>
            <div className="min-w-0">
              <div className="text-[12.5px] font-bold text-neutral-900 dark:text-neutral-100 leading-tight truncate">
                {spec.name}
              </div>
              <div className="text-[10.5px] text-neutral-500 dark:text-neutral-400 leading-tight truncate">
                {spec.family} · {spec.category}
              </div>
            </div>
          </div>
        </div>
      )}

      <p className="text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-300">
        {spec.summary}
      </p>

      {/* Cocok Untuk */}
      {spec.idealUseCases.length > 0 && (
        <div className="space-y-1">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Cocok Untuk Modul / Fitur
          </div>
          <div className="flex flex-wrap gap-1">
            {spec.idealUseCases.map((useCase) => (
              <span
                key={useCase}
                className="px-2 py-0.5 rounded-lg text-[10px] font-medium bg-primary/5 dark:bg-primary/10 border border-primary/15 text-neutral-700 dark:text-neutral-200"
              >
                {useCase}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Anatomi Layout Wajib */}
      <div className="space-y-1">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          Anatomi Layout {spec.code}
        </div>
        <div className="flex flex-wrap gap-1">
          {spec.anatomy.map((zone, zIdx) => (
            <span
              key={zone}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-medium bg-neutral-100 dark:bg-zinc-800 border border-neutral-200/80 dark:border-zinc-700/70 text-neutral-700 dark:text-neutral-200"
            >
              <span className="text-[9.5px] font-mono text-neutral-400">
                {zIdx + 1}.
              </span>
              <span>{zone}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Proporsi Responsif & Komponen Primitif */}
      <div className="grid grid-cols-1 gap-1.5 rounded-xl bg-neutral-50/90 dark:bg-zinc-800/50 border border-neutral-200/70 dark:border-zinc-700/60 p-2.5">
        <div className="flex items-start gap-2 text-[10.5px] leading-relaxed text-neutral-700 dark:text-neutral-300">
          <Monitor className="size-3.5 text-neutral-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
              Proporsi Responsif:{" "}
            </span>
            <span>{spec.layoutProportions}</span>
          </div>
        </div>
        <div className="flex items-start gap-2 text-[10.5px] leading-relaxed text-neutral-700 dark:text-neutral-300">
          <Database className="size-3.5 text-neutral-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
              State & Persistensi:{" "}
            </span>
            <span>{spec.statePersistence}</span>
          </div>
        </div>
        {spec.components.length > 0 && (
          <div className="flex items-start gap-2 text-[10.5px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            <Component className="size-3.5 text-neutral-400 shrink-0 mt-0.5" />
            <div className="flex flex-wrap items-center gap-1">
              <span className="font-semibold text-neutral-900 dark:text-neutral-100 mr-0.5">
                Primitif:
              </span>
              {spec.components.map((comp) => (
                <code
                  key={comp}
                  className="px-1.5 py-0.2 rounded bg-white dark:bg-zinc-900 border border-neutral-200/80 dark:border-zinc-700 text-[9.5px] font-mono text-neutral-700 dark:text-neutral-200"
                >
                  {comp}
                </code>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Aturan Standar Bernomor */}
      <div className="space-y-1.5 pt-0.5">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          Aturan Standar {spec.code}
        </div>
        {spec.rules.map((rule) => (
          <div
            key={rule.num}
            className="flex items-start gap-2 text-[11px] leading-relaxed text-neutral-700 dark:text-neutral-300"
          >
            <span className="size-4.5 rounded-full bg-neutral-100 dark:bg-zinc-800 border border-neutral-200/80 dark:border-zinc-700/70 text-[10px] font-bold font-mono flex items-center justify-center shrink-0 mt-0.5 text-neutral-700 dark:text-neutral-200">
              {rule.num}
            </span>
            <span>{rule.text}</span>
          </div>
        ))}
      </div>

      {/* Larangan / Anti-Pattern */}
      {spec.antiPatterns.length > 0 && (
        <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/40 p-2.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
            <AlertTriangle className="size-3 shrink-0" />
            <span>Larangan {spec.code}</span>
          </div>
          <ul className="space-y-1">
            {spec.antiPatterns.map((item) => (
              <li
                key={item}
                className="text-[10.5px] leading-relaxed text-amber-900/90 dark:text-amber-200/90 flex items-start gap-1.5"
              >
                <span className="mt-1.5 size-1 rounded-full bg-amber-500 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function InfoModal({
  isOpen,
  onClose,
  categories = [],
  activeCategory = "all",
  mode = "template-spec",
  pageTemplateInfo = null,
  pathname = "/",
  search = "",
  currentMode = "financial",
  pageTitle,
}: InfoModalProps) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [activeTab, setActiveTab] = useState<InfoTab>("current");
  const [catalogQuery, setCatalogQuery] = useState("");
  const [expandedCatalogCode, setExpandedCatalogCode] = useState<string | null>(null);
  const [devNote, setDevNote] = useState("");
  const lang = useLanguage();
  const isFinplanDefinitions = mode === "finplan-definitions";
  const normalizedActive = (activeCategory || "all").toLowerCase().trim();
  const isAllCategory =
    !normalizedActive ||
    normalizedActive === "all" ||
    normalizedActive === "semua" ||
    normalizedActive === "spectrum";

  const visibleStages = isAllCategory
    ? WEALTH_STAGE_MAIN_BOXES
    : (() => {
        const matched = WEALTH_STAGE_MAIN_BOXES.filter(
          (stage) =>
            stage.id.toLowerCase() === normalizedActive ||
            stage.name.toLowerCase() === normalizedActive
        );
        return matched.length > 0 ? matched : WEALTH_STAGE_MAIN_BOXES;
      })();

  const activePillItem = useMemo(() => {
    if (!categories.length) return null;
    return (
      categories.find(
        (cat) =>
          String(cat.id).toLowerCase() === normalizedActive ||
          cat.label.toLowerCase() === normalizedActive
      ) || categories[0]
    );
  }, [categories, normalizedActive]);

  const resolvedContext = useMemo(() => {
    const fallback = resolveRouteTemplateFallback(pathname, search, currentMode);
    if (pageTemplateInfo && (pageTemplateInfo.templateCode || pageTemplateInfo.title)) {
      return {
        title: pageTemplateInfo.title || fallback.title,
        subtitle: pageTemplateInfo.subtitle || fallback.subtitle,
        breadcrumb: pageTemplateInfo.breadcrumb || fallback.breadcrumb,
        templateCode: pageTemplateInfo.templateCode || fallback.templateCode,
        isWorkspaceHub: false,
      };
    }
    return {
      ...fallback,
      title:
        fallback.isWorkspaceHub || !pageTitle || pageTitle === "Launcher"
          ? fallback.title
          : pageTitle,
    };
  }, [pageTemplateInfo, pathname, search, currentMode, pageTitle]);

  const matchedSpecs: TemplateSpec[] = useMemo(() => {
    const codes = extractTemplateCodes(resolvedContext.templateCode);
    if (codes.length > 0) {
      return codes
        .map((code) => TEMPLATE_SPECS[code])
        .filter((spec): spec is TemplateSpec => Boolean(spec));
    }
    if (resolvedContext.isWorkspaceHub || resolvedContext.templateCode.startsWith("HUB")) {
      return [TEMPLATE_SPECS.HUB];
    }
    return [TEMPLATE_SPECS.T03];
  }, [resolvedContext]);

  const matchedCodeSet = useMemo(
    () => new Set(matchedSpecs.map((s) => s.code)),
    [matchedSpecs]
  );

  const displayRoute = `${pathname || "/"}${search || ""}`;
  const devNoteKey = `${DEV_NOTE_STORAGE_PREFIX}${displayRoute}::${activePillItem?.id ?? "root"}`;

  // Muat catatan dev lokal (kosong secara default, tersimpan per route + pillbar aktif)
  useEffect(() => {
    try {
      setDevNote(getRaw(devNoteKey) || "");
    } catch {
      setDevNote("");
    }
  }, [devNoteKey]);

  const handleChangeDevNote = (val: string) => {
    setDevNote(val);
    try {
      if (val.trim()) {
        setRaw(devNoteKey, val);
      } else {
        removeRaw(devNoteKey);
      }
    } catch {
      /* abaikan bila storage tidak tersedia */
    }
  };

  // Saat InfoModal dibuka, reset tab ke "Halaman Ini" & fokuskan katalog ke kode aktif pertama
  useEffect(() => {
    if (isOpen) {
      setActiveTab("current");
      setExpandedCatalogCode(matchedSpecs[0]?.code ?? "T01");
    }
  }, [isOpen, matchedSpecs]);

  const filteredCatalogSpecs = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    return ORDERED_TEMPLATE_CODES.map((code) => TEMPLATE_SPECS[code]).filter(
      (spec): spec is TemplateSpec => {
        if (!spec) return false;
        if (!q) return true;
        return (
          spec.code.toLowerCase().includes(q) ||
          spec.name.toLowerCase().includes(q) ||
          spec.category.toLowerCase().includes(q) ||
          spec.family.toLowerCase().includes(q) ||
          spec.summary.toLowerCase().includes(q) ||
          spec.idealUseCases.some((u) => u.toLowerCase().includes(q)) ||
          spec.components.some((c) => c.toLowerCase().includes(q))
        );
      }
    );
  }, [catalogQuery]);

  useLayoutEffect(() => {
    if (!isOpen) return;

    const updatePosition = () => {
      const trigger = document.querySelector('[data-info-trigger="true"]') as HTMLElement | null;
      if (!trigger) {
        setPos(null);
        return;
      }
      const rect = trigger.getBoundingClientRect();
      const vw = window.innerWidth;
      const cardWidth = vw >= 640 ? 520 : Math.min(368, vw - 24);
      const margin = vw >= 640 ? 20 : 12;
      const idealLeft = rect.left + rect.width / 2 - cardWidth / 2;
      const left = Math.max(margin, Math.min(idealLeft, vw - cardWidth - margin));
      const top = rect.bottom + 10;
      setPos({ top, left });
    };

    updatePosition();
    const rafId = requestAnimationFrame(updatePosition);
    window.addEventListener("resize", updatePosition);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen, isFinplanDefinitions]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={onClose} />

          <div
            className="fixed z-50 pointer-events-auto"
            style={
              pos
                ? { top: `${pos.top}px`, left: `${pos.left}px` }
                : { top: "68px", right: "20px" }
            }
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="w-[min(93vw,520px)] rounded-3xl bg-white dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 shadow-2xl p-3 flex flex-col overflow-hidden cursor-default text-left max-h-[82vh]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Tab Bar Internal: Halaman Ini | Katalog T01–T30 | Aturan Global */}
              <div className="flex items-center gap-1 p-1 mb-2.5 rounded-2xl bg-neutral-100/90 dark:bg-zinc-800/80 border border-neutral-200/70 dark:border-zinc-700/60 shrink-0 select-none">
                <button
                  type="button"
                  onClick={() => setActiveTab("current")}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer ${
                    activeTab === "current"
                      ? "bg-white dark:bg-zinc-900 text-neutral-900 dark:text-neutral-100 shadow-xs"
                      : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  <LayoutTemplate className="size-3.5 shrink-0" />
                  <span>Halaman Ini</span>
                  <span className="text-[9.5px] font-mono px-1.5 py-0.2 rounded-full bg-primary/10 text-primary">
                    {matchedSpecs[0]?.code}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("catalog")}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer ${
                    activeTab === "catalog"
                      ? "bg-white dark:bg-zinc-900 text-neutral-900 dark:text-neutral-100 shadow-xs"
                      : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  <BookOpen className="size-3.5 shrink-0" />
                  <span>Katalog T01–T30</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("global")}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer ${
                    activeTab === "global"
                      ? "bg-white dark:bg-zinc-900 text-neutral-900 dark:text-neutral-100 shadow-xs"
                      : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  <ShieldCheck className="size-3.5 shrink-0" />
                  <span>Aturan Global</span>
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex flex-col gap-3.5 overflow-y-auto no-scrollbar max-h-[70vh] px-1 py-0.5">
                {activeTab === "current" && (
                  <>
                    {/* 1. Ringkasan Halaman, Pillbar Aktif & Kode Template T... */}
                    <div className="rounded-2xl bg-neutral-50/90 dark:bg-zinc-800/60 border border-neutral-200/80 dark:border-zinc-700/70 p-3 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-[10.5px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 truncate">
                            {resolvedContext.breadcrumb}
                          </div>
                          <div className="text-[14px] font-bold text-neutral-900 dark:text-neutral-100 leading-snug">
                            {resolvedContext.title}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-1 shrink-0">
                          {matchedSpecs.map((spec) => (
                            <span
                              key={spec.code}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold font-mono bg-primary text-primary-foreground shadow-2xs"
                            >
                              <LayoutTemplate className="size-3 shrink-0" />
                              <span>{spec.code}</span>
                            </span>
                          ))}
                        </div>
                      </div>

                      {resolvedContext.subtitle && (
                        <p className="text-[11.5px] leading-relaxed text-neutral-600 dark:text-neutral-300">
                          {resolvedContext.subtitle}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-medium bg-white dark:bg-zinc-900 border border-neutral-200/80 dark:border-zinc-700 text-neutral-700 dark:text-neutral-200">
                          <Sparkles className="size-3 text-primary shrink-0" />
                          <span>{resolvedContext.templateCode}</span>
                        </span>
                        {activePillItem && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-medium bg-primary/10 border border-primary/25 text-primary">
                            <Layers className="size-3 shrink-0" />
                            <span>Pillbar: {activePillItem.label}</span>
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-mono bg-white dark:bg-zinc-900 border border-neutral-200/70 dark:border-zinc-700/70 text-neutral-500 dark:text-neutral-400 max-w-full truncate">
                          <RouteIcon className="size-2.5 shrink-0" />
                          <span className="truncate">{displayRoute}</span>
                        </span>
                      </div>
                    </div>

                    {/* 2. Spesifikasi Lengkap Template Aktif (Anatomi, Proporsi, Primitif, Aturan, Larangan) */}
                    <div className="space-y-3.5">
                      {matchedSpecs.map((spec, sIdx) => (
                        <Fragment key={spec.code}>
                          {sIdx > 0 && (
                            <div className="h-px w-full bg-neutral-200 dark:bg-zinc-800 shrink-0" />
                          )}
                          <TemplateSpecDetailCard spec={spec} />
                        </Fragment>
                      ))}
                    </div>

                    {/* 3. Daftar Pillbar Fitur / Kategori pada Halaman Ini */}
                    {categories.length > 0 && (
                      <>
                        <div className="h-px w-full bg-neutral-200 dark:bg-zinc-800 shrink-0" />
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                              Pillbar Fitur / Kategori ({categories.length})
                            </span>
                            {activePillItem && (
                              <span className="text-[10px] font-medium text-primary truncate">
                                Aktif: {activePillItem.label}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {categories.map((cat) => {
                              const isCurrent =
                                activePillItem &&
                                String(cat.id).toLowerCase() ===
                                  String(activePillItem.id).toLowerCase();
                              return (
                                <span
                                  key={String(cat.id)}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-medium border ${
                                    isCurrent
                                      ? "bg-primary/10 border-primary/35 text-primary font-semibold"
                                      : "bg-neutral-50 dark:bg-zinc-800/80 border-neutral-200/70 dark:border-zinc-700/60 text-neutral-700 dark:text-neutral-300"
                                  }`}
                                >
                                  <span className="truncate max-w-[180px]">{cat.label}</span>
                                  {cat.count !== undefined && (
                                    <span
                                      className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                                        isCurrent
                                          ? "bg-primary text-primary-foreground"
                                          : "bg-white dark:bg-zinc-700 text-neutral-500 dark:text-neutral-300"
                                      }`}
                                    >
                                      {cat.count}
                                    </span>
                                  )}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}

                    {/* 4. Catatan Dev Sementara (Tersimpan Lokal per Halaman & Pillbar) */}
                    <div className="h-px w-full bg-neutral-200 dark:bg-zinc-800 shrink-0" />
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="info-dev-note"
                          className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
                        >
                          <NotebookPen className="size-3 text-primary shrink-0" />
                          <span>Catatan Develop Halaman Ini (Lokal)</span>
                        </label>
                        {devNote.trim() && (
                          <button
                            type="button"
                            onClick={() => handleChangeDevNote("")}
                            className="inline-flex items-center gap-1 text-[10px] text-neutral-400 hover:text-destructive transition-colors cursor-pointer"
                            title="Hapus catatan halaman ini"
                          >
                            <Trash2 className="size-3" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                      <textarea
                        id="info-dev-note"
                        value={devNote}
                        onChange={(e) => handleChangeDevNote(e.target.value)}
                        rows={2}
                        placeholder="Tulis catatan penyesuaian template/fitur sementara untuk halaman atau tab pillbar ini... (tersimpan lokal di browser)"
                        className="w-full rounded-xl border border-neutral-200 dark:border-zinc-700 bg-neutral-50/70 dark:bg-zinc-800/60 px-2.5 py-2 text-[11px] text-neutral-800 dark:text-neutral-200 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary/30 resize-y"
                      />
                    </div>

                    {/* 5. Khusus Spectrum: Finance and Wealth — Pertahankan Prinsip Tahap Wealth */}
                    {isFinplanDefinitions && (
                      <>
                        <div className="h-px w-full bg-neutral-300 dark:bg-zinc-700 shrink-0" />
                        <div className="space-y-3">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            Prinsip Spectrum: Finance and Wealth
                          </div>
                          {visibleStages.map((stage, idx) => {
                            const Icon = stage.icon;
                            const stageI18n =
                              WEALTH_STAGE_PRINCIPLES_I18N[stage.id]?.[lang] ||
                              WEALTH_STAGE_PRINCIPLES_I18N[stage.id]?.id || {
                                subtitle: stage.subtitle,
                                principles: stage.principles,
                              };

                            return (
                              <Fragment key={stage.id}>
                                {idx > 0 && (
                                  <div className="h-px w-full bg-neutral-200 dark:bg-zinc-800 shrink-0" />
                                )}
                                <div className="space-y-2">
                                  <div className="flex items-center gap-2 pb-0.5">
                                    <span
                                      className={`p-1.5 rounded-lg border shrink-0 ${stage.badgeBg}`}
                                    >
                                      <Icon className="size-3.5" />
                                    </span>
                                    <div className="min-w-0">
                                      <div className="text-[13px] font-bold text-neutral-900 dark:text-neutral-100 leading-tight truncate">
                                        {stage.name}
                                      </div>
                                      <div className="text-[10.5px] text-neutral-500 dark:text-neutral-400 leading-tight truncate">
                                        {stageI18n.subtitle}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="space-y-1.5">
                                    {stageI18n.principles.map((p) => (
                                      <div
                                        key={p.num}
                                        className="flex items-start gap-2 text-[11px] leading-relaxed text-neutral-700 dark:text-neutral-300"
                                      >
                                        <span className="size-4.5 rounded-full bg-neutral-100 dark:bg-zinc-800 border border-neutral-200/80 dark:border-zinc-700/70 text-[10px] font-bold font-mono flex items-center justify-center shrink-0 mt-0.5 text-neutral-700 dark:text-neutral-200">
                                          {p.num}
                                        </span>
                                        <span>{p.text}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </Fragment>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </>
                )}

                {activeTab === "catalog" && (
                  <div className="space-y-2.5">
                    <div className="relative">
                      <Search className="size-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={catalogQuery}
                        onChange={(e) => setCatalogQuery(e.target.value)}
                        placeholder="Cari template (mis. T03, Kanban, Ledger, T26, Config...)"
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-neutral-200 dark:border-zinc-700 bg-neutral-50 dark:bg-zinc-800/70 text-[11.5px] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>

                    <div className="text-[10px] text-neutral-500 dark:text-neutral-400 flex items-center justify-between px-0.5">
                      <span>
                        Menampilkan {filteredCatalogSpecs.length} dari {ORDERED_TEMPLATE_CODES.length}{" "}
                        standar template
                      </span>
                      <span>Klik kode untuk rincian penuh</span>
                    </div>

                    <div className="space-y-1.5">
                      {filteredCatalogSpecs.map((spec) => {
                        const isExpanded = expandedCatalogCode === spec.code;
                        const isActiveHere = matchedCodeSet.has(spec.code);
                        return (
                          <div
                            key={spec.code}
                            className={`rounded-2xl border transition-colors ${
                              isActiveHere
                                ? "border-primary/40 bg-primary/[0.03] dark:bg-primary/[0.06]"
                                : "border-neutral-200/80 dark:border-zinc-800 bg-neutral-50/50 dark:bg-zinc-800/35"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedCatalogCode(isExpanded ? null : spec.code)
                              }
                              className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left cursor-pointer"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold font-mono shrink-0 ${
                                    isActiveHere
                                      ? "bg-primary text-primary-foreground"
                                      : "bg-white dark:bg-zinc-800 border border-neutral-200 dark:border-zinc-700 text-neutral-800 dark:text-neutral-200"
                                  }`}
                                >
                                  {spec.code}
                                </span>
                                <div className="min-w-0">
                                  <div className="text-[12px] font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                                    {spec.name}
                                  </div>
                                  <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
                                    {spec.family} · {spec.category}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {isActiveHere && (
                                  <span className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded-full bg-primary/15 text-primary">
                                    Dipakai
                                  </span>
                                )}
                                {isExpanded ? (
                                  <ChevronDown className="size-3.5 text-neutral-400" />
                                ) : (
                                  <ChevronRight className="size-3.5 text-neutral-400" />
                                )}
                              </div>
                            </button>

                            {isExpanded && (
                              <div className="px-3 pb-3 border-t border-neutral-200/70 dark:border-zinc-800">
                                <TemplateSpecDetailCard spec={spec} compact />
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {filteredCatalogSpecs.length === 0 && (
                        <div className="rounded-2xl border border-dashed border-neutral-300 dark:border-zinc-700 p-6 text-center text-[11.5px] text-neutral-500 dark:text-neutral-400">
                          Tidak ada template yang cocok dengan kata kunci &ldquo;{catalogQuery}&rdquo;.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === "global" && (
                  <div className="space-y-3">
                    <div className="rounded-2xl bg-neutral-50/90 dark:bg-zinc-800/60 border border-neutral-200/80 dark:border-zinc-700/70 p-3 space-y-1">
                      <div className="text-[12.5px] font-bold text-neutral-900 dark:text-neutral-100">
                        Standar Global RuangModul Studio
                      </div>
                      <p className="text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-300">
                        Seluruh halaman workspace, modul, dan pillbar fitur mengikuti aturan permanen
                        berikut untuk menjaga konsistensi desain, kejujuran data, dan kemudahan pengembangan.
                      </p>
                    </div>

                    {GLOBAL_TEMPLATE_RULES.map((group, idx) => (
                      <Fragment key={group.id}>
                        {idx > 0 && (
                          <div className="h-px w-full bg-neutral-200 dark:bg-zinc-800 shrink-0" />
                        )}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-bold text-neutral-900 dark:text-neutral-100">
                              {group.title}
                            </span>
                            <span className="text-[9.5px] font-mono font-semibold px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-zinc-800 border border-neutral-200/80 dark:border-zinc-700 text-neutral-600 dark:text-neutral-300 shrink-0">
                              {group.badge}
                            </span>
                          </div>
                          <div className="space-y-1.5">
                            {group.rules.map((rule) => (
                              <div
                                key={rule.num}
                                className="flex items-start gap-2 text-[11px] leading-relaxed text-neutral-700 dark:text-neutral-300"
                              >
                                <span className="size-4.5 rounded-full bg-neutral-100 dark:bg-zinc-800 border border-neutral-200/80 dark:border-zinc-700/70 text-[10px] font-bold font-mono flex items-center justify-center shrink-0 mt-0.5 text-neutral-700 dark:text-neutral-200">
                                  {rule.num}
                                </span>
                                <span>{rule.text}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </Fragment>
                    ))}
                  </div>
                )}

                {/* Footer Info */}
                <div className="pt-1.5 border-t border-neutral-200/70 dark:border-zinc-800 flex items-center justify-between gap-2 text-[10px] text-neutral-500 dark:text-neutral-400">
                  <span>RuangModul Studio Spec · T01–T30 + HUB</span>
                  <span>Tersimpan lokal di browser ini</span>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
