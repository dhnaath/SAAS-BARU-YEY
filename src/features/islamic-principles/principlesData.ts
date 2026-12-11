import {
  AlignmentStatus,
  AssessmentDimensionScore,
  AssessmentTemplate,
  EthicalAssessmentRecord,
  EthicsChapter,
  MaqasidPillar,
  PrincipleDomain,
  PrincipleItem,
  StudyNoteRecord,
} from "./types";

export const PRINCIPLE_DOMAINS: PrincipleDomain[] = [
  "Kaidah Pokok",
  "Muamalah & Akad",
  "Risiko & Keadilan",
  "Adat & Kepastian",
];

/**
 * Public scholarly reference catalog (AGENTS.md §3: public references retained).
 */
export const ISLAMIC_PRINCIPLES_CATALOG: PrincipleItem[] = [
  {
    id: "qa-01",
    code: "QF-01",
    title: "Segala Perkara Tergantung Niat & Tujuannya",
    arabicTranslit: "Al-Umuru bi Maqasidiha",
    arabicScript: "الأمور بمقاصدها",
    domain: "Kaidah Pokok",
    conciseMeaning:
      "Penilaian suatu transaksi dan kebijakan bisnis tidak hanya dilihat dari nama akadnya, melainkan dari substansi tujuan dan konsekuensi nyatanya.",
    explanation:
      "Dalam fikih muamalah, substansi dan maksud yang disepakati para pihak lebih diutamakan daripada sekadar istilah formal (al-'ibrah fil-'uqud bil-maqasid wal-ma'ani la bil-alfazh wal-mabani). Kaidah ini mencegah rekayasa kontrak yang secara label tampak sesuai tetapi substansinya menyimpang.",
    sourceReference: "Kaidah Fiqhiyyah Kubra ke-1 · Majallah al-Ahkam al-'Adliyyah Pasal 2–3",
    businessApplications: [
      "Meninjau perjanjian kemitraan dari struktur pembagian risiko riil, bukan hanya judul kontrak.",
      "Memastikan program promo atau biaya administrasi tidak menyamarkan bunga pinjaman.",
      "Menyelaraskan tujuan produk dengan manfaat nyata bagi pengguna, bukan manipulasi klik.",
    ],
    cautionNotes: [
      "Niat baik tidak membenarkan mekanisme transaksi yang dilarang; substansi dan prosedur harus sama-sama benar.",
    ],
  },
  {
    id: "qa-02",
    code: "QF-02",
    title: "Keyakinan Tidak Gugur oleh Keraguan",
    arabicTranslit: "Al-Yaqinu la Yuzalu bisy-Syakk",
    arabicScript: "اليقين لا يزال بالشك",
    domain: "Adat & Kepastian",
    conciseMeaning:
      "Status hukum, kepemilikan aset, atau kewajiban finansial yang telah pasti hanya berubah bila ada bukti baru yang setara kepastiannya.",
    explanation:
      "Kaidah ini menjadi fondasi pembuktian audit, dokumentasi akad, dan pencatatan hak-kewajiban. Selama belum ada bukti pelunasan atau pengalihan hak yang sah, kewajiban dan kepemilikan tetap berpegang pada catatan awal yang terverifikasi.",
    sourceReference: "Kaidah Fiqhiyyah Kubra ke-2 · Majallah al-Ahkam al-'Adliyyah Pasal 4",
    businessApplications: [
      "Mewajibkan bukti serah terima barang/jasa tertulis sebelum pengakuan pendapatan.",
      "Menjaga rekam jejak perubahan harga, revisi kontrak, dan persetujuan klien secara tertelusur.",
      "Tidak membatalkan hak mitra atau karyawan berdasarkan asumsi tanpa verifikasi data.",
    ],
    cautionNotes: [
      "Keraguan dalam spesifikasi objek akad (gharar) harus diselesaikan sebelum akad ditandatangani.",
    ],
  },
  {
    id: "qa-03",
    code: "QF-03",
    title: "Kesulitan Mendatangkan Kemudahan",
    arabicTranslit: "Al-Masyaqqatu Tajlibut-Taysir",
    arabicScript: "المشقة تجلب التيسير",
    domain: "Kaidah Pokok",
    conciseMeaning:
      "Dalam kondisi kesulitan nyata di luar kemampuan normal, syariah membuka ruang kelonggaran yang terukur dan proporsional.",
    explanation:
      "Prinsip kemudahan mendorong solusi restrukturisasi yang manusiawi—seperti penjadwalan ulang piutang tanpa denda berlipat ketika mitra mengalami keadaan kahar (force majeure), selama tetap berada dalam koridor kejujuran dan verifikasi.",
    sourceReference: "Kaidah Fiqhiyyah Kubra ke-3 · QS. Al-Baqarah (2): 185 & 280",
    businessApplications: [
      "Menyediakan mekanisme penjadwalan ulang (rescheduling) tanpa bunga majemuk bagi mitra terdampak musibah.",
      "Menyederhanakan prosedur layanan agar tidak membebani pelanggan secara berlebihan.",
    ],
    cautionNotes: [
      "Keringanan berlaku proporsional sesuai kadar kesulitan (adh-dharuratu tuqaddaru bi qadriha), bukan alasan untuk mengabaikan akad.",
    ],
  },
  {
    id: "qa-04",
    code: "QF-04",
    title: "Kemudaratan Harus Dihilangkan",
    arabicTranslit: "Adh-Dhararu Yuzalu",
    arabicScript: "الضرر يزال",
    domain: "Risiko & Keadilan",
    conciseMeaning:
      "Tidak boleh menimbulkan bahaya bagi diri sendiri maupun pihak lain (la dharara wa la dhirar), dan dampak merugikan wajib dicegah atau diperbaiki.",
    explanation:
      "Menolak kerusakan lebih didahulukan daripada meraih keuntungan jangka pendek (dar'ul mafasid muqaddamun 'ala jalbil mashalih). Dalam bisnis, hal ini meliputi keselamatan produk, keamanan data pengguna, kelestarian lingkungan, dan keadilan persaingan.",
    sourceReference: "Kaidah Fiqhiyyah Kubra ke-4 · Hadits Riwayat Ibnu Majah & Malik",
    businessApplications: [
      "Menarik atau memperbaiki produk yang berpotensi membahayakan konsumen meski mengurangi margin kuartal berjalan.",
      "Melindungi privasi dan data pelanggan dari penyalahgunaan atau penjualan tanpa persetujuan jelas.",
      "Mencegah limbah operasional merugikan warga sekitar.",
    ],
    cautionNotes: [
      "Menghilangkan satu mudarat tidak boleh dilakukan dengan menciptakan mudarat lain yang setara atau lebih besar.",
    ],
  },
  {
    id: "qa-05",
    code: "QF-05",
    title: "Adat & Praktik Lazim Dapat Menjadi Rujukan",
    arabicTranslit: "Al-'Adatu Muhakkamah",
    arabicScript: "العادة محكمة",
    domain: "Adat & Kepastian",
    conciseMeaning:
      "Kebiasaan industri atau standar dagang yang berlaku umum ('urf shahih) diakui sebagai rujukan selama tidak bertentangan dengan prinsip syariah.",
    explanation:
      "Standar akuntansi, termin pengiriman logistik (Incoterms), masa garansi wajar, serta standar kualitas industri yang dikenal luas di masyarakat menjadi pelengkap kontrak ketika detail teknis tidak disebutkan secara eksplisit.",
    sourceReference: "Kaidah Fiqhiyyah Kubra ke-5 · Majallah al-Ahkam al-'Adliyyah Pasal 36",
    businessApplications: [
      "Mengacu pada standar kualitas dan SLA industri yang wajar dalam sengketa spesifikasi layanan.",
      "Menggunakan format pelaporan keuangan transparan sesuai standar berlaku (PSAK Syariah / AAOIFI).",
    ],
    cautionNotes: [
      "Kebiasaan pasar yang mengandung riba, suap, atau penipuan ('urf fasid) tidak dapat dibenarkan meski umum dilakukan.",
    ],
  },
  {
    id: "qa-06",
    code: "QF-06",
    title: "Hukum Asal Muamalah Adalah Boleh",
    arabicTranslit: "Al-Ashlu fil-Mu'amalat al-Ibahah",
    arabicScript: "الأصل في المعاملات الإباحة",
    domain: "Muamalah & Akad",
    conciseMeaning:
      "Inovasi model bisnis, teknologi, dan bentuk kontrak pada dasarnya dibolehkan selama tidak melanggar larangan syariah.",
    explanation:
      "Kaidah ini memberi ruang luas bagi kreativitas ekonomi dan inovasi digital. Batasannya jelas: bebas dari riba (tambahan tanpa imbalan riil), gharar (ketidakjelasan berlebihan), maysir (spekulasi judi), tadlis (penipuan), dan objek haram.",
    sourceReference: "Kaidah Fikih Muamalah · Ibn Taimiyah, Majmu' al-Fatawa",
    businessApplications: [
      "Merancang model langganan SaaS, lisensi digital, atau marketplace berbasis ujrah/fee yang transparan.",
      "Mengembangkan inovasi produk baru dengan checklist filter larangan sejak tahap desain.",
    ],
    cautionNotes: [
      "Untuk struktur instrumen keuangan baru yang kompleks, tetap diperlukan penelaahan ahli syariah / DPS.",
    ],
  },
  {
    id: "qa-07",
    code: "QF-07",
    title: "Keuntungan Beriringan dengan Risiko Riil",
    arabicTranslit: "Al-Ghunmu bil-Ghurmi",
    arabicScript: "الغنم بالغرم",
    domain: "Risiko & Keadilan",
    conciseMeaning:
      "Hak memperoleh imbal hasil usaha selalu sebanding dengan kesediaan menanggung risiko usaha secara adil.",
    explanation:
      "Berbeda dari skema bunga tetap yang membebankan seluruh risiko kepada peminjam, prinsip al-ghunmu bil-ghurmi dan al-kharaju bidh-dhaman menuntut keadilan: pihak yang berhak atas laba juga berbagi tanggung jawab atas risiko kepemilikan atau kegagalan usaha yang wajar.",
    sourceReference: "Majallah al-Ahkam al-'Adliyyah Pasal 85 & 87",
    businessApplications: [
      "Menyusun skema bagi hasil usaha (mudharabah/musyarakah) berdasarkan realisasi laba-rugi, bukan janji persentase tetap.",
      "Memastikan penjual menanggung risiko barang sebelum diserahterimakan secara sah kepada pembeli.",
    ],
    cautionNotes: [
      "Kelalaian atau kecurangan pengelola (ta'addi/taqshir) tetap menjadi tanggung jawab pihak yang lalai.",
    ],
  },
  {
    id: "qa-08",
    code: "QF-08",
    title: "Kejelasan & Kerelaan Para Pihak (Antaradhin)",
    arabicTranslit: "At-Taradhi wa Raf'ul-Gharar",
    arabicScript: "التراضي ورفع الغرر",
    domain: "Muamalah & Akad",
    conciseMeaning:
      "Transaksi yang sah berdiri di atas persetujuan sukarela (saling rela) yang didukung informasi harga, objek, dan syarat yang jelas.",
    explanation:
      "Kerelaan sejati tidak mungkin terwujud bila ada informasi tersembunyi, biaya terselubung, atau paksaan. Transparansi syarat sejak awal melindungi semua pihak dari sengketa di kemudian hari.",
    sourceReference: "QS. An-Nisa (4): 29",
    businessApplications: [
      "Menampilkan rincian total biaya, jadwal pengiriman, dan kebijakan pengembalian secara jelas sebelum pembayaran.",
      "Menghindari pola antarmuka manipulatif (dark patterns) seperti langganan otomatis tersembunyi.",
    ],
    cautionNotes: [
      "Persetujuan tertulis yang diperoleh melalui informasi menyesatkan tetap cacat secara etis.",
    ],
  },
];

