import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { DECISION_SCENARIOS } from "../gamesLibraryUtils";
import { DecisionScenarioOption } from "../types";

interface SimMetrics {
  cash: number;
  marketShare: number;
  morale: number;
  risk: number;
}

const INITIAL_SIM_METRICS: SimMetrics = {
  cash: 12.0,
  marketShare: 18,
  morale: 82,
  risk: 25,
};

interface DecisionLogEntry {
  round: number;
  label: string;
  cashDelta: number;
  shareDelta: number;
  moraleDelta: number;
  riskDelta: number;
}

export const DecisionSimulatorPane: React.FC = () => {
  const [round, setRound] = useState(0);
  const [metrics, setMetrics] = useState<SimMetrics>(INITIAL_SIM_METRICS);
  const [logs, setLogs] = useState<DecisionLogEntry[]>([]);
  const [isCompleted, setIsCompleted] = useState(false);

  const handleChoose = (opt: DecisionScenarioOption) => {
    const nextCash = Number((metrics.cash + opt.impact.cash).toFixed(1));
    const nextShare = Math.min(
      100,
      Math.max(0, metrics.marketShare + opt.impact.marketShare)
    );
    const nextMorale = Math.min(
      100,
      Math.max(0, metrics.morale + opt.impact.morale)
    );
    const nextRisk = Math.min(100, Math.max(0, metrics.risk + opt.impact.risk));

    setMetrics({
      cash: nextCash,
      marketShare: nextShare,
      morale: nextMorale,
      risk: nextRisk,
    });

    setLogs((prev) => [
      {
        round: round + 1,
        label: opt.label,
        cashDelta: opt.impact.cash,
        shareDelta: opt.impact.marketShare,
        moraleDelta: opt.impact.morale,
        riskDelta: opt.impact.risk,
      },
      ...prev,
    ]);

    if (round + 1 >= DECISION_SCENARIOS.length || nextCash <= 0) {
      setIsCompleted(true);
    } else {
      setRound((prev) => prev + 1);
    }
  };

  const handleReset = () => {
    setRound(0);
    setMetrics(INITIAL_SIM_METRICS);
    setLogs([]);
    setIsCompleted(false);
  };

  const currentScenario = DECISION_SCENARIOS[round];

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-6">
      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-lg border border-border bg-card">
          <p className="text-[11px] text-muted-foreground">Likuiditas Kas</p>
          <p
            className={cn(
              "mt-1 text-lg font-semibold tabular-nums",
              metrics.cash < 3
                ? "text-destructive"
                : "text-foreground"
            )}
          >
            Rp {metrics.cash.toFixed(1)} M
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Ambang aman &gt; Rp 3,0 M
          </p>
        </div>

        <div className="p-3.5 rounded-lg border border-border bg-card">
          <p className="text-[11px] text-muted-foreground">Pangsa Pasar</p>
          <p className="mt-1 text-lg font-semibold text-foreground tabular-nums">
            {metrics.marketShare}%
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Target posisi 25%
          </p>
        </div>

        <div className="p-3.5 rounded-lg border border-border bg-card">
          <p className="text-[11px] text-muted-foreground">Moral & Retensi Tim</p>
          <p className="mt-1 text-lg font-semibold text-foreground tabular-nums">
            {metrics.morale}%
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Kapasitas eksekusi internal
          </p>
        </div>

        <div className="p-3.5 rounded-lg border border-border bg-card">
          <p className="text-[11px] text-muted-foreground">Eksposur Risiko</p>
          <p
            className={cn(
              "mt-1 text-lg font-semibold tabular-nums",
              metrics.risk > 55
                ? "text-destructive"
                : "text-foreground"
            )}
          >
            {metrics.risk}%
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Batas toleransi &lt; 60%
          </p>
        </div>
      </div>

      {/* Active Scenario or Summary */}
      {!isCompleted && currentScenario ? (
        <section className="rounded-lg border border-border bg-card p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
            <div className="text-xs text-muted-foreground tabular-nums">
              <span className="font-medium text-foreground">
                Skenario {round + 1} dari {DECISION_SCENARIOS.length}
              </span>
              <span className="mx-1.5">·</span>
              <span>Simulasi Keputusan Strategis (sementara di memori)</span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Mulai Ulang
            </button>
          </div>

          <div className="space-y-1.5 max-w-3xl">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              {currentScenario.title}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {currentScenario.description}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {currentScenario.options.map((opt, idx) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => handleChoose(opt)}
                className="text-left p-4 rounded-lg border border-border bg-background hover:border-foreground hover:bg-muted/35 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Opsi {String.fromCharCode(65 + idx)}
                  </span>
                  <h3 className="text-sm font-medium text-foreground leading-snug">
                    {opt.label}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {opt.actionDescription}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-border/70 text-[11px] text-muted-foreground font-mono tabular-nums">
                  Kas {opt.impact.cash >= 0 ? "+" : ""}
                  {opt.impact.cash}M · Pangsa{" "}
                  {opt.impact.marketShare >= 0 ? "+" : ""}
                  {opt.impact.marketShare}% · Risiko{" "}
                  {opt.impact.risk >= 0 ? "+" : ""}
                  {opt.impact.risk}%
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section className="rounded-lg border border-border bg-card p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">
              Sesi Simulasi Selesai
            </h2>
            <p className="text-xs text-muted-foreground max-w-xl leading-relaxed">
              {metrics.cash <= 0
                ? "Simulasi berhenti lebih awal karena likuiditas kas habis. Evaluasi alokasi belanja modal sebelum mengulang."
                : "Seluruh skenario telah diputuskan. Tinjau keseimbangan kas akhir, pangsa pasar, moral tim, dan eksposur risiko di atas."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-foreground text-background hover:opacity-90"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Ulangi Simulasi
          </button>
        </section>
      )}

      {/* Decision Log */}
      {logs.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Riwayat Keputusan Sesi Ini
          </h3>
          <ul className="divide-y divide-border/70 rounded-lg border border-border bg-card">
            {logs.map((entry) => (
              <li
                key={entry.round}
                className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="text-muted-foreground tabular-nums mr-2">
                    Ronde {entry.round}
                  </span>
                  <span className="font-medium text-foreground">
                    {entry.label}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground tabular-nums">
                  Kas {entry.cashDelta >= 0 ? "+" : ""}
                  {entry.cashDelta}M · Pangsa {entry.shareDelta >= 0 ? "+" : ""}
                  {entry.shareDelta}% · Moral {entry.moraleDelta >= 0 ? "+" : ""}
                  {entry.moraleDelta}% · Risiko {entry.riskDelta >= 0 ? "+" : ""}
                  {entry.riskDelta}%
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
