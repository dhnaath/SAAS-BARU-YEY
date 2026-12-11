import type {
  PartnershipCapitalEntry,
  ProfitSharingRecord,
  RibaExposureItem,
  ShariaScreeningEntry,
  SocialContributionRecord,
  TakafulContributionEntry,
  UserWealthAssetItem,
  WaqfImpactProgram,
  ZakatClassificationGuideItem,
} from "./types";

// ============================================================================
// Public Reference Catalog: Zakat Wealth Classification Guide (AGENTS.md §3)
// ============================================================================
export const ZAKAT_CLASSIFICATION_GUIDE: ZakatClassificationGuideItem[] = [
  {
    id: "zc-cash",
    category: "Kas & Likuiditas",
    assetName: "Uang Tunai, Tabungan, & Deposito Syariah",
    ruleStatus: "wajib-zakat",
    rateLabel: "2,5% per tahun",
    haulRequired: true,
    fiqhBasis: "Qiyas kepada emas/perak (al-naqdain) dan Fatwa MUI No. 3/2003",
    practicalNote:
      "Dihitung saldo bersih pada tanggal jatuh tempo haul setelah dikurangi kebutuhan pokok dan utang jatuh tempo.",
  },
  {
    id: "zc-gold",
    category: "Logam Mulia",
    assetName: "Emas Batangan, Dinar, & Perak Simpanan",
    ruleStatus: "wajib-zakat",
    rateLabel: "2,5% (Nisab 85 gr emas)",
    haulRequired: true,
    fiqhBasis: "QS. At-Taubah: 34 dan Hadis Riwayat Abu Dawud (nisab 20 dinar / 85 gr emas)",
    practicalNote:
      "Perhiasan emas yang dipakai wajar menurut mayoritas ulama (Syafi'i, Maliki, Hanbali) tidak dizakati, kecuali disimpan sebagai investasi.",
  },
  {
    id: "zc-stocks",
    category: "Instrumen Investasi",
    assetName: "Saham Syariah, Reksa Dana Syariah, & Sukuk",
    ruleStatus: "wajib-zakat",
    rateLabel: "2,5% dari nilai pasar / porsi aset lancar",
    haulRequired: true,
    fiqhBasis: "Keputusan Muktamar Internasional Zakat I (Kuwait 1984) & BAZNAS",
    practicalNote:
      "Untuk saham trading (niat diperjualbelikan), zakat 2,5% dari seluruh nilai pasar. Untuk investasi jangka panjang, dapat merujuk rasio aset lancar perusahaan atau 2,5% dari nilai pasar sesuai panduan BAZNAS.",
  },
  {
    id: "zc-receivables",
    category: "Piutang",
    assetName: "Piutang Lancar (Diharapkan Kembali / Dayn Qawi)",
    ruleStatus: "wajib-zakat",
    rateLabel: "2,5% per haul",
    haulRequired: true,
    fiqhBasis: "Fikih Zakat Yusuf al-Qaradawi (pembagian piutang kuat vs lemah)",
    practicalNote:
      "Piutang macet atau sulit tertagih (dayn dha'if) tidak wajib dizakati sampai benar-benar diterima kembali.",
  },
  {
    id: "zc-trade-inventory",
    category: "Aset Usaha",
    assetName: "Persediaan Barang Dagangan ('Urudh al-Tijarah)",
    ruleStatus: "wajib-zakat",
    rateLabel: "2,5% dari nilai jual pasar saat haul",
    haulRequired: true,
    fiqhBasis: "Hadis Samurah bin Jundub (HR. Abu Dawud) & PSAK 109 / BAZNAS",
    practicalNote:
      "Mencakup stok barang siap jual dan bahan baku dagang; tidak mencakup mesin produksi atau gedung kantor tetap.",
  },
  {
    id: "zc-rental-property",
    category: "Properti Produktif",
    assetName: "Properti Sewa / Aset Mustaghallat",
    ruleStatus: "wajib-jika-produktif",
    rateLabel: "2,5% hasil sewa bersih (atau 5%–10% qiyas pertanian)",
    haulRequired: true,
    fiqhBasis: "Ijtihad ulama kontemporer (al-Qaradawi, Abu Zahrah) tentang Mustaghallat",
    practicalNote:
      "Bukan nilai fisik bangunannya yang dizakati, melainkan pendapatan sewa bersih yang terkumpul hingga mencapai nisab dan haul (atau saat diterima).",
  },
  {
    id: "zc-personal-home",
    category: "Aset Konsumsi Pribadi",
    assetName: "Rumah Tinggal, Kendaraan Harian, & Perabotan",
    ruleStatus: "tidak-wajib",
    rateLabel: "0% (Dikecualikan)",
    haulRequired: false,
    fiqhBasis: "Hadis: 'Tidak ada kewajiban zakat bagi seorang muslim atas budak dan kudanya' (HR. Bukhari-Muslim)",
    practicalNote:
      "Seluruh aset yang digunakan untuk kebutuhan tempat tinggal, mobilitas harian, dan alat kerja utama bebas dari zakat maal.",
  },
  {
    id: "zc-short-debt",
    category: "Kewajiban Lancar",
    assetName: "Utang Jatuh Tempo Jangka Pendek (Cicilan Tahun Berjalan)",
    ruleStatus: "pengurang-utang",
    rateLabel: "Pengurang basis harta zakat",
    haulRequired: false,
    fiqhBasis: "Jumhur ulama (Hanafi, Maliki, Hanbali) & Fatwa BAZNAS tentang pengurangan utang jatuh tempo",
    practicalNote:
      "Hanya porsi utang yang jatuh tempo pada periode berjalan (maksimal 12 bulan ke depan) yang dikurangkan dari total harta wajib zakat.",
  },
];