export const MAQASID_PILLARS: MaqasidPillar[] = [
  {
    id: "hifzh-din",
    code: "M-01",
    name: "Penjagaan Agama & Integritas Nilai",
    arabicName: "Hifzh ad-Din (حفظ الدين)",
    focus: "Kejujuran spiritual, kepatuhan nilai, dan kebebasan beribadah dalam ekosistem kerja.",
    summary:
      "Memastikan tujuan usaha, produk, dan budaya organisasi tidak mengorbankan prinsip keyakinan, kejujuran, serta kewajiban ibadah para pemangku kepentingan.",
    tiers: {
      Daruriyyat:
        "Menghindari sumber pendapatan, produk, dan akad yang jelas dilarang serta menjaga ruang pelaksanaan ibadah wajib bagi tim.",
      Hajiyyat:
        "Menyediakan pedoman kepatuhan nilai internal, akses konsultasi syariah, dan fleksibilitas jadwal ibadah yang tertata.",
      Tahsiniyyat:
        "Menumbuhkan budaya kerja penuh keteladanan, adab komunikasi yang santun, dan kontribusi sosial berkelanjutan.",
    },
    businessCheckpoints: [
      "Sumber modal, lini produk, dan mitra utama bebas dari aktivitas terlarang.",
      "Kebijakan jam kerja dan fasilitas menghormati waktu ibadah karyawan.",
      "Klaim pemasaran jujur dan tidak mengeksploitasi simbol agama secara manipulatif.",
    ],
    warningSignals: [
      "Target penjualan mendorong tim menyembunyikan cacat produk atau syarat biaya.",
      "Ketergantungan pada pendanaan berbunga tanpa rencana transisi bertahap.",
    ],
  },
  {
    id: "hifzh-nafs",
    code: "M-02",
    name: "Penjagaan Jiwa & Keselamatan",
    arabicName: "Hifzh an-Nafs (حفظ النفس)",
    focus: "Kesehatan fisik, keselamatan kerja, kesejahteraan mental, dan mutu aman bagi konsumen.",
    summary:
      "Menempatkan keselamatan manusia—pekerja, pelanggan, dan masyarakat sekitar—di atas pertimbangan penghematan biaya atau kecepatan rilis.",
    tiers: {
      Daruriyyat:
        "Memenuhi standar keselamatan kerja (K3), keamanan pangan/produk, serta upah layak untuk kebutuhan hidup dasar.",
      Hajiyyat:
        "Menyediakan perlindungan kesehatan (takaful/jaminan), jam kerja wajar, dan kanal pelaporan insiden keselamatan.",
      Tahsiniyyat:
        "Membangun lingkungan kerja ergonomis, dukungan keseimbangan hidup, dan program pencegahan kelelahan kerja.",
    },
    businessCheckpoints: [
      "Produk/layanan melewati uji keamanan sebelum dipasarkan.",
      "Beban kerja tim tidak melampaui batas kesehatan fisik dan mental.",
      "Dampak lingkungan operasional tidak membahayakan kesehatan warga sekitar.",
    ],
    warningSignals: [
      "Pemotongan biaya produksi yang menurunkan standar keselamatan.",
      "Budaya lembur kronis tanpa kompensasi atau pemulihan yang adil.",
    ],
  },
  {
    id: "hifzh-aql",
    code: "M-03",
    name: "Penjagaan Akal & Literasi",
    arabicName: "Hifzh al-'Aql (حفظ العقل)",
    focus: "Kebenaran informasi, pengembangan kompetensi, serta pencegahan konten/mekanisme adiktif merusak.",
    summary:
      "Menjaga kejernihan berpikir pelanggan dan tim melalui informasi yang akurat, edukasi berkelanjutan, serta desain produk yang tidak merusak daya nalar.",
    tiers: {
      Daruriyyat:
        "Menolak produk yang merusak akal, disinformasi yang disengaja, atau desain kecanduan manipulatif (seperti skema judi terselubung).",
      Hajiyyat:
        "Menyediakan dokumentasi jelas, pelatihan keterampilan bagi tim, dan informasi risiko produk yang mudah dipahami.",
      Tahsiniyyat:
        "Berinvestasi dalam riset, literasi publik, dan peningkatan kualitas pengetahuan di bidang industri.",
    },
    businessCheckpoints: [
      "Dokumentasi syarat produk ditulis dengan bahasa yang mudah dipahami konsumen awam.",
      "Fitur digital tidak dirancang memakai mekanisme taruhan/lootbox spekulatif.",
      "Tim memperoleh ruang belajar dan peningkatan kompetensi secara berkala.",
    ],
    warningSignals: [
      "Strategi retensi bergantung pada kecemasan buatan (FOMO manipulatif) atau informasi menyesatkan.",
    ],
  },
  {
    id: "hifzh-nasl",
    code: "M-04",
    name: "Penjagaan Keturunan, Keluarga & Martabat",
    arabicName: "Hifzh an-Nasl wal-'Irdh (حفظ النسل والعرض)",
    focus: "Kehormatan pribadi, perlindungan privasi data, kesejahteraan keluarga, dan keberlanjutan generasi.",
    summary:
      "Melindungi martabat manusia, ruang privasi, harmoni keluarga pekerja, serta tanggung jawab ekologis bagi generasi mendatang.",
    tiers: {
      Daruriyyat:
        "Melindungi data pribadi, mencegah pelecehan/eksploitasi, dan menjaga keamanan konten bagi anak serta keluarga.",
      Hajiyyat:
        "Kebijakan ramah keluarga (cuti melahirkan/keluarga), kontrak kerja bermartabat, dan perlindungan reputasi pihak lain.",
      Tahsiniyyat:
        "Kontribusi positif bagi pendidikan keluarga, komunitas, dan keberlanjutan lingkungan jangka panjang.",
    },
    businessCheckpoints: [
      "Data pribadi pelanggan hanya dikumpulkan sesuai kebutuhan dan dijaga keamanannya.",
      "Komunikasi merek menghormati martabat manusia dan tidak merendahkan kelompok mana pun.",
      "Kebijakan SDM mendukung keseimbangan tanggung jawab keluarga.",
    ],
    warningSignals: [
      "Monetisasi data pribadi tanpa izin eksplisit atau kebijakan kerja yang mengabaikan kondisi darurat keluarga.",
    ],
  },
  {
    id: "hifzh-mal",
    code: "M-05",
    name: "Penjagaan Harta & Keadilan Ekonomi",
    arabicName: "Hifzh al-Mal (حفظ المال)",
    focus: "Transparansi pengelolaan aset, sirkulasi kekayaan produktif, dan perlindungan dari transaksi batil.",
    summary:
      "Memastikan harta diperoleh melalui penciptaan nilai riil, dikelola secara amanah, tercatat rapi, dan memberi manfaat ekonomi yang luas.",
    tiers: {
      Daruriyyat:
        "Bebas dari riba, penipuan, penggelapan, dan pencampuran dana titipan; pembukuan keuangan jujur dan dapat diaudit.",
      Hajiyyat:
        "Kontrak tertulis yang jelas, cadangan likuiditas sehat, pengelolaan piutang adil, dan pemenuhan zakat/kewajiban tepat waktu.",
      Tahsiniyyat:
        "Inovasi sosial (wakaf produktif, infaq terukur) dan pemerataan peluang usaha bagi mitra kecil.",
    },
    businessCheckpoints: [
      "Dana operasional, dana klien/titipan, dan dana pribadi dipisahkan dengan tegas.",
      "Pembayaran hak vendor dan gaji karyawan dilakukan tepat waktu sesuai kesepakatan.",
      "Struktur harga wajar, transparan, dan tidak memanfaatkan monopoli untuk menzalimi pasar.",
    ],
    warningSignals: [
      "Penundaan pembayaran hak vendor/karyawan tanpa komunikasi terbuka meski kas tersedia.",
      "Pengakuan pendapatan atau valuasi yang digelembungkan secara tidak faktual.",
    ],
  },
];

