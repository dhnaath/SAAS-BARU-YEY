import { UNIFIED_WORKSPACES } from "./unifiedTaxonomy";

export interface TemplateRuleItem {
  num: number;
  text: string;
}

export interface TemplateSpec {
  code: string;
  name: string;
  category: string;
  family:
    | "Analitik & Keuangan"
    | "Dokumen & Formulir"
    | "Koleksi & Operasional"
    | "Waktu & Peta"
    | "Visual & Media"
    | "Komunikasi & Kolaborasi"
    | "Edukasi & Sistem"
    | "Navigasi Hub";
  summary: string;
  idealUseCases: string[];
  anatomy: string[];
  layoutProportions: string;
  components: string[];
  statePersistence: string;
  antiPatterns: string[];
  rules: TemplateRuleItem[];
}

export interface GlobalRuleGroup {
  id: string;
  title: string;
  badge: string;
  rules: TemplateRuleItem[];
}

export interface ResolvedPageTemplateContext {
  title: string;
  subtitle: string;
  breadcrumb: string;
  templateCode: string;
  isWorkspaceHub?: boolean;
}

/**
 * Aturan Global Permanen RuangModul Studio (selaras dengan AGENTS.md & standar arsitektur)
 */
export const GLOBAL_TEMPLATE_RULES: GlobalRuleGroup[] = [
  {
    id: "data-empty-state",
    title: "Data Nyata, Nol Dummy & Empty State",
    badge: "AGENTS.md #1–#2",
    rules: [
      {
        num: 1,
        text: "State awal seluruh koleksi milik pengguna wajib kosong ([] / {} / nilai 0). Dilarang menyuntikkan data dummy, seed, atau mock ke runtime/produksi.",
      },
      {
        num: 2,
        text: "Semua angka KPI, rasio, agregasi, dan titik grafik wajib dihitung murni dari data tersimpan nyata — tidak boleh mengarang angka agar dashboard terlihat penuh.",
      },
      {
        num: 3,
        text: "Saat koleksi kosong, tampilkan empty state yang jelas dengan tombol aksi utama (tambah data baru atau pilih dari katalog template).",
      },
      {
        num: 4,
        text: "Sampaikan secara jujur pada UI bahwa data tersimpan lokal di browser/perangkat ini dan belum tersinkron ke server.",
      },
    ],
  },
  {
    id: "single-layer-pillbar",
    title: "Navigasi 1-Layer & Pillbar Fitur",
    badge: "Arsitektur UI",
    rules: [
      {
        num: 1,
        text: "Halaman yang sudah memiliki pillbar fitur (HeaderNavPills) wajib langsung menampilkan 1 halaman fitur spesifik — dilarang menambah layer daftar menu ganda di dalamnya.",
      },
      {
        num: 2,
        text: "Perpindahan tab pillbar wajib memperbarui judul, subtitled, dan kode templat T... secara langsung (real-time via TemplateHeader -> InfoModal).",
      },
      {
        num: 3,
        text: "Header kiri/kanan mendukung auto-minimize mulus (titik untuk 2 ikon, garis panjang untuk 3 ikon) dan tetap terbuka saat panel terkait aktif.",
      },
    ],
  },
  {
    id: "catalog-vs-records",
    title: "Katalog Template vs Record Pengguna & Migrasi Aman",
    badge: "AGENTS.md #3–#4",
    rules: [
      {
        num: 1,
        text: "Katalog template, kategori/taksonomi, definisi peran, preset, dan referensi publik (kerangka Mini MBA, hari libur, standar syariah) tetap dipertahankan sebagai katalog.",
      },
      {
        num: 2,
        text: "Record milik pengguna baru dibuat setelah pengguna memilih atau menerapkan template secara eksplisit.",
      },
      {
        num: 3,
        text: "Migrasi pembersihan seed lama hanya boleh menghapus record jika identitas + seluruh isi bisnis cocok 100% (legacySeed.ts fingerprint penuh) dan wajib idempoten.",
      },
    ],
  },
  {
    id: "ui-consistency",
    title: "Konsistensi Visual, Kartu & Persistensi Lokal",
    badge: "Standar Desain",
    rules: [
      {
        num: 1,
        text: "Gunakan tabular-nums pada seluruh angka metrik, nominal uang, durasi, dan tabel agar sejajar presisi.",
      },
      {
        num: 2,
        text: "Menu opsi kartu (CardMoreMenu) menyatu langsung di dalam kotak kartu dengan proporsi 2:3 di sisi kanan, tanpa meluber keluar batas kartu.",
      },
      {
        num: 3,
        text: "Seluruh alur CRUD (tambah, edit, hapus, validasi, search/filter/sort) wajib persisten lintas reload melalui workspaceStorage / rawStorage / localStorage.",
      },
    ],
  },
];

/**
 * Katalog Lengkap Aturan & Anatomi Template RuangModul Studio (T01–T30 + HUB)
 * Tersimpan terpusat dan langsung terbaca di tombol Info (`i`) di semua halaman modul & pillbar.
 */
