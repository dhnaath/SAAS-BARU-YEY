import {
  AuditStage,
  ComplianceObligation,
  ComplianceStatus,
  FatwaReferenceItem,
  RiskLevel,
  ShariaAuditItem,
  ShariaRiskItem,
  ShariaStandardItem,
  StandardsUpdateAlert,
} from "./types";

export const AUDIT_STAGES: AuditStage[] = [
  "Direncanakan",
  "Pemeriksaan",
  "Tindak Lanjut",
  "Selesai",
];

export const COMPLIANCE_STATUSES: ComplianceStatus[] = [
  "Terpenuhi",
  "Dalam Tinjauan",
  "Perlu Perbaikan",
  "Belum Dinilai",
];

export const COMPLIANCE_STATUS_TONE: Record<ComplianceStatus, string> = {
  Terpenuhi: "text-emerald-700 dark:text-emerald-400",
  "Dalam Tinjauan": "text-sky-700 dark:text-sky-400",
  "Perlu Perbaikan": "text-rose-700 dark:text-rose-400",
  "Belum Dinilai": "text-neutral-500 dark:text-neutral-400",
};

export const RISK_LEVELS: RiskLevel[] = ["Tinggi", "Sedang", "Rendah"];

export const RISK_LEVEL_TONE: Record<RiskLevel, string> = {
  Tinggi: "text-rose-700 dark:text-rose-400",
  Sedang: "text-amber-700 dark:text-amber-400",
  Rendah: "text-emerald-700 dark:text-emerald-400",
};

/**
 * Public scholarly / regulatory reference catalog (AGENTS.md §3).
 * Always verify final text against official DSN-MUI / OJK / AAOIFI publications.
 */