export const ETHICS_GUIDE_CHAPTERS: EthicsChapter[] = [
  {
    id: "eth-01",
    number: "01",
    title: "Shiddiq & Transparansi Informasi",
    arabicTerm: "الصدق والبيان",
    summary:
      "Kejujuran menyeluruh dalam spesifikasi produk, kondisi barang, biaya, dan batas kemampuan layanan.",
    paragraphs: [
      "Dalam etika bisnis Islami, kejujuran (shiddiq) bukan sekadar kepatuhan hukum minimum, melainkan fondasi keberkahan transaksi. Penjual wajib menjelaskan kondisi nyata barang atau layanan, termasuk keterbatasan maupun cacat yang diketahui, sehingga pembeli mengambil keputusan berdasarkan kenyataan utuh.",
      "Transparansi juga berlaku dalam pelaporan kinerja kepada mitra modal, pemberi kerja, dan regulator. Penyajian angka yang akurat—baik saat kinerja tumbuh maupun saat menghadapi kendala—membangun kepercayaan jangka panjang yang jauh lebih bernilai daripada keuntungan sesaat.",
    ],
    practicalStandards: [
      "Cantumkan harga akhir, pajak, dan biaya tambahan secara jelas sebelum tahap konfirmasi.",
      "Sampaikan batasan layanan (SLA, pengecualian garansi) dengan bahasa lugas, bukan huruf kecil tersembunyi.",
      "Ungkapkan potensi benturan kepentingan (conflict of interest) sejak awal negosiasi.",
    ],
    avoidPractices: [
      "Menyembunyikan cacat barang atau keterbatasan teknis demi menutup penjualan cepat.",
      "Menggunakan testimoni fiktif atau klaim manfaat yang tidak didukung bukti.",
    ],
  },
  {
    id: "eth-02",
    number: "02",
    title: "Amanah dalam Dana, Data & Janji",
    arabicTerm: "الأمانة والوفاء بالعقود",
    summary:
      "Menjaga titipan harta, rahasia bisnis, data pelanggan, serta menepati komitmen kontrak secara disiplin.",
    paragraphs: [
      "Perintah menepati akad (awfu bil-'uqud) menempatkan komitmen bisnis sebagai tanggung jawab moral sekaligus profesional. Setiap rupiah dana mitra, aset titipan, dan informasi rahasia pelanggan merupakan amanah yang tidak boleh digunakan di luar mandat yang disepakati.",
      "Bila terjadi kendala operasional yang mengancam pemenuhan tenggat atau spesifikasi, sikap amanah diwujudkan melalui pemberitahuan dini yang jujur disertai opsi solusi yang adil bagi pihak terdampak.",
    ],
    practicalStandards: [
      "Pisahkan rekening dana titipan/escrow klien dari rekening operasional perusahaan.",
      "Dokumentasikan ruang lingkup kerja, jadwal serah terima, dan kriteria selesai secara tertulis.",
      "Batasi akses data sensitif hanya kepada pihak yang memiliki kebutuhan kerja sah.",
    ],
    avoidPractices: [
      "Memakai uang muka proyek A untuk menutup defisit operasional proyek B tanpa izin.",
      "Mengubah ketentuan layanan secara sepihak yang merugikan pelanggan aktif tanpa pemberitahuan wajar.",
    ],
  },
  {
    id: "eth-03",
    number: "03",
    title: "Keadilan ('Adl) dalam Harga, Upah & Kemitraan",
    arabicTerm: "العدل والإنصاف",
    summary:
      "Menimbang hak dan kewajiban secara seimbang antara pemilik usaha, pekerja, pemasok, dan pelanggan.",
    paragraphs: [
      "Keadilan dalam muamalah menuntut kesetaraan nilai dan proporsionalitas risiko. Pengusaha berhak memperoleh laba wajar atas nilai tambah yang diciptakan, sekaligus berkewajiban membayar upah pekerja tepat waktu sesuai beban kerja dan menunaikan hak pemasok tanpa penundaan sepihak.",
      "Dalam perjanjian kemitraan, klausul sanksi, pembagian hasil, dan pengakhiran kontrak perlu dirancang secara seimbang sehingga tidak menekan pihak yang memiliki posisi tawar lebih lemah.",
    ],
    practicalStandards: [
      "Tetapkan struktur kompensasi dan jadwal pembayaran gaji/vendor yang jelas dan konsisten.",
      "Pastikan klausul kontrak bersifat timbal balik (hak dan kewajiban kedua pihak setara).",
      "Berikan mekanisme komplain dan pengembalian dana yang adil bila layanan gagal memenuhi janji.",
    ],
    avoidPractices: [
      "Menekan pemasok kecil dengan syarat pembayaran berlarut-larut tanpa kesepakatan adil.",
      "Memanfaatkan situasi kelangkaan darurat untuk menaikkan harga secara tidak wajar (ihtikar).",
    ],
  },
  {
    id: "eth-04",
    number: "04",
    title: "Ihsan, Mutu & Adab Pelayanan",
    arabicTerm: "الإحسان والإتقان",
    summary:
      "Menyempurnakan kualitas karya (itqan) dan menghadirkan pelayanan yang tulus, ramah, serta solutif.",
    paragraphs: [
      "Ihsan melampaui sekadar memenuhi kewajiban minimum: ia mendorong ketekunan dalam mutu (itqan), kerapian hasil kerja, dan empati terhadap kebutuhan pengguna. Sikap lapang dalam bertransaksi (samahah)—baik saat menjual, membeli, maupun menagih hak—menjadi ciri etika niaga yang mulia.",
      "Dalam layanan purnajual, ihsan tampak dari kecepatan merespons keluhan, kesediaan mengakui kekeliruan, dan ketulusan membantu pelanggan mendapatkan manfaat terbaik dari produk.",
    ],
    practicalStandards: [
      "Terapkan pemeriksaan mutu (quality assurance) sebelum produk atau laporan diserahkan.",
      "Gunakan bahasa penagihan dan komunikasi sengketa yang sopan serta menghormati martabat pihak lain.",
      "Berikan panduan penggunaan yang membantu pelanggan memaksimalkan nilai produk.",
    ],
    avoidPractices: [
      "Mengabaikan pelanggan setelah pembayaran lunas.",
      "Menurunkan kualitas material secara diam-diam setelah sampel awal disetujui.",
    ],
  },
  {
    id: "eth-05",
    number: "05",
    title: "Etika Pemasaran & Persaingan Sehat",
    arabicTerm: "أخلاقيات التسويق والمنافسة",
    summary:
      "Menghindari penipuan (tadlis), manipulasi kelangkaan palsu, dan praktik menjatuhkan pesaing secara tidak etis.",
    paragraphs: [
      "Pemasaran yang etis berfokus pada penjelasan nilai manfaat riil produk bagi audiens yang tepat. Syariah melarang praktik najasy (merekayasa penawaran atau antrean palsu untuk mengerek harga), tadlis (menyembunyikan fakta penting), dan menjelekkan pesaing secara tidak faktual.",
      "Persaingan yang sehat justru memacu inovasi mutu dan efisiensi layanan, bukan perang fitnah atau manipulasi persepsi konsumen.",
    ],
    practicalStandards: [
      "Gunakan data perbandingan yang objektif dan dapat diverifikasi jika menjelaskan keunggulan produk.",
      "Pastikan indikator stok terbatas atau batas waktu promo sesuai kenyataan inventaris.",
      "Hormati hak kekayaan intelektual dan karya cipta pihak lain.",
    ],
    avoidPractices: [
      "Membuat ulasan palsu atau hitung mundur diskon palsu yang selalu berulang.",
      "Menjiplak karya desain, tulisan, atau identitas merek pihak lain.",
    ],
  },
  {
    id: "eth-06",
    number: "06",
    title: "Mas'uliyyah: Tanggung Jawab Sosial & Lingkungan",
    arabicTerm: "المسؤولية الاجتماعية والبيئية",
    summary:
      "Menjaga keseimbangan dampak usaha terhadap masyarakat sekitar, keberlanjutan sumber daya, dan penyaluran hak sosial.",
    paragraphs: [
      "Usaha yang bertumbuh berada di tengah ekosistem sosial dan alam yang saling terhubung. Prinsip kekhalifahan dan larangan berbuat kerusakan di bumi menuntut perhatian nyata terhadap efisiensi energi, pengurangan limbah, serta kontribusi sosial yang terukur.",
      "Selain memenuhi kewajiban zakat usaha bila memenuhi nisab dan haul, perusahaan dapat menyusun komitmen kontribusi sosial (infaq, wakaf produktif, atau pemberdayaan mitra lokal) secara transparan dan berkelanjutan.",
    ],
    practicalStandards: [
      "Evaluasi dampak limbah, kemasan, dan rantai pasok terhadap lingkungan secara berkala.",
      "Catat pemisahan antara kewajiban zakat, dana cleansing non-halal (jika ada), dan donasi sosial sukarela.",
      "Libatkan pemasok atau talenta lokal secara adil dalam ekosistem usaha.",
    ],
    avoidPractices: [
      "Mengabaikan dampak pencemaran atau keluhan warga sekitar demi menekan biaya operasional.",
      "Menggunakan label filantropi sekadar pencitraan sementara hak dasar pekerja diabaikan.",
    ],
  },
];

