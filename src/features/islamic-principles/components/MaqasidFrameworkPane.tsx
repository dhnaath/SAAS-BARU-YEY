import React, { useMemo, useState } from "react";
import { ArrowRight, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { MaqasidTier, StudyNoteRecord } from "../types";
import {
  MAQASID_PILLARS,
  createRecordId,
  formatShortIdDate,
} from "../principlesData";

const TIERS: { id: MaqasidTier; subtitle: string }[] = [
  { id: "Daruriyyat", subtitle: "Kebutuhan Esensial (Wajib Dijaga)" },
  { id: "Hajiyyat", subtitle: "Kebutuhan Penunjang (Mencegah Kesulitan)" },
  { id: "Tahsiniyyat", subtitle: "Penyempurna (Adab & Keunggulan Mutu)" },
];

interface MaqasidFrameworkPaneProps {
  studyNotes: StudyNoteRecord[];
  onSaveNote: (note: StudyNoteRecord) => void;
  onDeleteNote: (id: string) => void;
  onStartAssessment: () => void;
}

export const MaqasidFrameworkPane: React.FC<MaqasidFrameworkPaneProps> = ({
  studyNotes,
  onSaveNote,
  onDeleteNote,
  onStartAssessment,
}) => {
  const [selectedPillarId, setSelectedPillarId] = useState<string>(
    MAQASID_PILLARS[0].id
  );
  const [activeTier, setActiveTier] = useState<MaqasidTier>("Daruriyyat");
  const [draftNote, setDraftNote] = useState("");

  const pillar = useMemo(
    () =>
      MAQASID_PILLARS.find((p) => p.id === selectedPillarId) ??
      MAQASID_PILLARS[0],
    [selectedPillarId]
  );

  const pillarNotes = useMemo(
    () =>
      studyNotes.filter(
        (n) => n.targetType === "maqasid" && n.targetId === pillar.id
      ),
    [studyNotes, pillar.id]
  );

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftNote.trim()) return;
    onSaveNote({
      id: createRecordId("note"),
      targetType: "maqasid",
      targetId: pillar.id,
      targetLabel: `${pillar.code} · ${pillar.name}`,
      content: draftNote.trim(),
      updatedAt: new Date().toISOString(),
    });
    setDraftNote("");
  };

  return (
    <div className="space-y-5">
      {/* Intro Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div className="max-w-2xl">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            Kerangka Maqasid al-Sharia (5 Pilar × 3 Tingkatan)
          </h2>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
            Gunakan lima pilar penjagaan dan tiga tingkatan prioritas (Daruriyyat, Hajiyyat, Tahsiniyyat) untuk menimbang manfaat dan risiko suatu kebijakan, produk, atau akad.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartAssessment}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
        >
          <span>Uji Keputusan dengan Asesmen Etis</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 5-Pillar Selector Strip + Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-5 items-start">
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            Lima Pilar Penjagaan (Al-Kulliyyat al-Khams)
          </div>
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-900">
            {MAQASID_PILLARS.map((item) => {
              const active = item.id === pillar.id;
              const noteCount = studyNotes.filter(
                (n) => n.targetType === "maqasid" && n.targetId === item.id
              ).length;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedPillarId(item.id)}
                    className={cn(
                      "w-full text-left px-4 py-3.5 transition-colors cursor-pointer",
                      active
                        ? "bg-neutral-100 dark:bg-neutral-900"
                        : "hover:bg-neutral-50 dark:hover:bg-neutral-900/50"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                      <span className="font-mono tabular-nums">{item.code}</span>
                      {noteCount > 0 && (
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                          {noteCount} catatan
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                      {item.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                      {item.arabicName}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Active Pillar Deep View */}
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 p-5 sm:p-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
              <span className="font-mono tabular-nums">{pillar.code}</span>
              <span aria-hidden="true">·</span>
              <span>{pillar.arabicName}</span>
            </div>
            <h3 className="mt-1 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              {pillar.name}
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-3xl">
              {pillar.summary}
            </p>
          </div>

          {/* 3-Tier Interactive Priority Switcher */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 w-fit">
              {TIERS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTier(t.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                    activeTier === t.id
                      ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                      : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
                  )}
                >
                  {t.id}
                </button>
              ))}
            </div>

            <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40">
              <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                {activeTier} ·{" "}
                {TIERS.find((t) => t.id === activeTier)?.subtitle}
              </div>
              <p className="mt-1.5 text-xs sm:text-[13px] text-neutral-800 dark:text-neutral-200 leading-relaxed">
                {pillar.tiers[activeTier]}
              </p>
            </div>
          </div>

          {/* Checkpoints & Warning Signals */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-neutral-100 dark:border-neutral-900 text-xs">
            <div>
              <h4 className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                Titik Periksa Tata Kelola Bisnis
              </h4>
              <ul className="mt-2 space-y-2 text-neutral-700 dark:text-neutral-300 list-disc pl-4 leading-relaxed">
                {pillar.businessCheckpoints.map((cp, idx) => (
                  <li key={idx}>{cp}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                Sinyal Peringatan Dini
              </h4>
              <ul className="mt-2 space-y-2 text-neutral-600 dark:text-neutral-400 list-disc pl-4 leading-relaxed">
                {pillar.warningSignals.map((sig, idx) => (
                  <li key={idx}>{sig}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Personal Reflection Notes */}
          <div className="pt-4 border-t border-neutral-100 dark:border-neutral-900 space-y-3">
            <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              Catatan Implementasi Pilar Ini ({pillarNotes.length})
            </h4>
            <form onSubmit={handleSaveNote} className="space-y-2">
              <textarea
                rows={2}
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder={`Tulis standar internal atau pengingat untuk ${pillar.name}...`}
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

            {pillarNotes.length > 0 && (
              <ul className="divide-y divide-neutral-100 dark:divide-neutral-900">
                {pillarNotes.map((note) => (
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
                      aria-label="Hapus catatan pilar"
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
      </div>
    </div>
  );
};
