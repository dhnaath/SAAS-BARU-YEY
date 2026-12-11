import type {
  BreathingPattern,
  MindfulnessSessionEntry,
  NutritionLogEntry,
  SelfCareGuideItem,
  StressCheckInEntry,
} from "./types";

// Public reference breathing protocols (AGENTS.md §3: presets/guides retained)
export const BREATHING_PATTERNS: BreathingPattern[] = [
  {
    id: "box-4444",
    name: "Box Breathing (4-4-4-4)",
    tagline: "Stabilisasi fokus dan penurunan ketegangan cepat",
    phases: [
      { label: "Tarik Napas", seconds: 4 },
      { label: "Tahan", seconds: 4 },
      { label: "Hembuskan", seconds: 4 },
      { label: "Tahan Kosong", seconds: 4 },
    ],
    recommendedCycles: 4,
    benefit: "Cocok sebelum rapat penting, pengambilan keputusan, atau saat beban kerja memuncak.",
  },
  {
    id: "calm-478",
    name: "Relaksasi 4-7-8",
    tagline: "Aktivasi respons parasimpatis untuk ketenangan malam",
    phases: [
      { label: "Tarik Napas", seconds: 4 },
      { label: "Tahan", seconds: 7 },
      { label: "Hembuskan Perlahan", seconds: 8 },
    ],
    recommendedCycles: 4,
    benefit: "Membantu menurunkan detak jantung dan menyiapkan tubuh menjelang waktu tidur.",
  },
  {
    id: "coherent-55",
    name: "Coherent Breathing (5-5)",
    tagline: "Ritme pernapasan seimbang 6 tarikan per menit",
    phases: [
      { label: "Tarik Napas Stabil", seconds: 5 },
      { label: "Hembuskan Stabil", seconds: 5 },
    ],
    recommendedCycles: 6,
    benefit: "Menjaga kestabilan energi dan kejernihan pikiran di tengah jeda kerja siang hari.",
  },
];

// Public reference Self-Care Routine Guide (AGENTS.md §3)
export const SELF_CARE_GUIDE_CATALOG: SelfCareGuideItem[] = [
  {
    id: "sc-morning-light",
    window: "Pagi",
    title: "Hidrasi & Paparan Cahaya Pagi",
    durationLabel: "10 menit",
    focusArea: "Ritme Sirkadian",
    description:
      "Minum 1–2 gelas air putih segera setelah bangun dan dapatkan cahaya alami di luar ruangan sebelum membuka layar kerja.",
  },
  {
    id: "sc-morning-skin",
    window: "Pagi",
    title: "Perawatan Dasar Kulit & Tabir Surya",
    durationLabel: "5 menit",
    focusArea: "Perawatan Fisik",
    description:
      "Bersihkan wajah dengan lembut, gunakan pelembap sesuai jenis kulit, dan aplikasikan tabir surya SPF 30+ saat beraktivitas siang.",
  },
  {
    id: "sc-midday-reset",
    window: "Siang",
    title: "Jeda Layar & Peregangan Leher-Bahu",
    durationLabel: "5 menit",
    focusArea: "Ergonomi & Fokus",
    description:
      "Terapkan aturan 20-20-20 untuk mata, berdiri sejenak dari meja kerja, dan lakukan peregangan ringan agar ketegangan otot tidak menumpuk.",
  },
  {
    id: "sc-midday-meal",
    window: "Siang",
    title: "Makan Siang Penuh Kesadaran (Mindful Eating)",
    durationLabel: "25 menit",
    focusArea: "Nutrisi",
    description:
      "Makan tanpa menatap layar kerja, perhatikan komposisi protein, serat sayur, dan karbohidrat kompleks agar energi sore tetap stabil.",
  },
  {
    id: "sc-evening-winddown",
    window: "Malam",
    title: "Transisi Bebas Layar Sebelum Tidur",
    durationLabel: "30 menit",
    focusArea: "Kualitas Tidur",
    description:
      "Redupkan pencahayaan ruangan, matikan notifikasi kerja, dan ganti guliran media sosial dengan bacaan ringan atau pernapasan 4-7-8.",
  },
  {
    id: "sc-evening-journal",
    window: "Malam",
    title: "Pelepasan Beban Pikiran (Brain Dump)",
    durationLabel: "5 menit",
    focusArea: "Kesehatan Mental",
    description:
      "Tuliskan 3 hal yang masih mengganjal beserta langkah kecilnya untuk esok hari agar pikiran tidak berputar saat tidur.",
  },
  {
    id: "sc-weekly-nature",
    window: "Mingguan",
    title: "Waktu Pemulihan Tanpa Agenda Produktivitas",
    durationLabel: "60–90 menit",
    focusArea: "Ketahanan Emosi",
    description:
      "Sisihkan sesi akhir pekan untuk berjalan santai di ruang terbuka, hobi tanpa target, atau berkumpul dengan orang terdekat.",
  },
  {
    id: "sc-weekly-prep",
    window: "Mingguan",
    title: "Audit Tidur, Nutrisi, & Bahan Makanan Sehat",
    durationLabel: "30 menit",
    focusArea: "Perencanaan Diri",
    description:
      "Tinjau pola tidur minggu lalu dan siapkan stok buah, sayur, atau camilan bernutrisi untuk pekan berikutnya.",
  },
];