export const FATWA_RULING_CATALOG: FatwaReferenceItem[] = [
  {
    id: "fatwa-004",
    number: "04/DSN-MUI/IV/2000",
    authority: "DSN-MUI",
    year: "2000",
    title: "Murabahah",
    topic: "Jual Beli & Margin",
    status: "Berlaku",
    summary:
      "Mengatur ketentuan jual beli dengan penegasan harga perolehan dan margin keuntungan yang disepakati bersama secara transparan.",
    keyPoints: [
      "Barang harus sah dimiliki penjual secara prinsip sebelum dijual kepada pembeli.",
      "Harga pokok perolehan dan besaran margin wajib diungkapkan secara jujur.",
      "Harga yang telah disepakati tidak boleh berubah karena perubahan suku bunga pasar.",
    ],
  },
  {
    id: "fatwa-007",
    number: "07/DSN-MUI/IV/2000",
    authority: "DSN-MUI",
    year: "2000",
    title: "Pembiayaan Mudharabah (Qiradh)",
    topic: "Bagi Hasil",
    status: "Berlaku",
    summary:
      "Pedoman kemitraan modal penuh oleh shahibul maal dan pengelolaan usaha oleh mudharib dengan pembagian laba berdasarkan nisbah.",
    keyPoints: [
      "Nisbah bagi hasil dinyatakan dalam persentase laba, bukan nominal tetap atas modal.",
      "Kerugian finansial ditanggung penyedia modal selama bukan akibat kelalaian pengelola.",
    ],
  },
  {
    id: "fatwa-008",
    number: "08/DSN-MUI/IV/2000",
    authority: "DSN-MUI",
    year: "2000",
    title: "Pembiayaan Musyarakah",
    topic: "Kemitraan Ekuitas",
    status: "Berlaku",
    summary:
      "Mengatur kerja sama dua pihak atau lebih yang sama-sama menyertakan modal dan berbagi keuntungan serta risiko kerugian proporsional.",
    keyPoints: [
      "Keuntungan dibagi berdasarkan nisbah yang disepakati, sedangkan kerugian proporsional terhadap porsi modal.",
      "Objek usaha dan tata kelola operasional harus jelas serta bebas unsur haram.",
    ],
  },
  {
    id: "fatwa-009",
    number: "09/DSN-MUI/IV/2000",
    authority: "DSN-MUI",
    year: "2000",
    title: "Pembiayaan Ijarah",
    topic: "Sewa Manfaat",
    status: "Berlaku",
    summary:
      "Ketentuan pemindahan hak guna (manfaat) atas suatu barang atau jasa dalam jangka waktu tertentu dengan pembayaran ujrah (sewa).",
    keyPoints: [
      "Manfaat objek sewa harus dapat dinilai, diserahkan, dan digunakan secara sah.",
      "Pemeliharaan pokok aset menjadi kewajiban pemilik aset kecuali disepakati lain sesuai 'urf.",
    ],
  },
  {
    id: "fatwa-019",
    number: "19/DSN-MUI/IV/2001",
    authority: "DSN-MUI",
    year: "2001",
    title: "Al-Qardh",
    topic: "Pinjaman Kebajikan",
    status: "Berlaku",
    summary:
      "Pinjaman dana kebajikan di mana peminjam wajib mengembalikan pokok pinjaman tanpa tambahan bunga yang disyaratkan.",
    keyPoints: [
      "Tidak boleh ada syarat tambahan manfaat atas pokok pinjaman.",
      "Biaya administrasi hanya sebatas biaya riil yang wajar dan transparan.",
    ],
  },
  {
    id: "fatwa-021",
    number: "21/DSN-MUI/X/2001",
    authority: "DSN-MUI",
    year: "2001",
    title: "Pedoman Umum Asuransi Syariah",
    topic: "Takaful & Proteksi",
    status: "Berlaku",
    summary:
      "Kerangka operasional proteksi berbasis tolong-menolong (ta'awun) melalui pengumpulan dana tabarru' dan pemisahan rekening pengelola.",
    keyPoints: [
      "Dana tabarru' milik kolektif peserta harus dipisahkan dari dana operasional pengelola.",
      "Investasi dana peserta wajib ditempatkan pada instrumen yang sesuai prinsip syariah.",
    ],
  },
  {
    id: "fatwa-080",
    number: "80/DSN-MUI/III/2011",
    authority: "DSN-MUI",
    year: "2011",
    title: "Penerapan Prinsip Syariah dalam Mekanisme Perdagangan Efek",
    topic: "Pasar Modal Syariah",
    status: "Berlaku",
    summary:
      "Mengatur mekanisme transaksi efek bersifat ekuitas di pasar reguler bursa efek agar bebas riba, gharar, maysir, najasy, dan short selling.",
    keyPoints: [
      "Melarang transaksi spekulatif tanpa kepemilikan efek (short selling) dan margin trading berbunga.",
      "Mensyaratkan seleksi efek berdasarkan kriteria rasio keuangan syariah.",
    ],
  },
  {
    id: "fatwa-123",
    number: "123/DSN-MUI/XI/2018",
    authority: "DSN-MUI",
    year: "2018",
    title: "Penggunaan Dana yang Tidak Boleh Diakui Sebagai Pendapatan",
    topic: "Cleansing & Dana Non-Halal",
    status: "Berlaku",
    summary:
      "Pedoman pemisahan dan penyaluran dana non-halal (seperti bunga bank konvensional yang tak terhindarkan) untuk kemaslahatan umum.",
    keyPoints: [
      "Dana non-halal tidak boleh diakui sebagai pendapatan usaha atau pemenuhan kewajiban zakat.",
      "Disalurkan untuk kepentingan sosial/umum yang tidak mendatangkan keuntungan komersial bagi pemilik dana.",
    ],
  },
];

