# bc-smart-contract-bawaslu-kerinci

Repositori ini dibuat khusus untuk **pengerjaan Tugas Besar Mata Kuliah Blockchain (DSI60221)** pada Program Studi Sistem Informasi, Fakultas Teknologi Informasi, Universitas Andalas. Seluruh data, nomor laporan, dan nilai hash di dalam repositori ini bersifat **fiktif/simulasi** untuk keperluan akademik dan bukan merupakan sistem resmi maupun lingkungan produksi Bawaslu Kabupaten Kerinci.

## Identitas Kelompok 7

| No | Nama | NIM |
|---|---|---|
| 1 | Annisa Revalina Harahap | 2311521001 |
| 2 | Reva Hanum Salsabila | 2311522011 |
| 3 | Muhammad Fajri | 2311522015 |
| 4 | Velisa Dwi Sonia | 2311522039 |
| 5 | Arrival Rince Putri | 2311523019 |
| 6 | Farhan Aufa | 2311523021 |

## Ringkasan Kasus dan Arsitektur

Prototipe ini melanjutkan analisis kelayakan pada Tugas Besar Tahap I mengenai proses **Penanganan Laporan Dugaan Pelanggaran Pemilu di Bawaslu Kabupaten Kerinci** dengan pendekatan arsitektur **hybrid consortium blockchain**:

- **Off-chain:** Data pribadi (identitas pelapor/terlapor, fotokopi KTP, kronologi) dan file dokumen asli disimpan di luar blockchain sesuai pertimbangan UU Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi.
- **On-chain:** Smart contract `PenangananLaporanBawaslu.sol` mencatat metadata transaksi, status tahapan laporan, jenis pelanggaran, instansi tujuan rekomendasi, penanggung jawab awal (PIC), referensi lokasi berkas, dan nilai hash SHA-256 (`bytes32`) secara *append-only*.

## Struktur Repositori

```text
bc-smart-contract-bawaslu-kerinci/
├── contracts/
│   └── PenangananLaporanBawaslu.sol      # Smart contract mandiri (tanpa import eksternal)
├── test/
│   └── PenangananLaporanBawaslu.test.js  # Pengujian otomatis Hardhat
├── scripts/
│   └── demo-skenario.js                  # Simulasi alur lengkap dan daftar hash SHA-256
├── docs/
│   ├── PANDUAN_DEMO_REMIX.md             # Langkah demo live di Remix IDE
│   └── MATRIKS_PENGUJIAN.md              # Tabel matriks pengujian untuk laporan
├── hardhat.config.js
├── package.json
└── README.md
```

## Pembagian Peran dan Hak Akses (RBAC)

1. **Owner / Admin Jaringan (Akun 1):** Mengelola pendaftaran dan pencabutan peran (`Staf`, `Pimpinan`, `InstansiTujuan`), jeda darurat (`jeda`/`lanjutkan`), serta pengalihan kepemilikan dua tahap (`usulkanPemilik`/`terimaKepemilikan`). Tidak dapat mencatat laporan atau memutus pleno.
2. **Staf Penanganan Pelanggaran (Akun 2):** Mencatat laporan masuk, pemeriksaan syarat dan registrasi, kajian awal, klarifikasi dan kajian akhir, serta pembaruan versi hash dokumen secara *append-only*.
3. **Pimpinan / Komisioner (Akun 3):** Memutus rapat pleno awal serta menetapkan pleno akhir dan penerusan rekomendasi ke instansi tujuan. Dapat pula menambahkan pembaruan versi hash dokumen.
4. **Instansi Penerima Rekomendasi (Akun 4 KPU, Akun 5 BKN, dst.):** Mengonfirmasi penerimaan dan tindak lanjut khusus untuk rekomendasi yang ditujukan ke instansinya.
5. **Auditor / Pengawas Berjenjang (Akun 6 atau publik):** Membaca ringkasan laporan, metadata, riwayat dokumen, dan memverifikasi kecocokan hash dokumen (`view`) tanpa dapat mengubah *state*.

## Delapan Fungsi Proses Bisnis Utama

1. `catatLaporanMasuk` (Staf)
2. `periksaDanRegistrasi` (Staf)
3. `catatKajianAwal` (Staf)
4. `putuskanPlenoAwal` (Pimpinan)
5. `catatKlarifikasiDanKajianAkhir` (Staf)
6. `tetapkanPlenoAkhirDanRekomendasi` (Pimpinan)
7. `konfirmasiRekomendasi` (Instansi Tujuan)
8. `perbaruiHashDokumen` (Staf atau Pimpinan, *append-only*)

## Cara Menjalankan secara Lokal (Hardhat)

Pastikan Node.js telah terpasang, lalu jalankan perintah berikut dari dalam direktori repositori:

```bash
npm install
npx hardhat compile
npx hardhat test
npx hardhat run scripts/demo-skenario.js
```

## Cara Menjalankan di Remix Ethereum IDE

1. Buka [https://remix.ethereum.org](https://remix.ethereum.org).
2. Buat file baru bernama `PenangananLaporanBawaslu.sol` di panel **File Explorer**, lalu salin seluruh isi file `contracts/PenangananLaporanBawaslu.sol`.
3. Buka panel **Solidity Compiler**, pilih versi compiler `0.8.20` (pengaturan default tanpa *optimizer*), lalu klik **Compile**.
4. Buka panel **Deploy & Run Transactions**, pilih environment **Remix VM**, lalu klik **Deploy** menggunakan **Akun 1** sebagai Owner.
5. Ikuti panduan skenario lengkap pada [docs/PANDUAN_DEMO_REMIX.md](docs/PANDUAN_DEMO_REMIX.md).