export const TEMPLATE_SPECS: Record<string, TemplateSpec> = {
  T01: {
    code: "T01",
    name: "Dashboard & Analytics",
    category: "Analitik & Ringkasan",
    family: "Analitik & Keuangan",
    summary:
      "Ringkasan eksekutif berisi KPI strip, grafik visual (bar/donut/heatmap/matriks 2×2), dan daftar aktivitas/sinyal terkini dari data nyata pengguna.",
    idealUseCases: [
      "Executive Dashboard",
      "Cashflow & Tax Burden Analytics",
      "5×5 Risk Heatmap & 2×2 Priority Matrix",
      "Sharia Governance Dashboard",
    ],
    anatomy: [
      "TemplateHeader + Scope/Periode",
      "KPI Strip (2–4 Kartu Metrik)",
      "Visual Chart / Heatmap / Matriks",
      "Daftar Aktivitas / Ringkasan Terkini",
    ],
    layoutProportions:
      "Desktop: Grid KPI 4 kolom di atas, area grafik 2 kolom (60/40 atau 50/50) di tengah, daftar aktivitas penuh di bawah. Mobile: Susun vertikal 1–2 kolom.",
    components: [
      "TemplateHeader",
      "T01KpiStrip",
      "T01SvgBarChart",
      "T01SvgDonutChart",
      "EmptyStateBanner",
    ],
    statePersistence:
      "Filter periode/scope disimpan di state lokal UI; seluruh metrik & seri grafik dihitung real-time dari koleksi record pengguna (default 0 / kosong).",
    antiPatterns: [
      "Mengarang angka KPI atau seri grafik statis ketika data pengguna masih kosong.",
      "Menampilkan tren persentase (+/-%) palsu yang tidak dihitung dari histori nyata.",
      "Menumpuk terlalu banyak widget KPI (>4 per baris) hingga angka terpotong.",
    ],
    rules: [
      {
        num: 1,
        text: "Semua angka KPI, rasio, dan titik grafik wajib dihitung murni dari data tersimpan pengguna (nilai 0 / kosong saat belum ada data).",
      },
      {
        num: 2,
        text: "Dilarang menyuntikkan angka dummy, statistik palsu, atau titik grafik karangan agar dashboard terlihat penuh.",
      },
      {
        num: 3,
        text: "Saat koleksi kosong, tampilkan banner/kartu empty state yang jujur dengan CTA utama untuk mulai mencatat data.",
      },
      {
        num: 4,
        text: "Gunakan tabular-nums untuk seluruh angka finansial/skor dan cantumkan keterangan bahwa data tersimpan lokal di browser.",
      },
    ],
  },
  T02: {
    code: "T02",
    name: "Document & Content Editor",
    category: "Dokumen & Editorial",
    family: "Dokumen & Formulir",
    summary:
      "Ruang penulisan dokumen, brief, panduan, atau naskah terstruktur dengan toolbar format, kanvas editorial terpusat, dan outline/navigasi opsional.",
    idealUseCases: [
      "Writing Workspace",
      "Islamic Ethics Guide & Brief",
      "5-Whys Diagnostic & Structured Canvas",
      "Document & Template Studio",
    ],
    anatomy: [
      "Header + Status Simpan Lokal",
      "Toolbar Format / Aksi Dokumen",
      "Kanvas Editorial Terpusat (max-w-3xl)",
      "Outline / Daftar Naskah Opsional",
    ],
    layoutProportions:
      "Desktop: Drawer naskah kiri opsional (~240px) + kanvas tengah terpusat (~680–780px) + rail outline kanan opsional (~240px). Mobile: Kanvas penuh + drawer toggle.",
    components: [
      "TemplateHeader",
      "FormattingToolbar",
      "EditorialBlockCanvas",
      "OutlineSidebar",
    ],
    statePersistence:
      "Draft dokumen tersimpan otomatis ke localStorage/workspaceStorage per dokumen; katalog template tetap terpisah sampai diterapkan pengguna.",
    antiPatterns: [
      "Mereset isi naskah atau posisi kursor saat outline sidebar dibuka/ditutup.",
      "Langsung membuat dokumen contoh palsu sebagai milik pengguna saat pertama dibuka.",
      "Membuat lebar paragraf terlalu lebar (>85 karakter/baris) hingga sulit dibaca.",
    ],
    rules: [
      {
        num: 1,
        text: "Fokus utama berada di kolom baca/tulis terpusat dengan keterbacaan tipografi tinggi dan distraksi minimal.",
      },
      {
        num: 2,
        text: "Outline sidebar atau daftar naskah bersifat opsional/toggleable tanpa menghilangkan isi draft yang sedang ditulis.",
      },
      {
        num: 3,
        text: "Katalog template dokumen hanya ditawarkan sebagai katalog; dokumen pengguna baru tercipta setelah dipilih eksplisit.",
      },
      {
        num: 4,
        text: "Setiap perubahan tersimpan otomatis ke penyimpanan lokal (localStorage/workspaceStorage) dan tetap utuh setelah reload.",
      },
    ],
  },
  T03: {
    code: "T03",
    name: "Collection & Master-Detail",
    category: "Koleksi & Master-Detail",
    family: "Koleksi & Operasional",
    summary:
      "Pengelolaan daftar/tabel record terstruktur lengkap dengan search, filter, sort, seleksi massal, dan panel detail inspector di sisi kanan.",
    idealUseCases: [
      "Task Manager & Documents",
      "Database Manager & Deliverable Manager",
      "Compliance / Asset / Beneficiary Registry",
      "Film, Music, Podcast & Games Library",
    ],
    anatomy: [
      "Header Modul + CTA Tambah Data",
      "Toolbar Search / Filter / Sort Permanen",
      "Master Table / List + Bulk Select",
      "Optional Right Detail Inspector",
    ],
    layoutProportions:
      "Desktop: Master list 100% saat inspector tertutup; split ~60% Master + ~40% Inspector saat item dipilih. Mobile: List penuh + Detail Sheet layar penuh.",
    components: [
      "TemplateHeader",
      "T03MasterDetailShell",
      "SearchFilterSortBar",
      "BulkSelectionBar",
      "DetailInspectorPane",
    ],
    statePersistence:
      "Koleksi record mulai dari [] (kosong) dan tersimpan persisten lokal. Query search, filter, sort, dan view mode tetap terjaga saat inspector buka/tutup.",
    antiPatterns: [
      "Menghilangkan toolbar search/filter saat daftar kosong atau saat inspector terbuka.",
      "Mereset filter/urutan daftar ketika pengguna menutup Detail Inspector.",
      "Mengisi tabel awal dengan data contoh fiktif milik pengguna.",
    ],
    rules: [
      {
        num: 1,
        text: "State pencarian, filter, urutan (sort), dan mode tampilan wajib dipertahankan saat Detail Inspector dibuka atau ditutup.",
      },
      {
        num: 2,
        text: "Detail Inspector bersifat kontekstual di kanan (atau full-screen sheet pada layar kecil) tanpa mereset posisi list.",
      },
      {
        num: 3,
        text: "State awal koleksi milik pengguna wajib kosong ([]), dengan empty state rapi yang mempertahankan toolbar tetap terlihat.",
      },
      {
        num: 4,
        text: "Mendukung alur CRUD penuh (tambah, edit, hapus, filter, bulk select) yang persisten di penyimpanan lokal perangkat ini.",
      },
    ],
  },
  T04: {
    code: "T04",
    name: "Kanban & Pipeline Board",
    category: "Alur Kerja & Tahapan",
    family: "Koleksi & Operasional",
    summary:
      "Papan tahapan multi-kolom untuk melacak progres kerja, persetujuan, atau audit dengan perpindahan status langsung dan inspector kontekstual.",
    idealUseCases: [
      "Goal Manager & Workflow Manager",
      "Collaboration Hub",
      "Sharia Audit Workflow Board",
      "4-Stage Approval / Change / Escalation Board",
    ],
    anatomy: [
      "Header + Grouping & Layout Switch",
      "Kolom Tahap / Pipeline Permanen",
      "Kartu Item + Aksi Pindah Tahap",
      "Contextual Side Inspector",
    ],
    layoutProportions:
      "Desktop: 4 kolom papan sejajar horizontal (grid/scroll-x) dengan inspector overlay/split kanan saat kartu dipilih. Mobile: Scroll horizontal atau kolom bertumpuk.",
    components: [
      "TemplateHeader",
      "GroupingSwitch",
      "KanbanColumn",
      "PipelineCard",
      "ContextualInspector",
    ],
    statePersistence:
      "Definisi kolom tahap & blueprint pipeline adalah skema bawaan; seluruh kartu dan perpindahan kolom mulai kosong ([]) dan tersimpan lokal.",
    antiPatterns: [
      "Menyembunyikan kolom papan saat total kartu masih 0 (kolom harus tetap terlihat!).",
      "Menggulung ulang scroll horizontal papan saat pengguna menutup inspector.",
      "Menyuntikkan kartu tugas contoh ke dalam papan produksi.",
    ],
    rules: [
      {
        num: 1,
        text: "Seluruh kolom tahap/status wajib tetap terlihat meskipun koleksi item masih kosong (tampilkan helper strip non-blocking).",
      },
      {
        num: 2,
        text: "Mendukung pengelompokan (grouping) dan perpindahan tahap secara langsung dengan pembaruan hitungan kolom secara nyata.",
      },
      {
        num: 3,
        text: "Klik kartu membuka inspector detail tanpa memindahkan posisi scroll papan atau menghilangkan filter aktif.",
      },
      {
        num: 4,
        text: "Seluruh kartu dan perubahan tahap disimpan secara lokal di browser dan bertahan setelah halaman dimuat ulang.",
      },
    ],
  },
  T05: {
    code: "T05",
    name: "Calendar & Scheduling",
    category: "Jadwal & Kalender",
    family: "Waktu & Peta",
    summary:
      "Penjadwalan berbasis waktu dengan navigasi periode, pengalih tampilan Day/Week/Month/Agenda, dan grid tanggal/jam permanen.",
    idealUseCases: [
      "Schedule Manager",
      "Family Coordination Calendar",
      "Renewal & Bill Due Schedule",
      "Publication & Operational Schedule",
    ],
    anatomy: [
      "Navigasi Periode + Tombol Hari Ini",
      "Switcher Day / Week / Month / Agenda",
      "Grid Tanggal / Slot Jam Permanen",
      "Modal / Inspector Tambah & Edit Jadwal",
    ],
    layoutProportions:
      "Desktop: Toolbar periode di atas, grid kalender penuh (7 kolom atau sumbu jam harian/mingguan), panel detail/tambah slot di samping/modal. Mobile: Default Agenda/Day.",
    components: [
      "TemplateHeader",
      "T05CalendarGrid",
      "PeriodNavigator",
      "ScheduleSlotEditor",
    ],
    statePersistence:
      "Referensi hari libur nasional boleh tampil sebagai referensi publik; jadwal/acara pengguna mulai dari [] dan persisten di penyimpanan lokal.",
    antiPatterns: [
      "Mengganti seluruh grid kalender dengan kotak kosong besar saat belum ada jadwal.",
      "Mereset tanggal/periode yang sedang dilihat saat beralih antara Day/Week/Month.",
    ],
    rules: [
      {
        num: 1,
        text: "Grid tanggal dan slot waktu harus selalu tampil penuh meski belum ada jadwal (gunakan helper strip non-blocking saat kosong).",
      },
      {
        num: 2,
        text: "Filter lokal dan periode aktif tetap terjaga saat berpindah tampilan Day/Week/Month/Agenda atau membuka detail jadwal.",
      },
      {
        num: 3,
        text: "Referensi hari libur publik boleh tampil sebagai referensi sistem, sedangkan jadwal pengguna mulai dari koleksi kosong.",
      },
      {
        num: 4,
        text: "Seluruh acara/slot jadwal yang dibuat pengguna tersimpan secara persisten di penyimpanan lokal browser.",
      },
    ],
  },
  T06: {
    code: "T06",
    name: "Spreadsheet & Editable Grid",
    category: "Tabel Interaktif & Matriks",
    family: "Koleksi & Operasional",
    summary:
      "Grid sel inline-editable bergaya spreadsheet untuk input massal, perbandingan kriteria, alokasi baris/kolom, dan kalkulasi agregasi cepat.",
    idealUseCases: [
      "Budget Line-Item Grid",
      "RACI & Scoring Spreadsheet",
      "Inventory & SKU Bulk Entry",
    ],
    anatomy: [
      "Header + Aksi Tambah Baris/Kolom",
      "Toolbar Filter & Ekspor CSV/JSON",
      "Editable Cell Grid (Sticky Header)",
      "Summary / Total Footer Row",
    ],
    layoutProportions:
      "Desktop: Tabel lebar penuh dengan scroll horizontal aman dan kolom pertama sticky. Mobile: Scroll horizontal bersih dengan ukuran sentuh nyaman.",
    components: [
      "TemplateHeader",
      "EditableDataGrid",
      "ColumnSummaryFooter",
      "CsvExportAction",
    ],
    statePersistence:
      "Skema kolom bawaan dipertahankan; baris data pengguna mulai dari [] dan setiap edit sel langsung tersimpan ke localStorage.",
    antiPatterns: [
      "Mengisi baris spreadsheet awal dengan transaksi/produk fiktif.",
      "Mengabaikan alignment angka rata kanan (tabular-nums) pada kolom numerik.",
    ],
    rules: [
      {
        num: 1,
        text: "Mendukung navigasi keyboard/edit cepat per sel dengan validasi tipe angka/teks yang jelas.",
      },
      {
        num: 2,
        text: "Baris total/agregasi di footer wajib dihitung langsung dari baris nyata yang tersimpan.",
      },
      {
        num: 3,
        text: "Skema kolom boleh tersedia dari awal, tetapi isi baris milik pengguna dimulai kosong ([]).",
      },
    ],
  },
  T07: {
    code: "T07",
    name: "Structured Form & Preview",
    category: "Formulir & Simulator",
    family: "Dokumen & Formulir",
    summary:
      "Tata letak split 2 kolom: formulir/parameter terstruktur di kiri (~58%) dan pratinjau hasil langsung atau arsip tersimpan di kanan (~42%).",
    idealUseCases: [
      "Creative Ideas Brief Builder",
      "Ethical Assessment Tool",
      "Savings / Zakat / Akad Simulator",
      "Emergency Plan & Structured Request Builder",
    ],
    anatomy: [
      "TemplateHeader + Ringkasan Mode",
      "Panel Kiri (~58%): Form Input Terstruktur",
      "Panel Kanan (~42%): Live Preview / Output",
      "Daftar Hasil Tersimpan + Aksi Ekspor",
    ],
    layoutProportions:
      "Desktop: Split 2 kolom permanen (~58% kiri input, ~42% kanan live preview sticky). Mobile: Form di atas, live preview tepat di bawahnya.",
    components: [
      "TemplateHeader",
      "StructuredFormPane",
      "LivePreviewCard",
      "SavedDraftsList",
    ],
    statePersistence:
      "Parameter input menghitung preview secara real-time di memori; daftar hasil/brief tersimpan dimulai dari [] dan disimpan lokal saat klik Simpan.",
    antiPatterns: [
      "Menyembunyikan live preview hingga user menekan submit (preview harus real-time).",
      "Memasukkan daftar brief/simulasi palsu sebagai data tersimpan awal.",
    ],
    rules: [
      {
        num: 1,
        text: "Perubahan input di sisi kiri langsung memperbarui pratinjau/kalkulasi di sisi kanan secara real-time tanpa reload.",
      },
      {
        num: 2,
        text: "Validasi input dilakukan langsung di field terkait dengan nilai bawaan aman dan label satuan/format yang jelas.",
      },
      {
        num: 3,
        text: "Daftar hasil/draft tersimpan milik pengguna dimulai dalam keadaan kosong sampai pengguna menyimpan secara eksplisit.",
      },
      {
        num: 4,
        text: "Hasil yang disimpan dapat dimuat ulang, diedit, atau dihapus dengan persistensi penyimpanan lokal.",
      },
    ],
  },
  T08: {
    code: "T08",
    name: "Metrics & Transaction Ledger",
    category: "Buku Besar & Kalkulasi",
    family: "Analitik & Keuangan",
    summary:
      "Buku besar transaksi dan kalkulasi metrik kuantitatif dengan filter periode, KPI ringkas, grafik tren, tabel transaksi filterable, dan rekonsiliasi footer.",
    idealUseCases: [
      "Personal Budget Plan & Expense/Income Ledger",
      "Utility Ledger & Opinion Trend Ledger",
      "Sensitivity & Statistical Calculator",
      "Forecast & Sizing Metrics",
    ],
    anatomy: [
      "Scope Periode + KPI Strip (T01)",
      "Grafik Tren / Breakdown Bar",
      "Buku Besar Transaksi Filterable + Form Input",
      "Baris Rekonsiliasi / Total Footer",
    ],
    layoutProportions:
      "Desktop: KPI 4 kolom di atas, panel input + grafik tren di tengah, tabel ledger lebar penuh dengan baris total rekonsiliasi di bawah.",
    components: [
      "TemplateHeader",
      "T01KpiStrip",
      "T01SvgBarChart",
      "TransactionLedgerTable",
      "ReconciliationFooter",
    ],
    statePersistence:
      "Transaksi mulai dari [] (0 baris, saldo/total 0) dan disimpan persisten lokal; periode bulan/filter aktif memfilter tampilan dan KPI secara konsisten.",
    antiPatterns: [
      "Memasukkan transaksi fiktif atau saldo awal karangan pada buku besar.",
      "Total footer tidak sinkron dengan filter periode yang sedang dipilih.",
    ],
    rules: [
      {
        num: 1,
        text: "Total pemasukan, pengeluaran, selisih, dan rekonsiliasi footer wajib dihitung langsung dari baris transaksi nyata pengguna.",
      },
      {
        num: 2,
        text: "Gunakan format angka rata kanan (tabular-nums) dan mata uang/satuan konsisten di seluruh kolom dan kartu ringkasan.",
      },
      {
        num: 3,
        text: "State awal buku besar adalah kosong (0 transaksi) — tidak boleh memuat transaksi fiktif atau saldo rekayasa.",
      },
      {
        num: 4,
        text: "Dukung tambah/edit/hapus entri, pencarian, filter kategori/periode, dan ekspor JSON/CSV lokal.",
      },
    ],
  },
  T09: {
    code: "T09",
    name: "Multi-Step Wizard & Onboarding",
    category: "Alur Bertahap",
    family: "Dokumen & Formulir",
    summary:
      "Alur input bertahap (step-by-step) dengan indikator progres langkah, validasi per tahap, dan ringkasan konfirmasi akhir sebelum menyimpan.",
    idealUseCases: [
      "Investor Risk Profiling Wizard",
      "Estate & Will Setup Flow",
      "New Project / Compliance Intake Wizard",
    ],
    anatomy: [
      "Stepper Indikator Langkah (1..N)",
      "Konten Langkah Aktif + Validasi",
      "Ringkasan Review Langkah Terakhir",
      "Footer Navigasi Kembali / Lanjut / Simpan",
    ],
    layoutProportions:
      "Desktop: Kartu wizard terpusat (max-w-3xl) dengan stepper horizontal di atas dan aksi sticky di bawah. Mobile: Stepper ringkas + konten penuh.",
    components: [
      "TemplateHeader",
      "StepProgressHeader",
      "WizardStepCard",
      "ReviewSummaryPane",
    ],
    statePersistence:
      "Draft langkah disimpan sementara agar tidak hilang saat pindah langkah; record final hanya ditulis ke koleksi pengguna saat konfirmasi akhir.",
    antiPatterns: [
      "Mengizinkan lompat ke simpan akhir tanpa validasi field wajib.",
      "Menghapus isi langkah sebelumnya saat pengguna menekan tombol Kembali.",
    ],
    rules: [
      {
        num: 1,
        text: "Tampilkan progres langkah dengan jelas serta izinkan pengguna kembali meninjau langkah sebelumnya tanpa kehilangan input.",
      },
      {
        num: 2,
        text: "Langkah terakhir wajib menyajikan ringkasan lengkap sebelum record disimpan ke penyimpanan lokal.",
      },
      {
        num: 3,
        text: "Jangan membuat record otomatis sebelum pengguna menyelesaikan tombol konfirmasi simpan.",
      },
    ],
  },
  T10: {
    code: "T10",
    name: "Comparison & Decision Matrix",
    category: "Perbandingan & Keputusan",
    family: "Analitik & Keuangan",
    summary:
      "Matriks perbandingan berdampingan berbasis kriteria dan bobot skor untuk mengevaluasi opsi, vendor, produk, atau skenario keputusan.",
    idealUseCases: [
      "Weighted Options & Decision Matrix",
      "Product / Vendor / Broker Comparison",
      "Investment & Policy Scenario Compare",
    ],
    anatomy: [
      "Header + Pengatur Bobot Kriteria",
      "Tabel Perbandingan Kolom Opsi",
      "Skor Tertimbang Otomatis + Ranking",
      "Catatan Keputusan Tersimpan",
    ],
    layoutProportions:
      "Desktop: Kolom kriteria & bobot sticky di kiri, kolom opsi sejajar ke kanan dengan ringkasan skor tertinggi di bagian atas/bawah.",
    components: [
      "TemplateHeader",
      "CriteriaWeightBar",
      "ComparisonMatrixTable",
      "ScoreRankingStrip",
    ],
    statePersistence:
      "Kriteria default boleh disiapkan sebagai template evaluasi; opsi & penilaian pengguna dimulai kosong dan dihitung otomatis secara lokal.",
    antiPatterns: [
      "Menampilkan skor pemenang statis yang tidak berubah saat bobot kriteria digeser.",
    ],
    rules: [
      {
        num: 1,
        text: "Perubahan bobot kriteria atau skor opsi harus langsung menghitung ulang total tertimbang dan peringkat secara real-time.",
      },
      {
        num: 2,
        text: "Opsi milik pengguna dimulai kosong atau dari pemilihan katalog template eksplisit.",
      },
      {
        num: 3,
        text: "Seluruh matriks tersimpan lokal dan dapat dibandingkan atau diekspor ulang.",
      },
    ],
  },
  T11: {
    code: "T11",
    name: "Directory & Profile Cards",
    category: "Direktori & Profil",
    family: "Komunikasi & Kolaborasi",
    summary:
      "Direktori kartu profil untuk kontak, pemangku kepentingan, penasihat, atau mitra lengkap dengan filter segmen, tag, dan panel profil detail.",
    idealUseCases: [
      "Contact Directory & Stakeholder Map",
      "Advisor & Partner Directory",
      "Community Member & Alumni Directory",
    ],
    anatomy: [
      "Header + CTA Tambah Kontak/Profil",
      "Search & Filter Segmen/Peran",
      "Grid Kartu Profil (2–4 Kolom)",
      "Drawer / Inspector Detail Profil",
    ],
    layoutProportions:
      "Desktop: Grid kartu profil 3–4 kolom dengan panel detail kanan opsional. Mobile: 1 kolom kartu ringkas.",
    components: [
      "TemplateHeader",
      "SegmentFilterBar",
      "ProfileCardGrid",
      "ProfileDetailInspector",
    ],
    statePersistence:
      "Direktori kontak milik pengguna wajib mulai kosong ([] — nol orang/perusahaan palsu sesuai AGENTS.md) dan tersimpan lokal.",
    antiPatterns: [
      "Mengisi direktori awal dengan nama orang, email, atau perusahaan fiktif.",
    ],
    rules: [
      {
        num: 1,
        text: "Dilarang membuat profil orang atau perusahaan palsu; mulai dari empty state rapi dengan tombol Tambah Profil.",
      },
      {
        num: 2,
        text: "Pencarian lintas nama, peran, tag, dan organisasi bekerja instan serta terjaga saat inspector dibuka/tutup.",
      },
      {
        num: 3,
        text: "Mendukung catatan interaksi, tautan kontak, dan kategori segmen yang persisten lokal.",
      },
    ],
  },
  T12: {
    code: "T12",
    name: "Hierarchy, Tree & Org Chart",
    category: "Struktur & Hierarki",
    family: "Waktu & Peta",
    summary:
      "Visualisasi pohon hierarki, struktur organisasi, taksonomi, atau WBS (Work Breakdown Structure) dengan expand/collapse cabang dan inspector node.",
    idealUseCases: [
      "Org Structure & Reporting Tree",
      "Work Breakdown Structure (WBS)",
      "Account & Asset Category Taxonomy",
    ],
    anatomy: [
      "Header + Kontrol Expand/Collapse All",
      "Kanvas Pohon / Tree List Bertingkat",
      "Aksi Tambah Induk / Sub-Node",
      "Inspector Properti Node Terpilih",
    ],
    layoutProportions:
      "Desktop: Area pohon ~65% di kiri + inspector properti node ~35% di kanan. Mobile: Tree list penuh + sheet properti.",
    components: [
      "TemplateHeader",
      "HierarchyTreeView",
      "NodeActionToolbar",
      "NodeInspectorPanel",
    ],
    statePersistence:
      "Struktur pohon milik pengguna mulai kosong (kecuali referensi taksonomi publik), perubahan parent/child tersimpan lokal.",
    antiPatterns: [
      "Membiarkan siklus parent-child (node menjadi induk bagi dirinya sendiri).",
    ],
    rules: [
      {
        num: 1,
        text: "Validasi integritas pohon agar tidak terjadi referensi melingkar saat memindahkan cabang.",
      },
      {
        num: 2,
        text: "Tampilkan level kedalaman dan jumlah sub-item secara jelas pada setiap simpul.",
      },
      {
        num: 3,
        text: "Dukung tambah, ubah nama, pindah induk, dan hapus cabang secara persisten di penyimpanan lokal.",
      },
    ],
  },
  T13: {
    code: "T13",
    name: "Timeline & Roadmap Canvas",
    category: "Linimasa & Fase",
    family: "Waktu & Peta",
    summary:
      "Kanvas sumbu waktu untuk memetakan milestone, fase proyek, rentang durasi, dan dependensi dengan inspector detail kontekstual.",
    idealUseCases: [
      "Milestone Manager",
      "Quarterly & Multi-Year Roadmap",
      "Release & Life-Phase Timeline",
    ],
    anatomy: [
      "Header + Skala Zoom (Bulan/Kuartal/Tahun)",
      "Kanvas Sumbu Waktu (Timeline Grid)",
      "Bar Fase / Penanda Milestone",
      "Contextual Detail Inspector",
    ],
    layoutProportions:
      "Desktop: Kanvas timeline horizontal penuh (scroll-x aman) + inspector kanan saat milestone dipilih. Mobile: Daftar kronologis vertikal.",
    components: [
      "TemplateHeader",
      "TimelineScaleBar",
      "MilestoneTimelineCanvas",
      "ContextualInspector",
    ],
    statePersistence:
      "Skala zoom dan filter fase dipertahankan; daftar milestone mulai dari [] dan disimpan lokal di browser.",
    antiPatterns: [
      "Menyembunyikan sumbu waktu saat daftar milestone masih kosong.",
      "Mereset level zoom saat pengguna menutup detail milestone.",
    ],
    rules: [
      {
        num: 1,
        text: "Sumbu waktu dan skala periode tetap terlihat jelas meskipun belum ada milestone/fase yang ditambahkan pengguna.",
      },
      {
        num: 2,
        text: "Pemilihan bar/milestone membuka detail inspector tanpa mengubah zoom skala waktu atau posisi filter aktif.",
      },
      {
        num: 3,
        text: "Seluruh tanggal mulai, tenggat, dan progres milestone dihitung nyata dari data input pengguna.",
      },
    ],
  },
  T14: {
    code: "T14",
    name: "Graph, Mindmap & Network Canvas",
    category: "Graf Relasi & Jaringan",
    family: "Waktu & Peta",
    summary:
      "Kanvas relasi simpul-dan-tautan (node-link) untuk memetakan ketergantungan proyek, jaringan pemangku kepentingan, atau peta konsep.",
    idealUseCases: [
      "Dependency Graph & Link Register",
      "Network Graph & Relationship Map",
      "System Architecture & Concept Map",
    ],
    anatomy: [
      "Header + Zoom / Reset Viewport",
      "Kanvas Node-Edge Interaktif",
      "Daftar Tautan / Register Relasi",
      "Inspector Simpul & Relasi Terpilih",
    ],
    layoutProportions:
      "Desktop: Kanvas graf ~65–70% + panel register/inspector ~30–35%. Mobile: Daftar simpul & relasi terstruktur.",
    components: [
      "TemplateHeader",
      "InteractiveGraphCanvas",
      "LinkRegisterList",
      "NodeEdgeInspector",
    ],
    statePersistence:
      "Simpul, posisi, dan relasi mulai dari [] dan tersimpan lokal; hindari node/jaringan palsu pada state awal.",
    antiPatterns: [
      "Menyajikan graf jaringan penuh berisi nama/koneksi fiktif saat belum ada data.",
    ],
    rules: [
      {
        num: 1,
        text: "Sediakan cara tambah simpul dan tautan baik secara visual maupun lewat formulir/register terstruktur.",
      },
      {
        num: 2,
        text: "Klik simpul menyorot koneksi langsungnya dan membuka detail tanpa mereset zoom kanvas.",
      },
      {
        num: 3,
        text: "Seluruh simpul dan relasi persisten di penyimpanan lokal.",
      },
    ],
  },
  T15: {
    code: "T15",
    name: "Visual Studio & Properties Editor",
    category: "Studio Visual 3-Pane",
    family: "Visual & Media",
    summary:
      "Editor visual 3 panel: daftar halaman/layer di kiri, kanvas/stage editing di tengah, dan panel properti inspector di kanan.",
    idealUseCases: [
      "Design Workspace",
      "Slide / Poster / Layout Studio",
      "Visual Asset Composer",
    ],
    anatomy: [
      "Top Studio Header & Mode Bar",
      "Panel Kiri: Halaman / Thumbnail / Layer",
      "Panel Tengah: Editing Stage",
      "Panel Kanan: Properties Inspector",
    ],
    layoutProportions:
      "Desktop: 3-pane proporsional — Kiri ~210px (layer/page), Tengah flex-1 (stage), Kanan ~260px (properties). Mobile: Stage fokus + tab bottom sheet.",
    components: [
      "TemplateHeader",
      "PageLayerRail",
      "VisualEditingStage",
      "DesignPropertiesPanel",
    ],
    statePersistence:
      "Kanvas & objek milik pengguna dimulai kosong sampai pengguna membuat halaman/objek atau menerapkan preset template secara eksplisit.",
    antiPatterns: [
      "Memutus pemilihan objek aktif saat pengguna mengubah nilai di Properties Inspector.",
      "Mengisi proyek pengguna awal dengan desain palsu tanpa aksi pengguna.",
    ],
    rules: [
      {
        num: 1,
        text: "Kanvas tengah menjadi fokus utama; pemilihan objek/layer langsung menyinkronkan kontrol properti di panel kanan.",
      },
      {
        num: 2,
        text: "Panel kiri dan kanan menjaga konteks kerja tanpa memutus interaksi di kanvas editing.",
      },
      {
        num: 3,
        text: "Proyek/kanvas milik pengguna dimulai kosong sampai pengguna membuat kanvas baru atau menerapkan template secara eksplisit.",
      },
    ],
  },
  T16: {
    code: "T16",
    name: "Flowchart & Process Swimlane",
    category: "Alur Proses & SOP",
    family: "Waktu & Peta",
    summary:
      "Pemetaan langkah proses berurutan, cabang keputusan, dan swimlane lintas peran untuk SOP, otomasi, dan alur layanan.",
    idealUseCases: [
      "Process Flow & Swimlane Designer",
      "Step Chain & SOP Workflow",
      "Approval & Escalation Routing",
    ],
    anatomy: [
      "Header + Daftar Peran/Lane",
      "Kanvas Alur Langkah & Cabang",
      "Kartu Step (Input, Aksi, Output, SLA)",
      "Inspector Detail Langkah",
    ],
    layoutProportions:
      "Desktop: Swimlane horizontal atau step-chain terstruktur dengan inspector langkah di kanan. Mobile: Daftar langkah berurutan.",
    components: [
      "TemplateHeader",
      "SwimlaneBoard",
      "ProcessStepNode",
      "StepInspector",
    ],
    statePersistence:
      "Blueprint alur kerja boleh ditawarkan sebagai katalog template; alur kerja milik pengguna mulai kosong dan disimpan lokal.",
    antiPatterns: [
      "Membuat langkah tanpa penanggung jawab peran atau urutan yang jelas.",
    ],
    rules: [
      {
        num: 1,
        text: "Setiap langkah proses mencantumkan urutan, pemilik peran/lane, dan status/kondisi transisi.",
      },
      {
        num: 2,
        text: "Blueprint SOP hanya masuk ke daftar pengguna jika diterapkan secara eksplisit dari katalog.",
      },
      {
        num: 3,
        text: "Perubahan urutan langkah dan detail disimpan otomatis di penyimpanan lokal.",
      },
    ],
  },
  T17: {
    code: "T17",
    name: "Checklist, Audit & Verification",
    category: "Audit & Kepatuhan",
    family: "Koleksi & Operasional",
    summary:
      "Daftar periksa terstruktur per bagian dengan status lulus/gagal/N-A, catatan bukti, dan skor kesiapan yang dihitung otomatis.",
    idealUseCases: [
      "Inspection & Verification Checklist",
      "Protection / Sharia Compliance Audit",
      "Settlement & Discovery Checklist",
    ],
    anatomy: [
      "Header + Progress Bar Kepatuhan (%)",
      "Filter Status (Semua / Selesai / Temuan)",
      "Grup Item Checklist + Bukti/Catatan",
      "Ringkasan Temuan & Tindak Lanjut",
    ],
    layoutProportions:
      "Desktop: Progress ringkas di atas, daftar checklist terkelompok di kiri/tengah, ringkasan temuan/catatan bukti di kanan.",
    components: [
      "TemplateHeader",
      "ComplianceProgressBar",
      "AuditChecklistGroup",
      "EvidenceNoteDrawer",
    ],
    statePersistence:
      "Template daftar periksa boleh tampil sebagai katalog; sesi audit pengguna dimulai dari 0% selesai dan tersimpan lokal.",
    antiPatterns: [
      "Menampilkan skor kepatuhan 85% bawaan tanpa ada item yang dicentang pengguna.",
    ],
    rules: [
      {
        num: 1,
        text: "Persentase kesiapan/kepatuhan wajib dihitung langsung dari jumlah item terverifikasi dibagi total item aktif.",
      },
      {
        num: 2,
        text: "Setiap item mendukung catatan bukti, tingkat temuan, dan status tindak lanjut.",
      },
      {
        num: 3,
        text: "Seluruh hasil pemeriksaan tersimpan persisten di browser lokal dan bisa diekspor.",
      },
    ],
  },
  T18: {
    code: "T18",
    name: "Activity Feed & Chronological Log",
    category: "Jurnal & Jejak Aktivitas",
    family: "Komunikasi & Kolaborasi",
    summary:
      "Aliran catatan kronologis (log kejadian, jurnal refleksi, riwayat perubahan, atau sinyal pemantauan) dengan filter kategori dan pencarian cepat.",
    idealUseCases: [
      "Daily Journal & Reflection Log",
      "Signal Feed & Watchlist Log",
      "Audit Trail & Change History",
    ],
    anatomy: [
      "Header + Quick Entry Composer",
      "Filter Kategori, Tag & Rentang Tanggal",
      "Aliran Kronologis Terkelompok per Hari",
      "Detail Catatan / Lampiran Lokal",
    ],
    layoutProportions:
      "Desktop: Composer cepat di atas, aliran feed terpusat (max-w-3xl) dengan ringkasan filter di sisi samping/atas.",
    components: [
      "TemplateHeader",
      "QuickLogComposer",
      "ChronologicalFeedList",
      "DateGroupDivider",
    ],
    statePersistence:
      "Feed aktivitas milik pengguna mulai kosong ([] — nol log buatan) dan bertambah setiap kali pengguna mencatat entri baru.",
    antiPatterns: [
      "Mengisi log aktivitas awal dengan riwayat kejadian fiktif.",
    ],
    rules: [
      {
        num: 1,
        text: "Entri diurutkan konsisten (terbaru di atas) dengan cap waktu jelas dan label kategori.",
      },
      {
        num: 2,
        text: "State awal feed adalah kosong dengan empty state dan form tambah cepat langsung tersedia.",
      },
      {
        num: 3,
        text: "Seluruh entri tersimpan lokal dan dapat dicari, diedit, atau dihapus.",
      },
    ],
  },
  T19: {
    code: "T19",
    name: "Inbox, Ticket Desk & SLA Queue",
    category: "Antrean & Layanan 3-Pane",
    family: "Komunikasi & Kolaborasi",
    summary:
      "Meja layanan 3 panel: antrean tiket masuk & filter permanen (kiri), thread percakapan & reply editor (tengah), serta konteks & timer SLA (kanan).",
    idealUseCases: [
      "Ticket Desk & Support Queue",
      "Public Inquiry & Civic Requests Inbox",
      "Escalation & SLA Resolution Desk",
    ],
    anatomy: [
      "Panel Kiri: Antrean + Filter Permanen",
      "Panel Tengah: Thread + Reply Editor",
      "Panel Kanan: Konteks & Timer SLA",
      "Owner Assignee & Status Tiket",
    ],
    layoutProportions:
      "Desktop: 3-pane — Kiri ~300px (queue), Tengah flex-1 (thread + reply), Kanan ~260px (SLA & context). Mobile: Navigasi bertahap Queue -> Thread -> Context.",
    components: [
      "TemplateHeader",
      "TicketQueuePane",
      "TicketThreadPane",
      "SlaContextRail",
    ],
    statePersistence:
      "Antrean tiket mulai dari [] (0 tiket); filter & pencarian tetap tampil permanen; tiket dan balasan baru tersimpan lokal.",
    antiPatterns: [
      "Menyembunyikan filter/search bar antrean saat jumlah tiket masih 0.",
      "Menghilangkan informasi assignee owner atau status SLA dari kartu antrean.",
    ],
    rules: [
      {
        num: 1,
        text: "Header filter dan pencarian pada panel antrean wajib selalu terlihat meskipun jumlah tiket masih 0.",
      },
      {
        num: 2,
        text: "Setiap item antrean menampilkan pemilik (assignee) dan indikator SLA dengan jelas.",
      },
      {
        num: 3,
        text: "Keadaan awal antrean tiket bersih tanpa tiket dummy; pengguna dapat membuat dan membalas tiket secara persisten lokal.",
      },
    ],
  },
  T20: {
    code: "T20",
    name: "Messaging, Notes & Discussion Thread",
    category: "Diskusi & Kolaborasi",
    family: "Komunikasi & Kolaborasi",
    summary:
      "Ruang utas diskusi berbasis topik atau kanal internal untuk catatan rapat, keputusan tim, dan arsip komentar terstruktur.",
    idealUseCases: [
      "Topic Discussion Channels",
      "Decision & Review Threads",
      "Family / Team Noticeboard",
    ],
    anatomy: [
      "Panel Kiri: Daftar Topik / Utas",
      "Panel Utama: Aliran Pesan & Catatan",
      "Composer Balasan + Tag Keputusan",
      "Panel Ringkasan Aksi / Pin Utas",
    ],
    layoutProportions:
      "Desktop: Daftar topik ~260px di kiri + utas diskusi flex-1 di kanan. Mobile: Daftar topik lalu buka utas penuh.",
    components: [
      "TemplateHeader",
      "TopicSidebarList",
      "ThreadMessageStream",
      "ReplyComposer",
    ],
    statePersistence:
      "Topik dan pesan milik pengguna dimulai kosong ([]) dan tersimpan persisten di penyimpanan lokal.",
    antiPatterns: [
      "Menampilkan obrolan palsu antar anggota tim fiktif di state awal.",
    ],
    rules: [
      {
        num: 1,
        text: "Setiap pesan memiliki stempel waktu nyata dan dapat ditandai sebagai keputusan atau tindak lanjut.",
      },
      {
        num: 2,
        text: "Mulai dari koleksi kosong dengan CTA buat topik diskusi pertama.",
      },
    ],
  },
  T21: {
    code: "T21",
    name: "Media Gallery & Lightbox Grid",
    category: "Galeri Media & Visual",
    family: "Visual & Media",
    summary:
      "Kurasi galeri visual dengan bar filter/sort yang terjaga, grid responsif, dan penampil lightbox beserta metadata item.",
    idealUseCases: [
      "Photo Gallery & Album Curation",
      "Moodboard & Visual Reference Library",
      "Receipt & Document Scan Gallery",
    ],
    anatomy: [
      "Header + Mode Koleksi / Album",
      "Filter & Sort Bar Permanen",
      "Grid Visual Responsif (2–4 Kolom)",
      "Lightbox Viewer & Metadata Panel",
    ],
    layoutProportions:
      "Desktop: Grid visual 3–4 kolom penuh; klik item membuka Lightbox overlay dengan panel metadata di samping. Mobile: Grid 2 kolom + lightbox layar penuh.",
    components: [
      "TemplateHeader",
      "GalleryFilterSortBar",
      "PhotoGalleryGrid",
      "MediaLightboxModal",
    ],
    statePersistence:
      "Urutan, pencarian, album, dan filter galeri wajib dipertahankan saat lightbox dibuka atau ditutup; galeri pengguna mulai kosong ([]).",
    antiPatterns: [
      "Mereset filter atau posisi scroll galeri saat pengguna menutup lightbox.",
      "Mengisi galeri pengguna awal dengan foto stok sebagai milik pengguna.",
    ],
    rules: [
      {
        num: 1,
        text: "Urutan, pencarian, dan filter galeri wajib tetap terjaga saat lightbox dibuka maupun ditutup kembali.",
      },
      {
        num: 2,
        text: "Saat galeri pengguna belum berisi aset, tampilkan empty state rapi dengan tombol unggah/tambah item.",
      },
      {
        num: 3,
        text: "Metadata (album, tag, catatan, EXIF) dapat disunting dan tersimpan persisten di penyimpanan lokal.",
      },
    ],
  },
  T22: {
    code: "T22",
    name: "Audio & Video Media Player",
    category: "Pemutar Media & Cue",
    family: "Visual & Media",
    summary:
      "Antarmuka pemutar audio/video dengan kontrol timeline, daftar bab/timecode, penanda cue, dan catatan terikat stempel waktu.",
    idealUseCases: [
      "Podcast Episode & Chapter Notes",
      "Focus Music & Cue Marker",
      "Lecture / Briefing Video Review",
    ],
    anatomy: [
      "Header + Daftar Koleksi Media",
      "Stage Pemutar + Kontrol Timeline",
      "Daftar Bab / Timecode Cue",
      "Catatan Terikat Stempel Waktu",
    ],
    layoutProportions:
      "Desktop: Pemutar & catatan timecode ~65% di kiri + daftar antrean/bab ~35% di kanan. Mobile: Pemutar di atas, bab & catatan di bawah.",
    components: [
      "TemplateHeader",
      "MediaTransportBar",
      "TimestampCueList",
      "TimecodeNotesPane",
    ],
    statePersistence:
      "Daftar media dan catatan timecode milik pengguna mulai dari [] dan tersimpan lokal di browser.",
    antiPatterns: [
      "Membuat tombol play aktif tanpa sumber media/audio valid atau feedback jelas.",
    ],
    rules: [
      {
        num: 1,
        text: "Setiap penanda bab/cue menyimpan format timecode jelas (mm:ss) dan dapat diedit atau dihapus.",
      },
      {
        num: 2,
        text: "State awal koleksi media pengguna adalah kosong dengan form tambah tautan/catatan media.",
      },
    ],
  },
  T23: {
    code: "T23",
    name: "Timer, Focus & Habit Tracker",
    category: "Fokus & Kebiasaan",
    family: "Edukasi & Sistem",
    summary:
      "Pelacak sesi fokus/timer (Pomodoro/stopwatch) dan rutinitas kebiasaan harian dengan preset durasi, log sesi nyata, dan pelacak streak jujur.",
    idealUseCases: [
      "Focus Timer & Deep Work Sessions",
      "Daily Habit & Worship Routine Tracker",
      "Health & Exercise Interval Timer",
    ],
    anatomy: [
      "Preset Timer / Pilihan Rutinitas",
      "Tampilan Timer Utama (tabular-nums)",
      "Grid Centang Kebiasaan Harian",
      "Riwayat Sesi & Streak Nyata",
    ],
    layoutProportions:
      "Desktop: Kartu timer/rutinitas utama di kiri (~50%) + log sesi & kalender kebiasaan di kanan (~50%).",
    components: [
      "TemplateHeader",
      "FocusTimerDial",
      "HabitCheckGrid",
      "SessionHistoryList",
    ],
    statePersistence:
      "Preset durasi timer (mis. 25/5 mnt) adalah konfigurasi katalog; riwayat sesi & streak mulai dari 0 dan tercatat otomatis saat sesi selesai.",
    antiPatterns: [
      "Menampilkan angka streak atau jam fokus palsu saat belum ada sesi tercatat.",
    ],
    rules: [
      {
        num: 1,
        text: "Preset durasi boleh tersedia bawaan, sedangkan daftar kebiasaan & riwayat sesi milik pengguna dimulai dari kosong/0.",
      },
      {
        num: 2,
        text: "Gunakan font monospace/tabular-nums agar angka detik tidak bergetar saat berjalan.",
      },
      {
        num: 3,
        text: "Sesi yang selesai langsung tersimpan ke penyimpanan lokal dan memperbarui total nyata.",
      },
    ],
  },
  T24: {
    code: "T24",
    name: "Knowledge Base & Reference Wiki",
    category: "Basis Pengetahuan & Wiki",
    family: "Edukasi & Sistem",
    summary:
      "Ensiklopedia/wiki terstruktur dengan pohon kategori di kiri, kolom baca referensi di tengah, pencarian kamus/glosarium, dan bookmark pribadi.",
    idealUseCases: [
      "Reference Library & Glossary",
      "Sharia Standards & Fatwa Directory",
      "Internal SOP & Playbook Wiki",
    ],
    anatomy: [
      "Search Bar Global Wiki",
      "Navigasi Kategori / Bab (Kiri)",
      "Kolom Baca Artikel / Referensi (Tengah)",
      "Daftar Isi & Bookmark Pribadi (Kanan)",
    ],
    layoutProportions:
      "Desktop: 3 kolom — Kategori ~220px, Artikel terpusat flex-1, Daftar isi ~200px. Mobile: Drawer kategori + artikel penuh.",
    components: [
      "TemplateHeader",
      "WikiCategoryTree",
      "ReferenceArticleView",
      "BookmarkToggle",
    ],
    statePersistence:
      "Artikel referensi publik boleh tersedia sebagai katalog baca; catatan/artikel buatan pengguna & daftar bookmark mulai kosong dan tersimpan lokal.",
    antiPatterns: [
      "Mencampur artikel referensi publik dengan catatan pribadi tanpa pembedaan label.",
    ],
    rules: [
      {
        num: 1,
        text: "Pisahkan jelas antara referensi publik/katalog bawaan dan catatan pribadi pengguna.",
      },
      {
        num: 2,
        text: "Dukung pencarian cepat judul, sinonim, dan kategori dengan highlight hasil yang jelas.",
      },
    ],
  },
  T25: {
    code: "T25",
    name: "Calculator & Scenario Modeler",
    category: "Kalkulator & Simulasi",
    family: "Analitik & Keuangan",
    summary:
      "Mesin simulasi numerik berbasis slider/input asumsi untuk memodelkan skenario best/base/worst case, proyeksi majemuk, dan sensitivitas.",
    idealUseCases: [
      "Compound Growth & Runway Modeler",
      "Fee Drag & Rebalance Simulator",
      "Break-Even & Pricing Sensitivity",
    ],
    anatomy: [
      "Panel Asumsi & Slider Parameter",
      "KPI Hasil Utama & Perbandingan Skenario",
      "Grafik Proyeksi / Tabel Sensitivitas",
      "Simpan Skenario ke Arsip Lokal",
    ],
    layoutProportions:
      "Desktop: Panel asumsi ~40% di kiri + hasil KPI & kurva proyeksi ~60% di kanan. Mobile: Parameter di atas, output di bawah.",
    components: [
      "TemplateHeader",
      "AssumptionSliderGroup",
      "ScenarioOutputCards",
      "ProjectionChart",
    ],
    statePersistence:
      "Hasil simulasi dihitung deterministik dari rumus nyata; skenario tersimpan milik pengguna mulai dari [] dan disimpan lokal.",
    antiPatterns: [
      "Menampilkan kurva proyeksi statis yang tidak merespons perubahan parameter input.",
    ],
    rules: [
      {
        num: 1,
        text: "Setiap perubahan input/slider wajib langsung menghitung ulang rumus dan memperbarui grafik tanpa jeda.",
      },
      {
        num: 2,
        text: "Tampilkan rumus/asumsi utama secara transparan agar hasil kalkulasi mudah diverifikasi.",
      },
      {
        num: 3,
        text: "Gunakan tabular-nums dan proteksi angka nol/pembagian nol agar tidak menghasilkan NaN/Infinity.",
      },
    ],
  },
  T26: {
    code: "T26",
    name: "Learning & Course Player",
    category: "Panduan & Kurikulum",
    family: "Edukasi & Sistem",
    summary:
      "Pemutar materi/panduan terstruktur dengan panggung pelajaran aktif di kiri dan daftar kurikulum serta pelacak progres di kanan.",
    idealUseCases: [
      "Estate & Governance Guide Player",
      "Learning & Skills Course Player",
      "Preparedness & Mini MBA Playbook",
    ],
    anatomy: [
      "Header + Persentase Progres Nyata",
      "Panel Kiri: Stage Materi / Panduan Aktif",
      "Panel Kanan: Daftar Kurikulum & Checklist",
      "Navigasi Pelajaran Sebelumnya / Berikutnya",
    ],
    layoutProportions:
      "Desktop: Stage materi ~65% di kiri + sidebar kurikulum ~35% di kanan. Mobile: Stage materi di atas, kurikulum di bawah.",
    components: [
      "TemplateHeader",
      "T26CoursePlayer",
      "LessonProgressHeader",
      "CurriculumRail",
    ],
    statePersistence:
      "Materi kurikulum/panduan tersedia sebagai referensi katalog; progres penyelesaian pengguna mulai dari 0% dan tersimpan di browser lokal.",
    antiPatterns: [
      "Menandai sebagian pelajaran sebagai sudah selesai di state awal pengguna baru.",
    ],
    rules: [
      {
        num: 1,
        text: "Referensi kurikulum/panduan publik boleh tersedia sebagai katalog belajar, sementara progres penyelesaian dimulai dari 0%.",
      },
      {
        num: 2,
        text: "Penandaan selesai (checklist/progres) per bab langsung memperbarui persentase progres dan tersimpan di browser lokal.",
      },
      {
        num: 3,
        text: "Perpindahan antar pelajaran menjaga posisi daftar kurikulum tetap sinkron dengan materi yang aktif.",
      },
    ],
  },
  T27: {
    code: "T27",
    name: "Import, Export & Data Sync",
    category: "Pertukaran & Cadangan Data",
    family: "Edukasi & Sistem",
    summary:
      "Antarmuka cadangan, impor/ekspor JSON/CSV, pratinjau validasi skema, serta status kejujuran penyimpanan lokal perangkat.",
    idealUseCases: [
      "Workspace Backup & Restore",
      "CSV / JSON Transaction Importer",
      "Portable Archive Exporter",
    ],
    anatomy: [
      "Status Penyimpanan Lokal Browser",
      "Dropzone / Picker File Impor + Validasi",
      "Pratinjau Data Sebelum Konfirmasi",
      "Tombol Ekspor & Reset Aman",
    ],
    layoutProportions:
      "Desktop: Kartu 2 kolom (Impor di kiri, Ekspor & Cadangan di kanan) + tabel pratinjau validasi di bawah.",
    components: [
      "TemplateHeader",
      "FileImportValidator",
      "ExportFormatCards",
      "StorageUsageSummary",
    ],
    statePersistence:
      "Membaca & menulis langsung ke storage lokal nyata; tampilkan jumlah record aktual sebelum ekspor/impor.",
    antiPatterns: [
      "Mengimpor file tanpa validasi skema atau menimpa data pengguna tanpa konfirmasi.",
    ],
    rules: [
      {
        num: 1,
        text: "Validasi format file dan tampilkan ringkasan jumlah record sebelum menerapkan impor.",
      },
      {
        num: 2,
        text: "Selalu nyatakan secara transparan bahwa data tersimpan lokal di browser ini.",
      },
    ],
  },
  T28: {
    code: "T28",
    name: "Workspace Search & Filter Hub",
    category: "Pencarian Lintas Modul",
    family: "Edukasi & Sistem",
    summary:
      "Pusat pencarian terpadu lintas koleksi dengan filter tipe record, sorotan kecocokan kata kunci, dan pratinjau cepat hasil.",
    idealUseCases: [
      "Global Command Search",
      "Cross-Module Records Finder",
      "Tag & Facet Explorer",
    ],
    anatomy: [
      "Input Pencarian Utama + Shortcut",
      "Filter Faset (Tipe, Kategori, Tanggal)",
      "Daftar Hasil Terkelompok + Highlight",
      "Pratinjau Cepat Hasil Terpilih",
    ],
    layoutProportions:
      "Desktop: Input penuh di atas, faset kiri ~220px + hasil tengah flex-1. Mobile: Input + chip faset scroll-x + hasil.",
    components: [
      "TemplateHeader",
      "FacetFilterRail",
      "GroupedSearchResults",
      "QuickPreviewCard",
    ],
    statePersistence:
      "Hasil pencarian hanya menampilkan record nyata milik pengguna atau katalog referensi resmi yang diberi label jelas.",
    antiPatterns: [
      "Mengembalikan hasil pencarian fiktif ketika koleksi pengguna kosong.",
    ],
    rules: [
      {
        num: 1,
        text: "Tampilkan empty state pencarian yang informatif bila tidak ada kecocokan.",
      },
      {
        num: 2,
        text: "Kelompokkan hasil berdasarkan modul/tipe dengan navigasi klik langsung ke item tujuan.",
      },
    ],
  },
  T29: {
    code: "T29",
    name: "Administration & Configuration",
    category: "Pengaturan & Kebijakan",
    family: "Edukasi & Sistem",
    summary:
      "Halaman konfigurasi aturan, batas, preferensi, alert, dan otomasi dengan navigasi seksi di kiri dan kontrol kebijakan/toggle di kanan.",
    idealUseCases: [
      "Spending Limits & Alert Rules",
      "Allocation Policy & Cadence Config",
      "Automation Rules & Security Audit Config",
      "Preferences & Watchlist Configuration",
    ],
    anatomy: [
      "TemplateHeader + Status Konfigurasi",
      "Panel Kiri: Navigasi Seksi Aturan",
      "Panel Kanan: Kontrol Kebijakan, Batas & Toggle",
      "Aksi Simpan / Reset ke Bawaan",
    ],
    layoutProportions:
      "Desktop: Sidebar seksi ~240px di kiri + form pengaturan kebijakan flex-1 di kanan. Mobile: Tab/dropdown seksi di atas + kontrol penuh.",
    components: [
      "TemplateHeader",
      "T29ConfigShell",
      "PolicyToggleRow",
      "ThresholdLimitInput",
    ],
    statePersistence:
      "Preferensi/baseline bawaan sistem boleh tampil sebagai konfigurasi awal; setiap perubahan kebijakan langsung tersimpan lokal dan bertahan lintas reload.",
    antiPatterns: [
      "Toggle atau batas angka yang kembali ke nilai awal setelah halaman di-refresh.",
      "Tidak menyediakan tombol reset aman ke konfigurasi bawaan.",
    ],
    rules: [
      {
        num: 1,
        text: "Konfigurasi awal/preferensi bawaan sistem boleh ditampilkan sebagai baseline, sedangkan aturan khusus pengguna disimpan lokal.",
      },
      {
        num: 2,
        text: "Setiap toggle, batas nominal, atau aturan jadwal harus segera berlaku dan persisten setelah reload.",
      },
      {
        num: 3,
        text: "Sediakan aksi reset aman dan indikasi jujur bahwa pengaturan hanya berlaku di perangkat/browser ini.",
      },
    ],
  },
  T30: {
    code: "T30",
    name: "Executive Print & Report Studio",
    category: "Laporan & Ekspor Eksekutif",
    family: "Analitik & Keuangan",
    summary:
      "Penyusun laporan ringkasan siap cetak/ekspor yang menggabungkan ringkasan eksekutif, tabel metrik nyata, dan tanda tangan/metadata periode.",
    idealUseCases: [
      "Monthly Financial / Wealth Report",
      "Board & Stakeholder Executive Summary",
      "Audit & Governance Report Sheet",
    ],
    anatomy: [
      "Toolbar Periode, Bagian Laporan & Cetak/Ekspor",
      "Lembar Laporan Terpusat (A4/Editorial)",
      "Blok Ringkasan KPI & Tabel Data Nyata",
      "Footer Metadata Tanggal & Sumber Lokal",
    ],
    layoutProportions:
      "Desktop: Panel pengatur seksi ~260px di kiri + lembar pratinjau laporan terpusat di kanan. Mobile: Pratinjau responsif + tombol ekspor.",
    components: [
      "TemplateHeader",
      "ReportSectionToggles",
      "PrintableReportSheet",
      "ExportPrintActions",
    ],
    statePersistence:
      "Seluruh angka laporan ditarik langsung dari koleksi data nyata pengguna (tampilkan 0 / belum ada data bila kosong).",
    antiPatterns: [
      "Mencetak angka contoh atau narasi kinerja palsu di dalam lembar laporan.",
    ],
    rules: [
      {
        num: 1,
        text: "Seluruh angka dan tabel di lembar laporan wajib bersumber langsung dari data tersimpan pengguna.",
      },
      {
        num: 2,
        text: "Sertakan periode laporan, tanggal pembuatan, dan catatan bahwa sumber data bersifat lokal.",
      },
    ],
  },
  HUB: {
    code: "HUB",
    name: "Workspace Hub & Module Grid",
    category: "Halaman Laman Utama",
    family: "Navigasi Hub",
    summary:
      "Laman utama workspace berisi pillbar filter kategori di header atas dan grid kartu modul dengan opsi kartu terintegrasi 2:3.",
    idealUseCases: [
      "Spectrum: Finance and Wealth",
      "MBA & MPA Workspace Hubs",
      "Islam: Principles, Sharia, and Ethics",
      "Personal Life, Family, Creative, Research & Phase Hubs",
    ],
    anatomy: [
      "HeaderNavPills (Filter Kategori Atas)",
      "Judul Laman Workspace",
      "Grid Kartu Modul (4 Kolom Desktop)",
      "CardMoreMenu Terintegrasi (2:3 Kotak)",
    ],
    layoutProportions:
      "Desktop: Grid 4 kolom dengan tinggi kartu seimbang + panel opsi 2:3 menyatu di kanan dalam kartu. Mobile: Grid 1–2 kolom.",
    components: [
      "ShellHeader",
      "HeaderNavPills",
      "MBACard",
      "CardMoreMenu",
      "ExpandedCardFloatingModal",
    ],
    statePersistence:
      "Pin kartu, warna/gambar icon, filter komponen kartu, dan perpindahan laman tersimpan lokal per workspace.",
    antiPatterns: [
      "Membuat 2 layer halaman daftar menu saat halaman sudah memiliki pillbar fitur.",
      "Membiarkan menu opsi kartu meluber sebagai popup terpisah keluar dari kotak kartu.",
    ],
    rules: [
      {
        num: 1,
        text: "Pillbar di kanan atas menyaring kategori kartu secara langsung tanpa berpindah halaman (1 layer langsung ke modul).",
      },
      {
        num: 2,
        text: "Setiap kartu modul menampilkan akses cepat komponen (Features/Tools/Records/dll.) dan panel opsi 2:3 di dalam kotak.",
      },
      {
        num: 3,
        text: "Setiap modul yang dibuka dari laman ini mengikuti standar template T01–T30 yang tercatat otomatis di tombol Info ini.",
      },
    ],
  },
};

