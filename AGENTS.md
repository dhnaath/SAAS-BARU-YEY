# AGENTS.md — Aturan Data, Empty State, dan Migrasi Repository

Dokumen ini adalah panduan permanen bagi setiap kontributor maupun agen AI yang bekerja pada repository ini.

## 1. Larangan Data Dummy / Seed / Mock di Runtime
- **JANGAN** membuat, menyuntikkan, atau menampilkan data dummy, data contoh, seed, atau mock sebagai data milik pengguna pada runtime maupun produksi.
- State awal seluruh koleksi milik pengguna (proyek, tugas, catatan, dokumen, transaksi, utang, kontak, jadwal, rapat, notifikasi, log, dsb.) **harus kosong (`[]` / `{}` / nilai nol)**.
- **JANGAN** mengarang statistik, angka KPI, titik grafik, aktivitas, profil orang/perusahaan palsu, atau riwayat transaksi agar dashboard/kartu terlihat penuh. Semua angka, agregasi, dan grafik wajib dihitung murni dari data nyata yang tersimpan oleh pengguna.

## 2. Empty State dan Kejujuran Penyimpanan Lokal
- Saat sebuah koleksi belum memiliki data, tampilkan **empty state** yang rapi dengan penjelasan singkat dan tombol aksi utama untuk menambah data baru (atau memilih dari katalog template).
- Pastikan seluruh alur frontend (tambah, edit, hapus, validasi, pencarian/filter, dan persistensi setelah reload) tetap berfungsi penuh dengan pola penyimpanan lokal proyek (`localStorage` / `workspaceStorage` / `rawStorage`).
- Sampaikan secara jujur pada UI (dan jangan menyembunyikan) bahwa data saat ini **tersimpan secara lokal di browser/perangkat ini dan belum tersinkron ke server**.

## 3. Data & Konfigurasi yang Harus Dipertahankan
- **JANGAN** menghapus:
  - Katalog **template** (mis. template proyek, template wiki, template ekosistem, blueprint alur kerja, preset timer Pomodoro). Tampilkan template sebagai katalog, dan buat record pengguna hanya setelah pengguna memilih atau menerapkannya secara eksplisit.
  - **Kategori / taxonomy**, daftar folder/tag bawaan, definisi peran (RBAC), skema tabel/field/view, konfigurasi UI/preferensi awal, serta **referensi publik** (mis. katalog kerangka kerja Mini MBA, hari libur nasional, kamus sinonim domain).
- **Fixture test** boleh berisi data contoh, tetapi wajib terisolasi di dalam file test (`*.test.*`, `*.spec.*`, atau `*.examples.*` yang tidak diimpor oleh runtime) dan tidak boleh masuk ke bundle produksi.

## 4. Aturan Aman Migrasi Data Tersimpan
Saat membersihkan data seed lama dari `localStorage` / `workspaceStorage`:
- **JANGAN** menghapus record hanya karena `id`-nya cocok dengan ID seed lama.
- Hapus record lama **hanya jika** identitas stabil (`id` atau identitas komposit) **DAN** seluruh isi bisnis seed cocok persis melalui pencocokan fingerprint konten penuh (`src/core/legacySeed.ts`: `getRecordFingerprint`, `filterExactSeedRecords`, `filterExactSeedRecordsByKey`).
- Fingerprint boleh mengabaikan metadata waktu otomatis yang berubah setiap inisialisasi (lihat `LEGACY_DYNAMIC_SEED_FIELDS`), tetapi **tidak boleh** mengabaikan field isi bisnis.
- **Pertahankan** semua record yang dibuat pengguna atau seed lama yang pernah diedit pengguna. Jika suatu record tidak dapat dipastikan 100% sebagai seed bawaan yang belum diubah, **jangan hapus**; dokumentasikan sebagai kasus yang belum aman dihapus.
- Setiap migrasi wajib **idempoten** dan hanya menyentuh koleksi target yang relevan.
