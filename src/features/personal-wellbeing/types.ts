export type WellbeingTab =
  | "stress-checkin"
  | "mindfulness"
  | "wellbeing-trends"
  | "nutrition-log"
  | "self-care-guide";

export type WellbeingDataMode = "local" | "simulation";

export interface StressCheckInEntry {
  id: string;
  date: string;
  timeOfDay: "pagi" | "siang" | "sore" | "malam";
  stressLevel: number; // 1 (tenang) - 5 (sangat tertekan)
  energyLevel: number; // 1 (lelah) - 5 (bugar)
  primaryTrigger: string;
  copingAction: string;
  notes: string;
}

export type BreathingPatternId = "box-4444" | "calm-478" | "coherent-55";

export interface BreathingPattern {
  id: BreathingPatternId;
  name: string;
  tagline: string;
  phases: { label: string; seconds: number }[];
  recommendedCycles: number;
  benefit: string;
}

export interface MindfulnessSessionEntry {
  id: string;
  date: string;
  patternName: string;
  durationMinutes: number;
  cyclesCompleted: number;
  postSessionFeeling: string;
}

export type MealSlot = "sarapan" | "makan-siang" | "makan-malam" | "camilan";
export type MealBalanceTag = "seimbang" | "tinggi-protein" | "ringan" | "kurang-sayur";

export interface NutritionLogEntry {
  id: string;
  date: string;
  slot: MealSlot;
  mealSummary: string;
  balanceTag: MealBalanceTag;
  caloriesEst: number; // 0 if not tracked
  waterGlasses: number;
  notes: string;
}

export interface SelfCareGuideItem {
  id: string;
  window: "Pagi" | "Siang" | "Malam" | "Mingguan";
  title: string;
  durationLabel: string;
  description: string;
  focusArea: string;
}
