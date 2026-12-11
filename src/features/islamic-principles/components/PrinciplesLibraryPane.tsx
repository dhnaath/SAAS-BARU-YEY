import React, { useMemo, useState } from "react";
import { FilterX, Search, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { PrincipleDomain, StudyNoteRecord } from "../types";
import {
  ISLAMIC_PRINCIPLES_CATALOG,
  PRINCIPLE_DOMAINS,
  createRecordId,
  formatShortIdDate,
} from "../principlesData";

interface PrinciplesLibraryPaneProps {
  studyNotes: StudyNoteRecord[];
  onSaveNote: (note: StudyNoteRecord) => void;
  onDeleteNote: (id: string) => void;
}

export const PrinciplesLibraryPane: React.FC<PrinciplesLibraryPaneProps> = ({
  studyNotes,
  onSaveNote,
  onDeleteNote,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [domainFilter, setDomainFilter] = useState<PrincipleDomain | "all">(
    "all"
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    ISLAMIC_PRINCIPLES_CATALOG[0]?.id ?? null
  );
  const [draftNote, setDraftNote] = useState("");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ISLAMIC_PRINCIPLES_CATALOG.filter((item) => {
      if (domainFilter !== "all" && item.domain !== domainFilter) return false;
      if (!q) return true;
      return [
        item.code,
        item.title,
        item.arabicTranslit,
        item.conciseMeaning,
        item.explanation,
        item.domain,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [searchQuery, domainFilter]);

  const selected = useMemo(
    () => ISLAMIC_PRINCIPLES_CATALOG.find((p) => p.id === selectedId) ?? null,
    [selectedId]
  );

  const relatedNotes = useMemo(
    () =>
      selected
        ? studyNotes.filter(
            (n) => n.targetType === "principle" && n.targetId === selected.id
          )
        : [],
    [studyNotes, selected]
  );

  const hasFilters = searchQuery.trim() !== "" || domainFilter !== "all";

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !draftNote.trim()) return;
    onSaveNote({
      id: createRecordId("note"),
      targetType: "principle",
      targetId: selected.id,
      targetLabel: `${selected.code} · ${selected.arabicTranslit}`,
      content: draftNote.trim(),
      updatedAt: new Date().toISOString(),
    });
    setDraftNote("");
  };

  return (
    <div className="space-y-4">
      {/* Search & Domain Filter */}
      <div className="flex flex-col md:flex-row md:items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kaidah, transliterasi Arab, makna, atau penerapan bisnis..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setDomainFilter("all")}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                domainFilter === "all"
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
              )}
            >
              Semua ({ISLAMIC_PRINCIPLES_CATALOG.length})
            </button>
            {PRINCIPLE_DOMAINS.map((dom) => (
              <button
                key={dom}
                type="button"
                onClick={() => setDomainFilter(dom)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  domainFilter === dom
                    ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                    : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
                )}
              >
                {dom}
              </button>
            ))}
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setDomainFilter("all");
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilterX className="w-3.5 h-3.5" />
              <span>Hapus Filter</span>
            </button>
          )}
        </div>
      </div>

      {/* Master-Detail Split */}
      <div
        className={cn(
          "grid gap-5 items-start",
          selected
            ? "grid-cols-1 xl:grid-cols-[minmax(0,1fr)_440px]"
            : "grid-cols-1"
        )}
      >
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Tidak ada kaidah yang cocok
              </p>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                Hapus filter atau coba kata kunci lain untuk menampilkan seluruh pustaka kaidah.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setDomainFilter("all");
                }}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 cursor-pointer"
              >
                <FilterX className="w-3.5 h-3.5" />
                <span>Hapus Filter</span>
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-neutral-100 dark:divide-neutral-900">
              {filtered.map((item) => {
                const isSelected = item.id === selectedId;
                const noteCount = studyNotes.filter(
                  (n) => n.targetType === "principle" && n.targetId === item.id
                ).length;

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedId((prev) =>
                          prev === item.id ? null : item.id
                        )
                      }
                      className={cn(
                        "w-full text-left px-5 py-4 transition-colors cursor-pointer",
                        isSelected
                          ? "bg-neutral-100/90 dark:bg-neutral-900"
                          : "hover:bg-neutral-50 dark:hover:bg-neutral-900/50"
                      )}
                    >
                      <div className="flex items-baseline justify-between gap-4">
                        <div className="flex items-baseline gap-2.5 min-w-0">
                          <span className="font-mono text-[11px] text-neutral-400 dark:text-neutral-500 tabular-nums shrink-0">
                            {item.code}
                          </span>
                          <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                            {item.arabicTranslit}
                          </span>
                        </div>
                        <span
                          dir="rtl"
                          className="text-sm text-neutral-500 dark:text-neutral-400 shrink-0"
                        >
                          {item.arabicScript}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-neutral-700 dark:text-neutral-300">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                        {item.conciseMeaning}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                        <span>{item.domain}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.businessApplications.length} penerapan bisnis</span>
                        {noteCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                              {noteCount} catatan pribadi
                            </span>
                          </>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right Detail Inspector */}
        {selected && (
          <aside className="xl:sticky xl:top-4 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                  <span className="font-mono tabular-nums">{selected.code}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selected.domain}</span>
                </div>
                <h2 className="mt-1 text-base font-semibold text-neutral-900 dark:text-neutral-100">
                  {selected.arabicTranslit}
                </h2>
                <p
                  dir="rtl"
                  className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400"
                >
                  {selected.arabicScript}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Tutup rincian kaidah"
                className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-4 space-y-5 text-xs">
              <div>
                <h3 className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Makna & Penjelasan
                </h3>
                <p className="mt-1 font-medium text-neutral-900 dark:text-neutral-100">
                  {selected.title}
                </p>
                <p className="mt-1.5 text-neutral-700 dark:text-neutral-300 leading-relaxed">
                  {selected.explanation}
                </p>
                <p className="mt-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                  Rujukan: {selected.sourceReference}
                </p>
              </div>

              <div className="pt-4 border-t border-neutral-100 dark:border-neutral-900">
                <h3 className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Penerapan dalam Bisnis & Muamalah
                </h3>
                <ul className="mt-2 space-y-1.5 text-neutral-700 dark:text-neutral-300 list-disc pl-4 leading-relaxed">
                  {selected.businessApplications.map((app, i) => (
                    <li key={i}>{app}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-neutral-100 dark:border-neutral-900">
                <h3 className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Batas Kehati-hatian
                </h3>
                <ul className="mt-2 space-y-1.5 text-neutral-600 dark:text-neutral-400 list-disc pl-4 leading-relaxed">
                  {selected.cautionNotes.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>

              {/* Personal Study Notes */}
              <div className="pt-4 border-t border-neutral-100 dark:border-neutral-900 space-y-3">
                <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  Catatan Studi Pribadi ({relatedNotes.length})
                </h3>
                <form onSubmit={handleAddNote} className="space-y-2">
                  <textarea
                    rows={2}
                    value={draftNote}
                    onChange={(e) => setDraftNote(e.target.value)}
                    placeholder="Catat refleksi atau kasus internal terkait kaidah ini..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!draftNote.trim()}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Simpan Catatan
                    </button>
                  </div>
                </form>

                {relatedNotes.length > 0 && (
                  <ul className="divide-y divide-neutral-100 dark:divide-neutral-900">
                    {relatedNotes.map((note) => (
                      <li
                        key={note.id}
                        className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs text-neutral-800 dark:text-neutral-200 leading-relaxed">
                            {note.content}
                          </p>
                          <div className="mt-1 text-[11px] text-neutral-400 tabular-nums">
                            {formatShortIdDate(note.updatedAt)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteNote(note.id)}
                          aria-label="Hapus catatan studi"
                          className="p-1 text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