export const DEFAULT_ASSESSMENT_DIMENSIONS: {
  dimensionId: string;
  label: string;
  prompt: string;
}[] = [
  {
    dimensionId: "shiddiq",
    label: "Transparansi & Kejelasan Akad (Shiddiq / Anti-Gharar)",
    prompt: "Apakah harga, objek, risiko, dan syarat diungkapkan jujur tanpa klausul tersembunyi?",
  },
  {
    dimensionId: "bebas-larangan",
    label: "Bebas Riba, Maysir & Unsur Terlarang",
    prompt: "Apakah struktur transaksi terhindar dari bunga, denda berlipat, dan spekulasi judi?",
  },
  {
    dimensionId: "keadilan",
    label: "Keadilan Risiko & Hak Para Pihak ('Adl)",
    prompt: "Apakah hak dan kewajiban antara perusahaan, pelanggan, karyawan, dan mitra seimbang?",
  },
  {
    dimensionId: "keselamatan",
    label: "Keselamatan, Privasi & Martabat (Hifzh an-Nafs & al-'Irdh)",
    prompt: "Apakah keputusan aman bagi kesehatan, data pribadi, dan kesejahteraan pengguna/tim?",
  },
  {
    dimensionId: "amanah-harta",
    label: "Tata Kelola Harta & Pencatatan (Hifzh al-Mal)",
    prompt: "Apakah pemisahan dana, pembukuan, dan akuntabilitas finansial terjaga rapi?",
  },
  {
    dimensionId: "dampak-sosial",
    label: "Dampak Sosial & Keberlanjutan (Mas'uliyyah)",
    prompt: "Apakah dampak jangka panjang terhadap masyarakat dan lingkungan sudah dipertimbangkan?",
  },
];