export const SHARIA_STANDARDS_CATALOG: ShariaStandardItem[] = [
  {
    id: "std-aaoifi-08",
    code: "AAOIFI SS No. 8",
    issuer: "AAOIFI",
    year: "2015",
    title: "Murabahah",
    domain: "Akad Komersial",
    status: "Aktif",
    scopeSummary:
      "Standar internasional untuk penguasaan barang, pengungkapan harga perolehan, janji mengikat (wa'd), dan jaminan pada Murabahah.",
  },
  {
    id: "std-aaoifi-12",
    code: "AAOIFI SS No. 12",
    issuer: "AAOIFI",
    year: "2015",
    title: "Sharikah (Musharakah) & Modern Corporations",
    domain: "Ekuitas & Kemitraan",
    status: "Aktif",
    scopeSummary:
      "Kerangka syirkah modern, proporsi modal, pengelolaan bersama, dan Musyarakah Mutanaqisah.",
  },
  {
    id: "std-aaoifi-21",
    code: "AAOIFI SS No. 21",
    issuer: "AAOIFI",
    year: "2015",
    title: "Financial Paper (Shares and Bonds)",
    domain: "Investasi & Skrining",
    status: "Aktif",
    scopeSummary:
      "Parameter skrining saham syariah termasuk ambang batas utang berbasis bunga, kas berbunga, dan pemurnian pendapatan non-halal.",
  },
  {
    id: "std-aaoifi-gs1",
    code: "AAOIFI GS No. 1",
    issuer: "AAOIFI",
    year: "2018",
    title: "Shari'ah Supervisory Board: Appointment, Composition and Report",
    domain: "Tata Kelola & Audit",
    status: "Aktif",
    scopeSummary:
      "Standar independensi, komposisi, mandat pengawasan, dan pelaporan tahunan Dewan Pengawas Syariah (DPS).",
  },
  {
    id: "std-psak-101",
    code: "PSAK 401 (eks 101)",
    issuer: "PSAK Syariah",
    year: "2024",
    title: "Penyajian Laporan Keuangan Syariah",
    domain: "Pelaporan Keuangan",
    status: "Aktif",
    scopeSummary:
      "Menetapkan komponen laporan keuangan entitas syariah termasuk Laporan Sumber dan Penggunaan Dana Zakat serta Dana Kebajikan.",
  },
  {
    id: "std-psak-109",
    code: "PSAK 409 (eks 109)",
    issuer: "PSAK Syariah",
    year: "2024",
    title: "Akuntansi Zakat dan Infak/Sedekah",
    domain: "Keuangan Sosial",
    status: "Aktif",
    scopeSummary:
      "Pengakuan, pengukuran, penyajian, dan pengungkapan pengelolaan dana zakat, infak, dan sedekah bagi entitas amil.",
  },
  {
    id: "std-pojk-des",
    code: "POJK No. 35/POJK.04/2017",
    issuer: "OJK Syariah",
    year: "2017",
    title: "Kriteria dan Penerbitan Daftar Efek Syariah (DES)",
    domain: "Pasar Modal Syariah",
    status: "Aktif",
    scopeSummary:
      "Kriteria skrining efek syariah di Indonesia: total utang berbasis bunga vs total aset ≤ 45% dan pendapatan non-halal vs total pendapatan ≤ 10%.",
  },
  {
    id: "std-pojk-gcb",
    code: "POJK No. 2/2024",
    issuer: "OJK Syariah",
    year: "2024",
    title: "Penerapan Tata Kelola Syariah bagi Bank Umum Syariah & UUS",
    domain: "Tata Kelola & Audit",
    status: "Rujukan Teknis",
    scopeSummary:
      "Rujukan praktik tata kelola fungsi kepatuhan syariah, audit internal syariah, manajemen risiko syariah, dan peran DPS.",
  },
];

export function createGovId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function nextGovCode(prefix: string, codes: string[]): string {
  let max = 0;
  for (const c of codes) {
    const m = c.match(/(\d+)$/);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > max) max = n;
    }
  }
  return `${prefix}-${String(max + 1).padStart(3, "0")}`;
}