// ============================================================================
// Formatting & ID Helpers
// ============================================================================
export function createRecordId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function nextRecordCode(prefix: string, count: number): string {
  return `${prefix}-${String(count + 1).padStart(3, "0")}`;
}

export function formatIdr(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  return `${sign}Rp ${new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(Math.round(abs))}`;
}

export function formatShortDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ============================================================================
// Ephemeral In-Memory Simulation Bundle (Never Persisted to Local Storage)
// ============================================================================
export interface ShariaRecordsSimulationBundle {
  socialContributions: SocialContributionRecord[];
  waqfPrograms: WaqfImpactProgram[];
  profitSharings: ProfitSharingRecord[];
  partnerships: PartnershipCapitalEntry[];
  takafulContributions: TakafulContributionEntry[];
  wealthAssets: UserWealthAssetItem[];
  goldPricePerGramIdr: number;
  screenings: ShariaScreeningEntry[];
  ribaExposures: RibaExposureItem[];
}

export function createShariaRecordsSimulationBundle(): ShariaRecordsSimulationBundle {
  return {
    socialContributions: [
      {
        id: "sim-soc-1",
        code: "SOC-001",
        date: "2026-03-04",
        contractKind: "tabarru",
        recipient: "Komunitas Dhuafa Kelurahan Cikini",
        purpose: "Bantuan paket pangan dan operasional klinik komunitas",
        amountIdr: 4500000,
        channel: "Transfer Bank Syariah",
        verified: true,
        notes: "Disertai tanda terima penyaluran dan rekap penerima manfaat.",
      },
      {
        id: "sim-soc-2",
        code: "SOC-002",
        date: "2026-02-19",
        contractKind: "qardh",
        recipient: "Koperasi UMKM Jahit Mandiri",
        purpose: "Pinjaman kebajikan 0% riba untuk pengadaan 2 mesin jahit",
        amountIdr: 6000000,
        channel: "Akad Qardh Tertulis",
        verified: true,
        notes: "Pengembalian pokok dicicil 12 bulan tanpa tambahan bunga/denda.",
      },
      {
        id: "sim-soc-3",
        code: "SOC-003",
        date: "2026-01-28",
        contractKind: "hibah",
        recipient: "Beasiswa Pendidikan Keluarga",
        purpose: "Hibah uang kuliah semester genap",
        amountIdr: 3500000,
        channel: "Transfer Langsung",
        verified: true,
        notes: "Ijab qabul hibah terdokumentasi tanpa syarat imbal balik.",
      },
    ],
    waqfPrograms: [
      {
        id: "sim-wqf-1",
        code: "WQF-001",
        programName: "Wakaf Uang Produktif Klinik Ibu & Anak",
        nazhir: "Nazhir Wakaf Amanah Nusantara (Terdaftar BWI)",
        category: "wakaf-uang",
        principalIdr: 150000000,
        distributedSurplusIdr: 11250000,
        beneficiariesCount: 340,
        sector: "Kesehatan",
        lastAuditDate: "2026-02-15",
        notes: "Pokok wakaf ditempatkan pada sukuk ritel negara syariah; imbal hasil membiayai layanan pemeriksaan gratis.",
      },
      {
        id: "sim-wqf-2",
        code: "WQF-002",
        programName: "Wakaf Sumur Air Bersih & Irigasi Desa",
        nazhir: "Yayasan Wakaf Tani Sejahtera",
        category: "wakaf-sosial",
        principalIdr: 85000000,
        distributedSurplusIdr: 6400000,
        beneficiariesCount: 520,
        sector: "Air Bersih & Pertanian",
        lastAuditDate: "2026-01-20",
        notes: "Fasilitas dikelola komite desa dengan cadangan pemeliharaan dari hasil panen bersama.",
      },
    ],
    profitSharings: [
      {
        id: "sim-mud-1",
        code: "MUD-001",
        period: "Q1 2026",
        ventureName: "Kemitraan Pengolahan Kopi Gayo",
        shahibulMaal: "Keluarga Besar Al-Falah",
        mudharib: "CV Kopi Nusantara Berkah",
        netProfitLossIdr: 42000000,
        shahibulNisbahPct: 40,
        status: "dibagikan",
        distributionDate: "2026-03-31",
        notes: "Laporan laba rugi berbasis arus kas riil telah diaudit bersama sebelum distribusi.",
      },
      {
        id: "sim-mud-2",
        code: "MUD-002",
        period: "Q4 2025",
        ventureName: "Distribusi Bahan Pangan Halal",
        shahibulMaal: "Koperasi Syariah Mandiri",
        mudharib: "PT Pangan Amanah",
        netProfitLossIdr: -8500000,
        shahibulNisbahPct: 45,
        status: "ditahan-audit",
        distributionDate: "2026-01-12",
        notes: "Kerugian non-kelalaian akibat gangguan pasokan; ditanggung modal sesuai kaidah mudharabah sambil verifikasi bukti.",
      },
    ],
    partnerships: [
      {
        id: "sim-mus-1",
        code: "MUS-001",
        partnershipName: "Kepemilikan Ruko Usaha (MMQ)",
        scheme: "musyarakah-mutanaqisah",
        partnerAName: "Pihak Mitra Pengelola",
        partnerACapitalIdr: 320000000,
        partnerBName: "Pemodal Syariah Bersama",
        partnerBCapitalIdr: 480000000,
        targetBuyoutIdr: 800000000,
        startDate: "2024-06-01",
        notes: "Porsi kepemilikan Mitra Pengelola bertambah bertahap setiap kuartal melalui pembelian porsi unit.",
      },
      {
        id: "sim-mus-2",
        code: "MUS-002",
        partnershipName: "Syirkah Inan Studio Desain Kemasan",
        scheme: "syirkah-inan",
        partnerAName: "Mitra Operasional",
        partnerACapitalIdr: 90000000,
        partnerBName: "Mitra Strategis",
        partnerBCapitalIdr: 60000000,
        targetBuyoutIdr: 0,
        startDate: "2025-09-01",
        notes: "Bagi hasil disepakati 65:35 sedangkan risiko kerugian tetap mengikuti proporsi modal (60:40).",
      },
    ],
    takafulContributions: [
      {
        id: "sim-tak-1",
        code: "TAK-001",
        policyName: "Takaful Kesehatan Keluarga Berkah",
        operator: "Asuransi Takaful Syariah Indonesia",
        date: "2026-03-01",
        totalContributionIdr: 1200000,
        tabarruPoolIdr: 840000,
        ujrahFeeIdr: 360000,
        investmentPoolIdr: 0,
        claimStatus: "aktif-tanpa-klaim",
        notes: "Akad Wakalah bil Ujrah dengan alokasi dana tabarru' 70%.",
      },
      {
        id: "sim-tak-2",
        code: "TAK-002",
        policyName: "Takaful Pendidikan & Proteksi Jiwa",
        operator: "Unit Usaha Syariah Amanah",
        date: "2026-02-01",
        totalContributionIdr: 1500000,
        tabarruPoolIdr: 450000,
        ujrahFeeIdr: 300000,
        investmentPoolIdr: 750000,
        claimStatus: "surplus-dibagikan",
        notes: "Surplus underwriting tahun sebelumnya dialokasikan kembali ke dana tabarru' dan peserta.",
      },
    ],
    wealthAssets: [
      {
        id: "sim-wlt-1",
        name: "Tabungan Wadiah Bank Syariah",
        guideCategoryId: "zc-cash",
        classification: "wajib-zakat",
        valueIdr: 95000000,
        notes: "Sudah melewati haul 1 tahun hijriyah.",
      },
      {
        id: "sim-wlt-2",
        name: "Emas Batangan 35 Gram",
        guideCategoryId: "zc-gold",
        classification: "wajib-zakat",
        valueIdr: 52500000,
        notes: "Disimpan sebagai dana lindung nilai.",
      },
      {
        id: "sim-wlt-3",
        name: "Cicilan Kewajiban Jatuh Tempo 12 Bulan",
        guideCategoryId: "zc-short-debt",
        classification: "pengurang-utang",
        valueIdr: 18000000,
        notes: "Kewajiban pokok jatuh tempo tahun berjalan.",
      },
    ],
    goldPricePerGramIdr: 1500000,
    screenings: [
      {
        id: "sim-scr-1",
        code: "DES-001",
        ticker: "TLKM",
        issuerName: "PT Telkom Indonesia (Persero) Tbk",
        sector: "Telekomunikasi",
        screenDate: "2026-03-10",
        totalAssetsIdr: 287000000000000,
        interestDebtIdr: 68500000000000,
        totalRevenueIdr: 149000000000000,
        nonHalalRevenueIdr: 1900000000000,
        coreBusinessHalal: true,
        notes: "Simulasi parameter rasio utang berbasis bunga (23,9%) dan pendapatan non-halal (1,3%).",
      },
      {
        id: "sim-scr-2",
        code: "DES-002",
        ticker: "SIMX",
        issuerName: "PT Contoh Emiten Leverage Tinggi Tbk",
        sector: "Manufaktur",
        screenDate: "2026-02-22",
        totalAssetsIdr: 10000000000000,
        interestDebtIdr: 5100000000000,
        totalRevenueIdr: 4200000000000,
        nonHalalRevenueIdr: 210000000000,
        coreBusinessHalal: true,
        notes: "Rasio utang berbunga melampaui ambang batas 45% (51,0%); perlu evaluasi ulang.",
      },
    ],
    ribaExposures: [
      {
        id: "sim-rib-1",
        code: "RIB-001",
        facilityName: "Bunga Rekening Giro Konvensional Operasional",
        institution: "Bank Konvensional X",
        ribaCategory: "riba-qardh",
        principalIdr: 0,
        interestOrPenaltyIdr: 640000,
        cleansingAllocatedIdr: 640000,
        status: "bersih-selesai",
        targetExitDate: "2026-03-15",
        mitigationPlan: "Seluruh jasa giro telah dipisahkan dan disalurkan ke dana kebajikan non-zakat; rekening dalam proses migrasi ke bank syariah.",
      },
      {
        id: "sim-rib-2",
        code: "RIB-002",
        facilityName: "Fasilitas Kredit Modal Kerja Berbunga",
        institution: "Lembaga Keuangan Y",
        ribaCategory: "riba-nasiah",
        principalIdr: 75000000,
        interestOrPenaltyIdr: 4200000,
        cleansingAllocatedIdr: 0,
        status: "rencana-hijrah",
        targetExitDate: "2026-09-30",
        mitigationPlan: "Menyiapkan pelunasan dipercepat dan restrukturisasi menggunakan akad Murabahah/Musyarakah.",
      },
    ],
  };
}