export const ASSESSMENT_CATEGORIES: EthicalAssessmentRecord["category"][] = [
  "Produk & Layanan",
  "Harga & Pemasaran",
  "Kemitraan & Akad",
  "Operasional & SDM",
  "Keuangan & Investasi",
];

export const ALIGNMENT_STATUSES: AlignmentStatus[] = [
  "Selaras",
  "Perlu Penyesuaian",
  "Perlu Konsultasi Ahli",
];

export const ALIGNMENT_TEXT_TONE: Record<AlignmentStatus, string> = {
  Selaras: "text-emerald-700 dark:text-emerald-400",
  "Perlu Penyesuaian": "text-amber-700 dark:text-amber-400",
  "Perlu Konsultasi Ahli": "text-rose-700 dark:text-rose-400",
};

export const DISPOSITION_TEXT_TONE: Record<
  EthicalAssessmentRecord["overallDisposition"],
  string
> = {
  "Lanjutkan dengan Pemantauan": "text-emerald-700 dark:text-emerald-400",
  "Revisi Sebelum Eksekusi": "text-amber-700 dark:text-amber-400",
  "Tunda & Konsultasi DPS/Ahli": "text-rose-700 dark:text-rose-400",
};

/**
 * Optional assessment templates catalog (AGENTS.md §3).
 */