export function formatGovDate(isoOrDate: string): string {
  if (!isoOrDate) return "—";
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

/**
 * Ephemeral in-memory simulation bundle for T01/T03/T04 visual review.
 * NEVER written to localStorage / workspaceStorage (AGENTS.md §1).
 */
export function createGovernanceSimulationBundle(): {
  audits: ShariaAuditItem[];
  obligations: ComplianceObligation[];
  risks: ShariaRiskItem[];
  alerts: StandardsUpdateAlert[];
} {
  return {
    audits: [
      {
        id: "sim_aud_1",
        code: "AUD-001",
        title: "Tinjauan Klausul Kontrak Vendor & Pembayaran Termin",
        scope: "Pengadaan & Legal",
        stage: "Pemeriksaan",
        auditor: "Tim Kepatuhan Internal",
        dueDate: "2026-12-20",
        standardRef: "04/DSN-MUI/IV/2000 · AAOIFI SS No. 8",
        findings:
          "Memastikan tidak ada klausul denda bunga otomatis atas keterlambatan pembayaran dan spesifikasi serah terima jelas.",
        updatedAt: "2026-12-06T10:00:00.000Z",
      },
      {
        id: "sim_aud_2",
        code: "AUD-002",
        title: "Rekonsiliasi Pemisahan Dana Non-Halal (Cleansing) Q4",
        scope: "Keuangan & Kas",
        stage: "Tindak Lanjut",
        auditor: "Akuntansi & Keuangan",
        dueDate: "2026-12-15",
        standardRef: "123/DSN-MUI/XI/2018 · PSAK 401",
        findings:
          "Ditemukan jasa giro rekening operasional lama yang perlu dipisahkan ke pos dana kebajikan sebelum tutup buku.",
        updatedAt: "2026-12-07T08:45:00.000Z",
      },
      {
        id: "sim_aud_3",
        code: "AUD-003",
        title: "Verifikasi Skrining Portofolio Kas & Reksa Dana Syariah",
        scope: "Investasi & Treasury",
        stage: "Selesai",
        auditor: "Treasury",
        dueDate: "2026-12-01",
        standardRef: "POJK No. 35/POJK.04/2017",
        findings:
          "Seluruh penempatan dana masuk dalam Daftar Efek Syariah (DES) periode terbaru.",
        updatedAt: "2026-12-01T15:30:00.000Z",
      },
      {
        id: "sim_aud_4",
        code: "AUD-004",
        title: "Audit Materi Promosi & Transparansi Paket Langganan Q1",
        scope: "Pemasaran & Produk",
        stage: "Direncanakan",
        auditor: "Tim Kepatuhan Internal",
        dueDate: "2027-01-10",
        standardRef: "Kaidah Antaraadhin & Anti-Tadlis",
        findings:
          "Menjadwalkan review seluruh salinan harga, syarat pembatalan, dan materi kampanye kuartal depan.",
        updatedAt: "2026-12-05T11:00:00.000Z",
      },
    ],
    obligations: [
      {
        id: "sim_obl_1",
        code: "CMP-001",
        title: "Pemisahan Rekening Operasional & Dana Titipan / Kebajikan",
        authority: "PSAK Syariah",
        referenceNo: "PSAK 401 (eks 101)",
        status: "Terpenuhi",
        owner: "Keuangan",
        nextReviewDate: "2027-01-31",
        evidenceNote:
          "Laporan rekonsiliasi bulanan dan nomor rekening terpisah terdokumentasi di arsip keuangan.",
        updatedAt: "2026-12-04T09:00:00.000Z",
      },
      {
        id: "sim_obl_2",
        code: "CMP-002",
        title: "Penyaluran Dana Non-Halal di Luar Pendapatan Usaha",
        authority: "DSN-MUI",
        referenceNo: "123/DSN-MUI/XI/2018",
        status: "Perlu Perbaikan",
        owner: "Keuangan",
        nextReviewDate: "2026-12-18",
        evidenceNote:
          "Menunggu bukti transfer penyaluran jasa giro Q4 ke lembaga sosial terverifikasi.",
        updatedAt: "2026-12-07T09:20:00.000Z",
      },
      {
        id: "sim_obl_3",
        code: "CMP-003",
        title: "Pemeriksaan Daftar Efek Syariah (DES) Periode Semesteran",
        authority: "OJK Syariah",
        referenceNo: "POJK No. 35/POJK.04/2017",
        status: "Terpenuhi",
        owner: "Treasury",
        nextReviewDate: "2027-05-30",
        evidenceNote:
          "Daftar kepemilikan instrumen telah dicocokkan dengan pembaruan DES OJK.",
        updatedAt: "2026-12-02T14:00:00.000Z",
      },
      {
        id: "sim_obl_4",
        code: "CMP-004",
        title: "Tinjauan Akad Kemitraan Bagi Hasil Proyek Baru",
        authority: "DSN-MUI",
        referenceNo: "08/DSN-MUI/IV/2000",
        status: "Dalam Tinjauan",
        owner: "Legal & Operasional",
        nextReviewDate: "2026-12-22",
        evidenceNote:
          "Draf perjanjian syirkah sedang diverifikasi porsi kontribusi dan mekanisme bagi hasilnya.",
        updatedAt: "2026-12-06T16:15:00.000Z",
      },
    ],
    risks: [
      {
        id: "sim_rsk_1",
        code: "RSK-001",
        title: "Pencampuran Jasa Giro Konvensional ke Laba Operasional",
        category: "Pendapatan Non-Halal",
        likelihood: "Sedang",
        impact: "Tinggi",
        mitigationPlan:
          "Gunakan akun penampungan terpisah dan jadwalkan pemeriksaan mutasi setiap akhir bulan.",
        owner: "Keuangan",
        status: "Dimitigasi",
        updatedAt: "2026-12-06T12:00:00.000Z",
      },
      {
        id: "sim_rsk_2",
        code: "RSK-002",
        title: "Klausul Denda Keterlambatan Berbunga pada Template Vendor Luar",
        category: "Akad & Transaksi",
        likelihood: "Sedang",
        impact: "Sedang",
        mitigationPlan:
          "Wajibkan pemeriksaan legal/kepatuhan sebelum penandatanganan kontrak template pihak ketiga.",
        owner: "Legal & Pengadaan",
        status: "Terbuka",
        updatedAt: "2026-12-07T08:00:00.000Z",
      },
      {
        id: "sim_rsk_3",
        code: "RSK-003",
        title: "Klaim Promo Tidak Akurat pada Halaman Penawaran",
        category: "Reputasi & Kepatuhan",
        likelihood: "Rendah",
        impact: "Sedang",
        mitigationPlan:
          "Terapkan daftar periksa transparansi harga dan syarat sebelum kampanye tayang.",
        owner: "Pemasaran",
        status: "Dimitigasi",
        updatedAt: "2026-12-03T13:45:00.000Z",
      },
    ],
    alerts: [
      {
        id: "sim_alt_1",
        title: "Pemeriksaan Pembaruan Daftar Efek Syariah (DES) OJK",
        authority: "OJK Syariah",
        topic: "Pasar Modal Syariah",
        cadence: "Kuartalan",
        nextCheckDate: "2027-01-05",
        active: true,
        notes: "Bandingkan kepemilikan efek saat ini dengan rilis DES terbaru OJK.",
        updatedAt: "2026-12-02T10:00:00.000Z",
      },
      {
        id: "sim_alt_2",
        title: "Pantauan Fatwa Baru DSN-MUI Bidang Transaksi Digital",
        authority: "DSN-MUI",
        topic: "Akad & Layanan Digital",
        cadence: "Kuartalan",
        nextCheckDate: "2027-01-15",
        active: true,
        notes: "Periksa rilis fatwa terbaru DSN-MUI terkait akad jasa dan platform digital.",
        updatedAt: "2026-12-04T11:30:00.000Z",
      },
    ],
  };
}