export const ORDERED_TEMPLATE_CODES: string[] = [
  "T01",
  "T02",
  "T03",
  "T04",
  "T05",
  "T06",
  "T07",
  "T08",
  "T09",
  "T10",
  "T11",
  "T12",
  "T13",
  "T14",
  "T15",
  "T16",
  "T17",
  "T18",
  "T19",
  "T20",
  "T21",
  "T22",
  "T23",
  "T24",
  "T25",
  "T26",
  "T27",
  "T28",
  "T29",
  "T30",
  "HUB",
];

/**
 * Ekstrak seluruh kode template (mis. T01, T08, T29) dari string templateCode.
 */
export function extractTemplateCodes(raw?: string | null): string[] {
  if (!raw) return [];
  const matches = raw.match(/\bT(?:0[1-9]|[12][0-9]|30)\b/g);
  if (!matches || matches.length === 0) return [];
  return Array.from(new Set(matches));
}

interface StandaloneRouteRule {
  match: (pathname: string, params: URLSearchParams) => boolean;
  resolve: (pathname: string, params: URLSearchParams) => ResolvedPageTemplateContext;
}

const STANDALONE_ROUTE_RULES: StandaloneRouteRule[] = [
  // Creative / Non-White Apps query routes
  {
    match: (_p, params) => params.get("app") === "design",
    resolve: () => ({
      title: "Design Workspace",
      subtitle: "Editor visual multi-halaman untuk mengatur objek, lapisan, dan properti",
      breadcrumb: "MA: Master of Arts · Design",
      templateCode: "T15 Visual Studio & Properties Editor",
    }),
  },
  {
    match: (_p, params) => params.get("app") === "writing",
    resolve: () => ({
      title: "Writing Workspace",
      subtitle: "Editor naskah berblok dengan cover, outline otomatis, dan komentar editorial",
      breadcrumb: "Creative Workspace · Writing",
      templateCode: "T02 Document & Content Editor",
    }),
  },
  {
    match: (_p, params) => params.get("app") === "ideas",
    resolve: () => ({
      title: "Creative Ideas",
      subtitle: "Formulir terstruktur, kalkulasi prioritas, dan pratinjau brief ide kreatif",
      breadcrumb: "Creative Workspace · Ideas",
      templateCode: "T07 Structured Form & Preview",
    }),
  },
  {
    match: (_p, params) => params.get("app") === "photography",
    resolve: () => ({
      title: "Photo Gallery",
      subtitle: "Katalog galeri foto, kurasi album, lightbox, dan metadata EXIF",
      breadcrumb: "Creative Workspace · Photography",
      templateCode: "T21 Media Gallery & Lightbox Grid",
    }),
  },
  {
    match: (_p, params) =>
      ["movies", "music", "podcasts", "games"].includes(params.get("app") || ""),
    resolve: (_p, params) => {
      const app = params.get("app") || "";
      const titles: Record<string, string> = {
        movies: "Film Library",
        music: "Music Library",
        podcasts: "Podcast Library",
        games: "Interactive Games",
      };
      return {
        title: titles[app] || "Media Collection",
        subtitle: "Katalog koleksi media & kurasi dengan search, filter, sort, dan inspector detail",
        breadcrumb: "Creative Workspace · Library",
        templateCode: "T03 Collection & Master-Detail",
      };
    },
  },
  // Wealth Spectrum 1-layer pillbar routes
  {
    match: (p) =>
      p.startsWith("/wealth-spectrum/") ||
      p.startsWith("/surety") ||
      p.startsWith("/flow") ||
      p.startsWith("/build") ||
      p.startsWith("/grow") ||
      p.startsWith("/legacy"),
    resolve: (p) => ({
      title: "Spectrum: Finance and Wealth Module",
      subtitle: "Halaman fitur finansial spesifik 1-layer yang terhubung langsung dengan pillbar atas",
      breadcrumb: `Spectrum: Finance and Wealth · ${p}`,
      templateCode: "T01 Dashboard & Analytics · T08 Metrics & Transaction Ledger",
    }),
  },
  // Islamic & Sharia sub-modules via ?module=...
  {
    match: (p, params) =>
      p === "/islamic-principles-and-sharia-values" &&
      ["islamic-principles-and-ethics", "islamic-business-ethics"].includes(
        params.get("module") || ""
      ),
    resolve: (_p, params) => {
      const tab = params.get("tab") || "";
      const isAssessment = tab === "assessment";
      return {
        title: isAssessment ? "Ethical Assessment Tool" : "Islamic Principles & Ethics",
        subtitle: "Panduan prinsip syariah, etika bisnis Islami, dan penilaian kepatuhan etika",
        breadcrumb: "Islam: Principles, Sharia, and Ethics",
        templateCode: isAssessment
          ? "T07 Structured Form & Preview"
          : "T02 Document & Content Editor",
      };
    },
  },
  {
    match: (p, params) =>
      p === "/islamic-principles-and-sharia-values" &&
      ["sharia-governance-and-audit", "sharia-standards-and-fatwa"].includes(
        params.get("module") || ""
      ),
    resolve: (_p, params) => {
      const tab = params.get("tab") || "dashboard";
      const code =
        tab === "audit-workflow"
          ? "T04 Kanban & Pipeline Board"
          : tab === "dashboard"
            ? "T01 Dashboard & Analytics"
            : "T03 Collection & Master-Detail";
      return {
        title: "Sharia Governance & Standards",
        subtitle: "Tata kelola, papan audit syariah, register kepatuhan, dan direktori standar",
        breadcrumb: "Islam: Principles, Sharia, and Ethics",
        templateCode: code,
      };
    },
  },
  {
    match: (p, params) =>
      p === "/islamic-principles-and-sharia-values" && params.get("module") === "sharia-records",
    resolve: () => ({
      title: "Sharia Records",
      subtitle: "Pencatatan dan dokumentasi transaksi serta arsip kepatuhan syariah",
      breadcrumb: "Islam: Principles, Sharia, and Ethics",
      templateCode: "T03 Collection & Master-Detail",
    }),
  },
  // Direct standalone app paths
  {
    match: (p) => p === "/task-manager" || p.startsWith("/task-manager/"),
    resolve: () => ({
      title: "Task Manager",
      subtitle: "Pengelolaan daftar tugas, prioritas, tenggat, dan bulk selection",
      breadcrumb: "Productivity Workspace · Tasks",
      templateCode: "T03 Collection & Master-Detail",
    }),
  },
  {
    match: (p) => p === "/documents" || p.startsWith("/documents/"),
    resolve: () => ({
      title: "Documents",
      subtitle: "Pusat dokumen dan arsip digital terstruktur dengan side inspector",
      breadcrumb: "Workspace · Documents",
      templateCode: "T03 Collection & Master-Detail",
    }),
  },
  {
    match: (p) => p === "/database" || p.startsWith("/database/"),
    resolve: () => ({
      title: "Database Manager",
      subtitle: "Basis data terstruktur, tabel koleksi dinamis, dan record inspector",
      breadcrumb: "Workspace · Database",
      templateCode: "T03 Collection & Master-Detail",
    }),
  },
  {
    match: (p) => p === "/deliverable-manager",
    resolve: () => ({
      title: "Deliverable Manager",
      subtitle: "Pelacakan serah terima deliverable proyek dan multi-select status",
      breadcrumb: "Productivity Workspace · Deliverables",
      templateCode: "T03 Collection & Master-Detail",
    }),
  },
  {
    match: (p) => p === "/collaboration",
    resolve: () => ({
      title: "Collaboration Hub",
      subtitle: "Ruang kolaborasi tim lintas divisi berbasis papan tahapan",
      breadcrumb: "Productivity Workspace · Collaboration",
      templateCode: "T04 Kanban & Pipeline Board",
    }),
  },
  {
    match: (p) => p === "/goal-manager",
    resolve: () => ({
      title: "Goal Manager",
      subtitle: "Penetapan OKR, sasaran, dan pipeline pencapaian terukur",
      breadcrumb: "Productivity Workspace · Goals",
      templateCode: "T04 Kanban & Pipeline Board",
    }),
  },
  {
    match: (p) => p === "/workflow-manager",
    resolve: () => ({
      title: "Workflow Manager",
      subtitle: "Desain papan alur kerja dan tahapan eksekusi operasional",
      breadcrumb: "Productivity Workspace · Workflow",
      templateCode: "T04 Kanban & Pipeline Board",
    }),
  },
  {
    match: (p) => p === "/schedule-manager",
    resolve: () => ({
      title: "Schedule Manager",
      subtitle: "Pengaturan jadwal publikasi, kalender operasional, dan slot harian",
      breadcrumb: "Productivity Workspace · Schedule",
      templateCode: "T05 Calendar & Scheduling",
    }),
  },
  {
    match: (p) => p === "/milestone-manager",
    resolve: () => ({
      title: "Milestone Manager",
      subtitle: "Pemantauan pencapaian fase proyek di atas sumbu waktu",
      breadcrumb: "Productivity Workspace · Milestones",
      templateCode: "T13 Timeline & Roadmap Canvas",
    }),
  },
  {
    match: (p) => p.includes("ticket-desk") || p.includes("ticketing"),
    resolve: () => ({
      title: "Ticket Desk",
      subtitle: "Antrean tiket layanan, thread balasan, assignee, dan pemantauan SLA",
      breadcrumb: "Operations · Support Desk",
      templateCode: "T19 Inbox, Ticket Desk & SLA Queue",
    }),
  },
  {
    match: (p) => p.includes("meeting-minutes") || p.includes("meeting-resolutions"),
    resolve: (p) => ({
      title: p.includes("resolutions") ? "Meeting Resolutions" : "Meeting Minutes",
      subtitle: "Koleksi notulen dan keputusan rapat dengan filter & detail inspector",
      breadcrumb: "Governance · Meetings",
      templateCode: "T03 Collection & Master-Detail",
    }),
  },
  {
    match: (p) => p.includes("incident-log"),
    resolve: () => ({
      title: "Incident Log",
      subtitle: "Pencatatan insiden operasional, tingkat keparahan, dan status tindak lanjut",
      breadcrumb: "Operations · Incidents",
      templateCode: "T03 Collection & Master-Detail",
    }),
  },
  {
    match: (p) => p.includes("innovations"),
    resolve: () => ({
      title: "Innovations Hub",
      subtitle: "Koleksi inisiatif inovasi, evaluasi dampak, dan inspector detail",
      breadcrumb: "Strategy · Innovations",
      templateCode: "T03 Collection & Master-Detail",
    }),
  },
  {
    match: (p) => p.startsWith("/syariah/akad") || p.startsWith("/syariah/terlarang"),
    resolve: (p) => ({
      title: p.startsWith("/syariah/akad") ? "Akad & Muamalah Syariah" : "Prinsip Terlarang Syariah",
      subtitle: "Referensi akad komersial/sosial serta simulasi & pencatatan kepatuhan syariah",
      breadcrumb: "Islam: Principles, Sharia, and Ethics",
      templateCode: "T07 Structured Form & Preview · T26 Learning & Course Player",
    }),
  },
  {
    match: (p) => p === "/100-komoditas",
    resolve: () => ({
      title: "Monitor Price & Komoditas",
      subtitle: "Pemantauan harga aset, komoditas, dan daftar efek syariah",
      breadcrumb: "Market Intelligence",
      templateCode: "T01 Dashboard & Analytics · T03 Collection & Master-Detail",
    }),
  },
  {
    match: (p) =>
      p === "/value-treated" || p === "/valuetreated" || p === "/applied-value" || p === "/kurasi",
    resolve: () => ({
      title: "Applied Value Framework",
      subtitle: "Kurasi kerangka kerja nilai terapan dan referensi keputusan bisnis",
      breadcrumb: "Applied Value",
      templateCode: "T26 Learning & Course Player · T03 Collection & Master-Detail",
    }),
  },
];