export const ASSESSMENT_TEMPLATES: AssessmentTemplate[] = [
  {
    id: "tpl-pricing",
    name: "Evaluasi Skema Harga & Promo",
    summary: "Tinjau paket langganan, diskon terbatas, dan kebijakan pembatalan pelanggan.",
    category: "Harga & Pemasaran",
    decisionContext:
      "Meninjau skema paket berlangganan tahunan dengan penawaran diskon awal dan kebijakan pengembalian dana proporsional.",
    stakeholders: ["Pelanggan ritel", "Tim pemasaran", "Tim keuangan"],
    mitigationActions: [
      "Tampilkan ringkasan biaya total dan tanggal perpanjangan sebelum tombol bayar.",
      "Kirim pengingat 7 hari sebelum perpanjangan otomatis.",
    ],
  },
  {
    id: "tpl-vendor",
    name: "Peninjauan Kemitraan & Akad Vendor",
    summary: "Periksa keadilan termin pembayaran, pembagian risiko keterlambatan, dan hak cipta.",
    category: "Kemitraan & Akad",
    decisionContext:
      "Menyusun kontrak kerja sama produksi bersama pemasok dengan skema pembayaran bertahap berdasarkan capaian kualitas.",
    stakeholders: ["Pemasok / Mitra", "Tim operasional", "Tim legal"],
    mitigationActions: [
      "Cantumkan spesifikasi serah terima tertulis dan mekanisme perbaikan cacat yang jelas.",
      "Hindari klausul denda keterlambatan yang menjadi pendapatan komersial.",
    ],
  },
  {
    id: "tpl-product",
    name: "Peluncuran Fitur Produk Digital",
    summary: "Uji privasi data, kejujuran antarmuka, dan manfaat nyata fitur baru bagi pengguna.",
    category: "Produk & Layanan",
    decisionContext:
      "Merilis modul kolaborasi baru yang memproses data proyek pengguna serta notifikasi pengingat otomatis.",
    stakeholders: ["Pengguna akhir", "Tim produk & desain", "Tim keamanan data"],
    mitigationActions: [
      "Sediakan kontrol opt-in yang jelas untuk data dan notifikasi.",
      "Uji kejelasan salinan antarmuka agar tidak menimbulkan salah paham biaya.",
    ],
  },
];

