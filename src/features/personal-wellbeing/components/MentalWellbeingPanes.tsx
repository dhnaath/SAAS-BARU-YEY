import React, { useEffect, useMemo, useState } from "react";
import { Eye, Pause, Play, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  BreathingPatternId,
  MindfulnessSessionEntry,
  StressCheckInEntry,
  WellbeingDataMode,
} from "../types";
import {
  BREATHING_PATTERNS,
  createWellbeingId,
  formatWellbeingDate,
} from "../wellbeingData";

const TIME_LABELS: Record<StressCheckInEntry["timeOfDay"], string> = {
  pagi: "Pagi",
  siang: "Siang",
  sore: "Sore",
  malam: "Malam",
};

const STRESS_LABELS = ["", "1 · Tenang", "2 · Ringan", "3 · Sedang", "4 · Tinggi", "5 · Sangat Berat"];
const ENERGY_LABELS = ["", "1 · Sangat Lelah", "2 · Rendah", "3 · Cukup", "4 · Baik", "5 · Prima"];

// ============================================================================
// 1. STRESS CHECK-IN PANE
// ============================================================================
interface StressCheckInPaneProps {
  entries: StressCheckInEntry[];
  dataMode: WellbeingDataMode;
  onUpsert: (item: StressCheckInEntry) => void;
  onDelete: (id: string) => void;
  onSwitchToSimulation: () => void;
}