/**
 * Fallback resolver untuk halaman modul yang tidak memakai <TemplateHeader>
 * maupun halaman Workspace Hub / Launcher.
 */
export function resolveRouteTemplateFallback(
  pathname: string,
  search: string,
  currentMode: string
): ResolvedPageTemplateContext {
  const params = new URLSearchParams(search || "");

  for (const rule of STANDALONE_ROUTE_RULES) {
    if (rule.match(pathname, params)) {
      return rule.resolve(pathname, params);
    }
  }

  // Cek apakah sedang berada di halaman Workspace Hub (Launcher / /w/* / slug utama)
  const isHome = pathname === "/" || pathname === "";
  const matchedWorkspace = UNIFIED_WORKSPACES.find((ws) => {
    if (isHome) {
      return ws.modeId === currentMode || ws.id === currentMode;
    }
    return (
      pathname === ws.routePath ||
      pathname === `/w/${ws.id}` ||
      pathname === `/${ws.modeId}`
    );
  });

  if (matchedWorkspace) {
    return {
      title: matchedWorkspace.labelEn,
      subtitle: matchedWorkspace.description,
      breadcrumb: `Workspace Hub · ${matchedWorkspace.defaultBadge}`,
      templateCode: "HUB Workspace Hub & Module Grid",
      isWorkspaceHub: true,
    };
  }

  if (
    (isHome && currentMode === "phase_side") ||
    pathname === "/w/mode_phase_side" ||
    pathname === "/phase-side"
  ) {
    return {
      title: "Phase: Self-Mutual-Organization",
      subtitle: "Pemetaan fase pengembangan dari level diri, kolaborasi mutual, hingga organisasi",
      breadcrumb: "Workspace Hub · Phase",
      templateCode: "HUB Workspace Hub & Module Grid",
      isWorkspaceHub: true,
    };
  }

  // Fallback umum untuk rute modul lainnya (non-white apps / finansial / kalkulator / sub-halaman)
  const cleanSegment = pathname
    .split("/")
    .filter(Boolean)
    .pop()
    ?.replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return {
    title: cleanSegment || "Halaman Modul",
    subtitle: "Halaman modul aktif dengan pillbar navigasi fitur dan penyimpanan lokal browser",
    breadcrumb: pathname || "/",
    templateCode: "T03 Collection & Master-Detail",
  };
}