export function createWellbeingId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function formatWellbeingDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Ephemeral in-memory simulation bundle (never persisted)
export interface WellbeingSimulationBundle {
  stressCheckIns: StressCheckInEntry[];
  mindfulnessSessions: MindfulnessSessionEntry[];
  nutritionLogs: NutritionLogEntry[];
  completedSelfCareIds: string[];
}

export function createWellbeingSimulationBundle(): WellbeingSimulationBundle {
  return {
    stressCheckIns: [
      {
        id: "sim-str-1",
        date: "2026-03-10",
        timeOfDay: "sore",
        stressLevel: 4,
        energyLevel: 2,
        primaryTrigger: "Tumpukan tenggat proyek & rapat beruntun",
        copingAction: "Jeda jalan kaki 10 menit + Box Breathing 4 siklus",
        notes: "Ketegangan bahu berkurang setelah memotong daftar prioritas menjadi 2 tugas inti.",
      },
      {
        id: "sim-str-2",
        date: "2026-03-09",
        timeOfDay: "pagi",
        stressLevel: 2,
        energyLevel: 4,
        primaryTrigger: "Rutinitas normal",
        copingAction: "Sarapan tenang & blok fokus 90 menit",
        notes: "Tidur 7,5 jam membuat konsentrasi pagi jauh lebih stabil.",
      },
      {
        id: "sim-str-3",
        date: "2026-03-08",
        timeOfDay: "malam",
        stressLevel: 3,
        energyLevel: 3,
        primaryTrigger: "Kelelahan layar di akhir hari",
        copingAction: "Relaksasi 4-7-8 sebelum tidur",
        notes: "Perlu menjaga batas berhenti kerja maksimal pukul 19.00.",
      },
    ],
    mindfulnessSessions: [
      {
        id: "sim-mnd-1",
        date: "2026-03-10",
        patternName: "Box Breathing (4-4-4-4)",
        durationMinutes: 4,
        cyclesCompleted: 4,
        postSessionFeeling: "Lebih tenang dan napas lebih teratur",
      },
      {
        id: "sim-mnd-2",
        date: "2026-03-08",
        patternName: "Relaksasi 4-7-8",
        durationMinutes: 5,
        cyclesCompleted: 4,
        postSessionFeeling: "Siap istirahat malam tanpa gelisah",
      },
    ],
    nutritionLogs: [
      {
        id: "sim-nut-1",
        date: "2026-03-10",
        slot: "sarapan",
        mealSummary: "Oatmeal pisang, telur rebus 2 butir, teh tawar hangat",
        balanceTag: "seimbang",
        caloriesEst: 460,
        waterGlasses: 2,
        notes: "Kenyang stabil sampai menjelang siang.",
      },
      {
        id: "sim-nut-2",
        date: "2026-03-10",
        slot: "makan-siang",
        mealSummary: "Nasi merah, ayam panggang, tumis buncis wortel, tempe",
        balanceTag: "tinggi-protein",
        caloriesEst: 620,
        waterGlasses: 3,
        notes: "Makan tenang jauh dari laptop.",
      },
    ],
    completedSelfCareIds: ["sc-morning-light", "sc-midday-reset"],
  };
}