export const StressCheckInPane: React.FC<StressCheckInPaneProps> = ({
  entries,
  dataMode,
  onUpsert,
  onDelete,
  onSwitchToSimulation,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeOfDay, setTimeOfDay] = useState<StressCheckInEntry["timeOfDay"]>("siang");
  const [stressLevel, setStressLevel] = useState(3);
  const [energyLevel, setEnergyLevel] = useState(3);
  const [primaryTrigger, setPrimaryTrigger] = useState("");
  const [copingAction, setCopingAction] = useState("");
  const [notes, setNotes] = useState("");

  const metrics = useMemo(() => {
    if (entries.length === 0) return { avgStress: null, avgEnergy: null, highStressCount: 0 };
    const avgStress = entries.reduce((s, e) => s + e.stressLevel, 0) / entries.length;
    const avgEnergy = entries.reduce((s, e) => s + e.energyLevel, 0) / entries.length;
    const highStressCount = entries.filter((e) => e.stressLevel >= 4).length;
    return { avgStress, avgEnergy, highStressCount };
  }, [entries]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpsert({
      id: createWellbeingId("str"),
      date,
      timeOfDay,
      stressLevel,
      energyLevel,
      primaryTrigger: primaryTrigger.trim() || "Tidak dicatat",
      copingAction: copingAction.trim() || "Jeda singkat & observasi diri",
      notes: notes.trim(),
    });
    setPrimaryTrigger("");
    setCopingAction("");
    setNotes("");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Rata-Rata Tingkat Stres
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {metrics.avgStress === null ? "—" : `${metrics.avgStress.toFixed(1)} / 5`}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            Dari {entries.length} check-in tersimpan
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Rata-Rata Energi Pribadi
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {metrics.avgEnergy === null ? "—" : `${metrics.avgEnergy.toFixed(1)} / 5`}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Skala 1 (lelah) hingga 5 (prima)
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Momen Stres Tinggi (≥ 4)
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {entries.length === 0 ? "—" : `${metrics.highStressCount} kali`}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Sinyal untuk jeda dan pemulihan
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="text-xs text-neutral-500 dark:text-neutral-400">
          Catat kondisi stres, energi, pemicu utama, dan respons pemulihan yang paling membantu Anda.
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showForm ? "Tutup Form" : "Catat Check-In"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4"
        >
          <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Check-In Stres &amp; Ketahanan Emosi
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Tanggal</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Waktu</span>
              <select
                value={timeOfDay}
                onChange={(e) =>
                  setTimeOfDay(e.target.value as StressCheckInEntry["timeOfDay"])
                }
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              >
                <option value="pagi">Pagi</option>
                <option value="siang">Siang</option>
                <option value="sore">Sore</option>
                <option value="malam">Malam</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">
                Tingkat Stres ({STRESS_LABELS[stressLevel]})
              </span>
              <input
                type="range"
                min={1}
                max={5}
                value={stressLevel}
                onChange={(e) => setStressLevel(Number(e.target.value))}
                className="w-full accent-emerald-600 mt-2"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">
                Tingkat Energi ({ENERGY_LABELS[energyLevel]})
              </span>
              <input
                type="range"
                min={1}
                max={5}
                value={energyLevel}
                onChange={(e) => setEnergyLevel(Number(e.target.value))}
                className="w-full accent-emerald-600 mt-2"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Pemicu Utama</span>
              <input
                type="text"
                value={primaryTrigger}
                onChange={(e) => setPrimaryTrigger(e.target.value)}
                placeholder="Contoh: Beban kerja menumpuk, kurang tidur, rapat padat"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-600 dark:text-neutral-400">Langkah Pemulihan (Coping)</span>
              <input
                type="text"
                value={copingAction}
                onChange={(e) => setCopingAction(e.target.value)}
                placeholder="Contoh: Latihan pernapasan 5 menit, jalan kaki, menunda hal minor"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs">
            <span className="text-neutral-600 dark:text-neutral-400">Catatan Refleksi Singkat</span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Apa yang terasa berubah setelah mengambil jeda?"
              className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              Simpan Check-In
            </button>
          </div>
        </form>
      )}

      {entries.length === 0 ? (
        <div className="p-10 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-3">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Belum ada catatan check-in stres tersimpan
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
            Mulai check-in harian singkat untuk mengenali pola pemicu stres serta kebiasaan pemulihan yang paling efektif bagi Anda.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Buat Check-In Pertama</span>
            </button>
            {dataMode === "local" && (
              <button
                type="button"
                onClick={onSwitchToSimulation}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Lihat Pratinjau Simulasi</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                  <span>{formatWellbeingDate(entry.date)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{TIME_LABELS[entry.timeOfDay]}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={cn(
                      "font-medium",
                      entry.stressLevel >= 4
                        ? "text-rose-700 dark:text-rose-400"
                        : entry.stressLevel === 3
                          ? "text-amber-700 dark:text-amber-400"
                          : "text-emerald-700 dark:text-emerald-400"
                    )}
                  >
                    Stres {entry.stressLevel}/5
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Energi {entry.energyLevel}/5</span>
                </div>
                <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                  Pemicu: {entry.primaryTrigger}
                </div>
                <div className="text-xs text-neutral-600 dark:text-neutral-300">
                  Langkah pemulihan: {entry.copingAction}
                </div>
                {entry.notes && (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {entry.notes}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDelete(entry.id)}
                aria-label="Hapus check-in"
                className="p-1.5 rounded-md text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 self-start cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. MINDFULNESS & BREATHING ROUTINE PANE (REAL INTERACTIVE TIMER)
// ============================================================================
interface MindfulnessPaneProps {
  sessions: MindfulnessSessionEntry[];
  onAddSession: (item: MindfulnessSessionEntry) => void;
  onDeleteSession: (id: string) => void;
}

export const MindfulnessPane: React.FC<MindfulnessPaneProps> = ({
  sessions,
  onAddSession,
  onDeleteSession,
}) => {
  const [selectedId, setSelectedId] = useState<BreathingPatternId>("box-4444");
  const pattern = useMemo(
    () =>
      BREATHING_PATTERNS.find((p) => p.id === selectedId) || BREATHING_PATTERNS[0],
    [selectedId]
  );

  const [isRunning, setIsRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(pattern.phases[0].seconds);
  const [cyclesDone, setCyclesDone] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [feelingNote, setFeelingNote] = useState("");

  useEffect(() => {
    setIsRunning(false);
    setPhaseIdx(0);
    setSecondsLeft(pattern.phases[0].seconds);
    setCyclesDone(0);
    setElapsedSeconds(0);
  }, [pattern]);

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        // advance phase
        setPhaseIdx((currIdx) => {
          const nextIdx = (currIdx + 1) % pattern.phases.length;
          if (nextIdx === 0) {
            setCyclesDone((c) => c + 1);
          }
          setSecondsLeft(pattern.phases[nextIdx].seconds);
          return nextIdx;
        });
        return prev;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning, pattern]);

  const currentPhase = pattern.phases[phaseIdx] || pattern.phases[0];

  const handleSaveSession = () => {
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    onAddSession({
      id: createWellbeingId("mnd"),
      date: new Date().toISOString().slice(0, 10),
      patternName: pattern.name,
      durationMinutes: mins,
      cyclesCompleted: Math.max(1, cyclesDone),
      postSessionFeeling:
        feelingNote.trim() || "Selesai latihan regulasi pernapasan",
    });
    setIsRunning(false);
    setPhaseIdx(0);
    setSecondsLeft(pattern.phases[0].seconds);
    setCyclesDone(0);
    setElapsedSeconds(0);
    setFeelingNote("");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Pattern Selector + Interactive Timer */}
      <div className="lg:col-span-7 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {BREATHING_PATTERNS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={cn(
                "p-3.5 rounded-xl border text-left transition-colors cursor-pointer",
                selectedId === p.id
                  ? "border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/20"
                  : "border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:bg-neutral-50 dark:hover:bg-neutral-900"
              )}
            >
              <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                {p.name}
              </div>
              <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                {p.tagline}
              </div>
            </button>
          ))}
        </div>

        <div className="p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {pattern.name}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                {pattern.benefit}
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400 shrink-0">
              Siklus: {cyclesDone} / {pattern.recommendedCycles} ·{" "}
              {Math.floor(elapsedSeconds / 60)}:
              {String(elapsedSeconds % 60).padStart(2, "0")}
            </div>
          </div>

          {/* Breath Stage Display */}
          <div className="py-8 px-4 rounded-xl bg-neutral-50 dark:bg-neutral-900/70 border border-neutral-200/70 dark:border-neutral-800 text-center space-y-2">
            <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {isRunning ? currentPhase.label : "Siap Memulai"}
            </div>
            <div className="text-5xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
              {secondsLeft}s
            </div>
            <div className="flex items-center justify-center gap-2 pt-2 text-xs text-neutral-500 dark:text-neutral-400">
              {pattern.phases.map((ph, idx) => (
                <span
                  key={ph.label}
                  className={cn(
                    "tabular-nums",
                    idx === phaseIdx && isRunning
                      ? "font-semibold text-neutral-900 dark:text-neutral-100"
                      : ""
                  )}
                >
                  {ph.label} ({ph.seconds}d)
                  {idx < pattern.phases.length - 1 ? " ·" : ""}
                </span>
              ))}
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isRunning ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>{isRunning ? "Jeda" : "Mulai Sesi"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setPhaseIdx(0);
                  setSecondsLeft(pattern.phases[0].seconds);
                  setCyclesDone(0);
                  setElapsedSeconds(0);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            <div className="flex items-center gap-2 flex-1 sm:justify-end">
              <input
                type="text"
                value={feelingNote}
                onChange={(e) => setFeelingNote(e.target.value)}
                placeholder="Catatan perasaan setelah sesi..."
                className="px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs text-neutral-900 dark:text-neutral-100 w-full sm:w-56"
              />
              <button
                type="button"
                onClick={handleSaveSession}
                className="px-3.5 py-2 rounded-lg text-xs font-medium border border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Simpan Sesi
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Session History */}
      <div className="lg:col-span-5 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Riwayat Sesi Mindfulness
          </h3>
          <span className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {sessions.length} sesi
          </span>
        </div>

        {sessions.length === 0 ? (
          <div className="py-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
            Belum ada sesi pernapasan tersimpan. Jalankan timer di sebelah kiri lalu klik &quot;Simpan Sesi&quot;.
          </div>
        ) : (
          <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-medium text-neutral-900 dark:text-neutral-100">
                    {s.patternName}
                  </div>
                  <div className="text-neutral-500 dark:text-neutral-400 tabular-nums mt-0.5">
                    {formatWellbeingDate(s.date)} · {s.durationMinutes} mnt ·{" "}
                    {s.cyclesCompleted} siklus
                  </div>
                  {s.postSessionFeeling && (
                    <div className="text-neutral-500 dark:text-neutral-400 mt-1">
                      {s.postSessionFeeling}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteSession(s.id)}
                  aria-label="Hapus sesi"
                  className="p-1 text-neutral-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 3. EMOTIONAL WELLBEING TRENDS PANE
// ============================================================================
interface WellbeingTrendsPaneProps {
  entries: StressCheckInEntry[];
  sessions: MindfulnessSessionEntry[];
  dataMode: WellbeingDataMode;
  onSwitchToSimulation: () => void;
}

export const WellbeingTrendsPane: React.FC<WellbeingTrendsPaneProps> = ({
  entries,
  sessions,
  dataMode,
  onSwitchToSimulation,
}) => {
  const analytics = useMemo(() => {
    const totalMinutes = sessions.reduce((s, x) => s + x.durationMinutes, 0);
    const byTime: Record<StressCheckInEntry["timeOfDay"], { sum: number; count: number }> = {
      pagi: { sum: 0, count: 0 },
      siang: { sum: 0, count: 0 },
      sore: { sum: 0, count: 0 },
      malam: { sum: 0, count: 0 },
    };
    entries.forEach((e) => {
      byTime[e.timeOfDay].sum += e.stressLevel;
      byTime[e.timeOfDay].count += 1;
    });
    const avgStress =
      entries.length > 0
        ? entries.reduce((s, e) => s + e.stressLevel, 0) / entries.length
        : null;
    const avgEnergy =
      entries.length > 0
        ? entries.reduce((s, e) => s + e.energyLevel, 0) / entries.length
        : null;
    return { totalMinutes, byTime, avgStress, avgEnergy };
  }, [entries, sessions]);

  if (entries.length === 0 && sessions.length === 0) {
    return (
      <div className="p-10 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 text-center space-y-3">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          Belum cukup data untuk menampilkan tren kesehatan mental
        </h3>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
          Catat minimal satu Stress Check-In atau sesi Mindfulness agar grafik distribusi stres berdasarkan waktu dan jam latihan terhitung otomatis.
        </p>
        {dataMode === "local" && (
          <button
            type="button"
            onClick={onSwitchToSimulation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Lihat Pratinjau Simulasi</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Indeks Stres Rata-Rata
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {analytics.avgStress === null ? "—" : `${analytics.avgStress.toFixed(2)} / 5`}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Indeks Energi Rata-Rata
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {analytics.avgEnergy === null ? "—" : `${analytics.avgEnergy.toFixed(2)} / 5`}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Total Durasi Mindfulness
          </div>
          <div className="mt-1.5 text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {analytics.totalMinutes} menit
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {sessions.length} sesi selesai
          </div>
        </div>
      </div>

      {/* Stress by Time of Day */}
      <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 space-y-4">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          Rata-Rata Tingkat Stres Berdasarkan Waktu Hari
        </h3>
        <div className="space-y-3">
          {(["pagi", "siang", "sore", "malam"] as const).map((slot) => {
            const d = analytics.byTime[slot];
            const avg = d.count > 0 ? d.sum / d.count : 0;
            const pct = (avg / 5) * 100;
            return (
              <div key={slot} className="space-y-1">
                <div className="flex justify-between text-xs tabular-nums">
                  <span className="text-neutral-700 dark:text-neutral-300">
                    {TIME_LABELS[slot]} ({d.count} catatan)
                  </span>
                  <span className="font-mono text-neutral-600 dark:text-neutral-400">
                    {d.count > 0 ? `${avg.toFixed(1)} / 5` : "—"}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      avg >= 4
                        ? "bg-rose-500"
                        : avg >= 3
                          ? "bg-amber-500"
                          : "bg-emerald-600"
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
