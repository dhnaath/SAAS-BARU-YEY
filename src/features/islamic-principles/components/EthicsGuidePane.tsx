import React, { useMemo, useState } from "react";
import { CheckSquare, Square, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { StudyNoteRecord } from "../types";
import {
  ETHICS_GUIDE_CHAPTERS,
  createRecordId,
  formatShortIdDate,
} from "../principlesData";

interface EthicsGuidePaneProps {
  studyNotes: StudyNoteRecord[];
  onSaveNote: (note: StudyNoteRecord) => void;
  onDeleteNote: (id: string) => void;
}

export const EthicsGuidePane: React.FC<EthicsGuidePaneProps> = ({
  studyNotes,
  onSaveNote,
  onDeleteNote,
}) => {
  const [activeChapterId, setActiveChapterId] = useState<string>(
    ETHICS_GUIDE_CHAPTERS[0].id
  );
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [draftNote, setDraftNote] = useState("");

  const chapter = useMemo(
    () =>
      ETHICS_GUIDE_CHAPTERS.find((c) => c.id === activeChapterId) ??
      ETHICS_GUIDE_CHAPTERS[0],
    [activeChapterId]
  );

  const chapterNotes = useMemo(
    () =>
      studyNotes.filter(
        (n) => n.targetType === "ethics" && n.targetId === chapter.id
      ),
    [studyNotes, chapter.id]
  );

  const toggleCheck = (key: string) => {
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftNote.trim()) return;
    onSaveNote({
      id: createRecordId("note"),
      targetType: "ethics",
      targetId: chapter.id,
      targetLabel: `Bab ${chapter.number} · ${chapter.title}`,
      content: draftNote.trim(),
      updatedAt: new Date().toISOString(),
    });
    setDraftNote("");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
      {/* T02 Outline Sidebar */}
      <nav
        aria-label="Daftar Bab Panduan Etika"
        className="lg:sticky lg:top-4 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
          Daftar Bab Etika Bisnis
        </div>
        <ul className="divide-y divide-neutral-100 dark:divide-neutral-900">
          {ETHICS_GUIDE_CHAPTERS.map((ch) => {
            const active = ch.id === chapter.id;
            return (
              <li key={ch.id}>
                <button
                  type="button"
                  onClick={() => setActiveChapterId(ch.id)}
                  className={cn(
                    "w-full text-left px-4 py-3 transition-colors cursor-pointer",
                    active
                      ? "bg-neutral-100 dark:bg-neutral-900"
                      : "hover:bg-neutral-50 dark:hover:bg-neutral-900/50"
                  )}
                >
                  <div className="text-xs font-medium text-neutral-900 dark:text-neutral-100">
                    <span className="font-mono text-neutral-400 mr-1.5 tabular-nums">
                      {ch.number}.
                    </span>
                    {ch.title}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* T02 Editorial Reading Column */}
      <article className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 p-6 sm:p-8 space-y-6">
        <header className="pb-5 border-b border-neutral-100 dark:border-neutral-900">
          <div className="flex items-center justify-between gap-4 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="tabular-nums">Bab {chapter.number} dari {ETHICS_GUIDE_CHAPTERS.length}</span>
            <span dir="rtl" className="text-sm">
              {chapter.arabicTerm}
            </span>
          </div>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            {chapter.number}. {chapter.title}
          </h2>
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-2xl">
            {chapter.summary}
          </p>
        </header>

        {/* Body Prose */}
        <div className="space-y-4 max-w-[70ch] text-sm text-neutral-800 dark:text-neutral-200 leading-relaxed">
          {chapter.paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>

        {/* Interactive Self-Check Standards */}
        <section className="pt-5 border-t border-neutral-100 dark:border-neutral-900 space-y-3">
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Daftar Periksa Praktik Operasional
          </h3>
          <ul className="space-y-2">
            {chapter.practicalStandards.map((std, idx) => {
              const key = `${chapter.id}_std_${idx}`;
              const checked = Boolean(checkedItems[key]);
              return (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => toggleCheck(key)}
                    className="w-full text-left flex items-start gap-2.5 py-1.5 text-xs text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" />
                    )}
                    <span className={cn(checked && "line-through text-neutral-400 dark:text-neutral-500")}>
                      {std}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Practices to Avoid */}
        <section className="pt-5 border-t border-neutral-100 dark:border-neutral-900 space-y-2">
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Praktik yang Harus Dihindari
          </h3>
          <ul className="space-y-1.5 text-xs text-neutral-600 dark:text-neutral-400 list-disc pl-4 leading-relaxed">
            {chapter.avoidPractices.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </section>

        {/* Personal Editorial Notes */}
        <section className="pt-5 border-t border-neutral-100 dark:border-neutral-900 space-y-3">
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Catatan Pedoman Internal ({chapterNotes.length})
          </h3>
          <form onSubmit={handleAddNote} className="space-y-2 max-w-2xl">
            <textarea
              rows={2}
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              placeholder="Catat kebijakan tim atau contoh penerapan nyata untuk bab ini..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!draftNote.trim()}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Simpan Catatan
              </button>
            </div>
          </form>

          {chapterNotes.length > 0 && (
            <ul className="divide-y divide-neutral-100 dark:divide-neutral-900 max-w-2xl">
              {chapterNotes.map((note) => (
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
                    aria-label="Hapus catatan bab"
                    className="p-1 text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </article>
    </div>
  );
};