export function createInitialDimensions(): AssessmentDimensionScore[] {
  return DEFAULT_ASSESSMENT_DIMENSIONS.map((d) => ({
    dimensionId: d.dimensionId,
    label: d.label,
    status: "Selaras",
    notes: "",
  }));
}

export function deriveSuggestedDisposition(
  dimensions: AssessmentDimensionScore[]
): EthicalAssessmentRecord["overallDisposition"] {
  if (dimensions.some((d) => d.status === "Perlu Konsultasi Ahli")) {
    return "Tunda & Konsultasi DPS/Ahli";
  }
  if (dimensions.some((d) => d.status === "Perlu Penyesuaian")) {
    return "Revisi Sebelum Eksekusi";
  }
  return "Lanjutkan dengan Pemantauan";
}

export function createRecordId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function formatShortIdDate(isoOrDate: string): string {
  if (!isoOrDate) return "—";
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function buildAssessmentMarkdown(record: EthicalAssessmentRecord): string {
  const dimLines = record.dimensions
    .map(
      (d, idx) =>
        `${idx + 1}. **${d.label}** — _${d.status}_${d.notes ? `\n   Catatan: ${d.notes}` : ""}`
    )
    .join("\n");

  const mitigationLines =
    record.mitigationActions.length > 0
      ? record.mitigationActions.map((m) => `- ${m}`).join("\n")
      : "- Belum ada langkah mitigasi.";

  return [
    `# Asesmen Keputusan Etis · ${record.title}`,
    "",
    `- **Kategori**: ${record.category}`,
    `- **Peninjau**: ${record.owner || "—"}`,
    `- **Tanggal Tinjauan**: ${formatShortIdDate(record.reviewDate)}`,
    `- **Rekomendasi Reflektif**: ${record.overallDisposition}`,
    record.stakeholders.length > 0
      ? `- **Pemangku Kepentingan**: ${record.stakeholders.join(", ")}`
      : null,
    "",
    "## Konteks Keputusan",
    record.decisionContext || "—",
    "",
    "## Evaluasi Dimensi Etika & Maqasid",
    dimLines,
    "",
    "## Langkah Penyesuaian & Mitigasi",
    mitigationLines,
    "",
    "> _Catatan: Dokumen ini adalah alat refleksi keputusan etis internal dan bukan penetapan fatwa hukum syariah otomatis._",
    "",
  ]
    .filter((line) => line !== null)
    .join("\n");
}

/**
 * Ephemeral in-memory simulation data for visual review.
 * NEVER written to localStorage / workspaceStorage (AGENTS.md §1).
 */
export function createPrinciplesSimulationBundle(): {
  assessments: EthicalAssessmentRecord[];
  studyNotes: StudyNoteRecord[];
} {
  return {
    assessments: [
      {
        id: "sim_asm_01",
        title: "Skema Pembayaran Bertahap Proyek Studio Kreatif",
        decisionContext:
          "Menawarkan pembayaran termin 3 tahap (40% / 30% / 30%) bagi klien UMKM dengan kejelasan ruang lingkup revisi dan tanpa denda bunga keterlambatan.",
        category: "Kemitraan & Akad",
        owner: "Operasional & Keuangan",
        reviewDate: "2026-12-06",
        stakeholders: ["Klien UMKM", "Tim Produksi", "Keuangan"],
        dimensions: [
          {
            dimensionId: "shiddiq",
            label: "Transparansi & Kejelasan Akad (Shiddiq / Anti-Gharar)",
            status: "Selaras",
            notes: "Jumlah revisi, deliverable tiap termin, dan jadwal serah terima tertulis eksplisit.",
          },
          {
            dimensionId: "bebas-larangan",
            label: "Bebas Riba, Maysir & Unsur Terlarang",
            status: "Selaras",
            notes: "Tidak ada bunga keterlambatan; penundaan diselesaikan lewat penjadwalan ulang.",
          },
          {
            dimensionId: "keadilan",
            label: "Keadilan Risiko & Hak Para Pihak ('Adl)",
            status: "Perlu Penyesuaian",
            notes: "Perlu menambahkan klausul kompensasi adil bila proyek dibatalkan di tengah tahap 2.",
          },
          {
            dimensionId: "keselamatan",
            label: "Keselamatan, Privasi & Martabat (Hifzh an-Nafs & al-'Irdh)",
            status: "Selaras",
            notes: "Hak cipta dan kerahasiaan aset klien diatur jelas.",
          },
          {
            dimensionId: "amanah-harta",
            label: "Tata Kelola Harta & Pencatatan (Hifzh al-Mal)",
            status: "Selaras",
            notes: "Uang muka proyek dicatat terpisah sebagai kewajiban kerja sampai deliverable diterima.",
          },
          {
            dimensionId: "dampak-sosial",
            label: "Dampak Sosial & Keberlanjutan (Mas'uliyyah)",
            status: "Selaras",
            notes: "Membantu arus kas usaha kecil mengakses layanan kreatif bermutu.",
          },
        ],
        mitigationActions: [
          "Tambahkan klausul penyelesaian proporsional bila terjadi pembatalan sepihak di tengah proyek.",
          "Sertakan berita acara serah terima digital untuk setiap tahap.",
        ],
        overallDisposition: "Revisi Sebelum Eksekusi",
        createdAt: "2026-12-05T09:15:00.000Z",
        updatedAt: "2026-12-06T11:30:00.000Z",
      },
      {
        id: "sim_asm_02",
        title: "Program Loyalitas Poin & Penukaran Hadiah Pelanggan",
        decisionContext:
          "Pelanggan memperoleh poin dari setiap transaksi riil yang dapat ditukar potongan belanja tanpa biaya keanggotaan berbayar.",
        category: "Harga & Pemasaran",
        owner: "Tim Produk & Pemasaran",
        reviewDate: "2026-12-03",
        stakeholders: ["Pelanggan", "Tim Pemasaran", "Akuntansi"],
        dimensions: [
          {
            dimensionId: "shiddiq",
            label: "Transparansi & Kejelasan Akad (Shiddiq / Anti-Gharar)",
            status: "Selaras",
            notes: "Masa berlaku poin dan rasio penukaran ditampilkan terbuka di halaman akun.",
          },
          {
            dimensionId: "bebas-larangan",
            label: "Bebas Riba, Maysir & Unsur Terlarang",
            status: "Perlu Konsultasi Ahli",
            notes: "Perlu peninjauan ahli atas rencana fitur undian berhadiah agar tidak masuk kategori maysir.",
          },
          {
            dimensionId: "keadilan",
            label: "Keadilan Risiko & Hak Para Pihak ('Adl)",
            status: "Selaras",
            notes: "Tidak membebankan biaya tambahan pada harga dasar produk.",
          },
          {
            dimensionId: "keselamatan",
            label: "Keselamatan, Privasi & Martabat (Hifzh an-Nafs & al-'Irdh)",
            status: "Selaras",
            notes: "Data riwayat belanja tidak dibagikan ke pihak ketiga.",
          },
          {
            dimensionId: "amanah-harta",
            label: "Tata Kelola Harta & Pencatatan (Hifzh al-Mal)",
            status: "Selaras",
            notes: "Nilai poin yang belum ditukar dicadangkan sebagai liabilitas promosi.",
          },
          {
            dimensionId: "dampak-sosial",
            label: "Dampak Sosial & Keberlanjutan (Mas'uliyyah)",
            status: "Selaras",
            notes: "Menyediakan opsi menukar poin menjadi donasi sosial.",
          },
        ],
        mitigationActions: [
          "Pisahkan fitur penukaran poin langsung (diizinkan) dari usulan undian berhadiah sampai ada telaah DPS/ahli.",
        ],
        overallDisposition: "Tunda & Konsultasi DPS/Ahli",
        createdAt: "2026-12-02T14:00:00.000Z",
        updatedAt: "2026-12-03T16:10:00.000Z",
      },
    ],
    studyNotes: [
      {
        id: "sim_note_01",
        targetType: "principle",
        targetId: "qa-01",
        targetLabel: "QF-01 · Al-Umuru bi Maqasidiha",
        content:
          "Gunakan kaidah ini sebagai pertanyaan pembuka saat meninjau perjanjian bagi hasil baru: apakah risiko riil benar-benar dibagi atau hanya berganti label?",
        updatedAt: "2026-12-04T08:30:00.000Z",
      },
      {
        id: "sim_note_02",
        targetType: "maqasid",
        targetId: "hifzh-mal",
        targetLabel: "M-05 · Hifzh al-Mal",
        content:
          "Pastikan rekening uang muka klien dan kas operasional selalu direkonsiliasi setiap akhir bulan.",
        updatedAt: "2026-12-06T10:00:00.000Z",
      },
    ],
  };
}
