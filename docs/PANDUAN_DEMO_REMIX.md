# Panduan Demo Live Remix Ethereum IDE

Panduan ini disusun untuk mendemonstrasikan prototipe smart contract `PenangananLaporanBawaslu.sol` pada **Tugas Besar Mata Kuliah Blockchain (DSI60221), Kelompok 7**. Seluruh data laporan, referensi dokumen, dan nilai hash bersifat **fiktif/simulasi**.

## 1. Persiapan Environment

1. Buka [https://remix.ethereum.org](https://remix.ethereum.org).
2. Di panel **File Explorer**, buat file baru bernama `PenangananLaporanBawaslu.sol`, lalu salin seluruh isi `contracts/PenangananLaporanBawaslu.sol`.
3. Di panel **Solidity Compiler**:
   - Compiler: `0.8.20` (atau `0.8.20+commit.a1b79de6`)
   - Pengaturan *optimizer*: biarkan **default (tidak dicentang)**; ukuran bytecode kontrak sudah di bawah batas EIP-170 (`24.462 / 24.576 byte`).
   - Klik **Compile PenangananLaporanBawaslu.sol** dan pastikan muncul tanda centang hijau tanpa error atau peringatan.
4. Di panel **Deploy & Run Transactions**:
   - Environment: **Remix VM (Cancun)** atau **Remix VM (Shanghai)**.
   - Catat 6 alamat akun uji pertama di notepad untuk pemetaan peran.

## 2. Pemetaan Akun Uji Remix IDE

| Akun Remix | Peran pada Prototipe | Wewenang Utama |
|---|---|---|
| Akun 1 (Deployer) | Owner / Admin Jaringan (Bawaslu RI) | Menambah/mencabut peran, `jeda`/`lanjutkan`, pengalihan kepemilikan dua tahap |
| Akun 2 | Staf Penanganan Pelanggaran (Node A) | Laporan masuk, pemeriksaan syarat dan registrasi, kajian awal, klarifikasi dan kajian akhir, pembaruan hash |
| Akun 3 | Pimpinan / Komisioner (Node A) | Pleno awal, pleno akhir dan rekomendasi, pembaruan hash |
| Akun 4 | Instansi Penerima: KPU (Node D) | Konfirmasi penerimaan dan tindak lanjut rekomendasi KPU |
| Akun 5 | Instansi Penerima: BKN (Node G) | Konfirmasi penerimaan dan tindak lanjut rekomendasi BKN |
| Akun 6 | Auditor / Pengawas Berjenjang | Membaca data, riwayat dokumen, event log, dan verifikasi hash (`view`) |

## 3. Kode Angka Enum di Remix IDE

Saat mengisi parameter bertipe `enum` di antarmuka Remix IDE, masukkan angkanya:

- **`JenisPelanggaran`:** `0` = `BelumDitetapkan`, `1` = `Administrasi`, `2` = `KodeEtik`, `3` = `PidanaPemilu`, `4` = `HukumLainnyaASN`
- **`InstansiTujuan`:** `0` = `BelumAda`, `1` = `KPU`, `2` = `DKPP`, `3` = `SentraGakkumdu`, `4` = `BKN`
- **`StatusLaporan` (output):** `0` = `Diterima`, `1` = `Ditolak`, `2` = `Terregistrasi`, `3` = `KajianAwal`, `4` = `Dilanjutkan`, `5` = `Dihentikan`, `6` = `KajianAkhir`, `7` = `Direkomendasikan`, `8` = `Ditindaklanjuti`

## 4. Daftar Nilai Hash SHA-256 Siap Salin

Nilai hash berikut identik dengan keluaran `npx hardhat run scripts/demo-skenario.js`:

| Nama Dokumen (Fiktif) | Nilai `bytes32` Hash SHA-256 |
|---|---|
| `form001` | `0x4717bc058e63f3e386b0c5c040972178cee92f663b16ef136004fa821966532a` |
| `kajianAwal001` | `0xc45357ccbb860975e3ebdb082dcaf73b3d0a0699f6138b9dc0dffdf7eeb89a86` |
| `kajianAwal001Revisi` | `0xad5a13ffa13ac92696df58b32c6c7298012846787503314daa5ed8f278462698` |
| `plenoAwal001` | `0x27c8e0a860f1c208c98ed1bfd41e73363f5746f29380906d7db2dd270f28d193` |
| `klarifikasi001` | `0x33a602a47abe4aa93aad1a7890876db7871a513efd6cd70f946a9fd262942c29` |
| `kajianAkhir001` | `0x394aa50c0b57cdebb102f9f6f69e14cc9dc9128137094e3fc5193e27c1569eb1` |
| `plenoAkhir001` | `0x0e096d5f37398bf12def1030635eb14c841d0cc37cebe0df8522e2f77ef59785` |
| `tindakLanjutKpu001` | `0xc2e863c3a3f84cbdb606380554f1c9055780b32fb6f7eca3aaf45e0a8429eb98` |
| `form002` | `0xb2e5acf5621f844177b6ac73593b773989e13bb97923c438fd7d0ca287366f03` |
| `form003` | `0x53a5895e567e5481b61df622be8d050c72e3b9b22ed071248b76192d9a25c05e` |
| `kajianAwal003` | `0xb246d2d8048655e3cb08dfa6c8dec801a7d988cf3c0b78a67c7d021e595f4a6e` |
| `plenoAwal003` | `0x89d80bb3e3230694ecb17f3a48cef30342701dd05475f6b91f4a09d6ddd281eb` |
| `tamperedKajianAwal` | `0x1be5374c359ec8e7cacab38b99eff5d6c6ec22ea2064fa20e71a27c5fbe04480` |

## 5. Urutan Langkah Demo Live

### Tahap A: Deploy dan Pengaturan Peran (Akun 1 / Owner)

1. Pilih **Akun 1**, klik **Deploy**.
2. Panggil `tambahStaf` dengan alamat **Akun 2**.
3. Panggil `tambahPimpinan` dengan alamat **Akun 3**.
4. Panggil `aturInstansiPenerima` dengan `_instansi = 1` (KPU) dan `_akun = alamat Akun 4`.
5. Panggil `aturInstansiPenerima` dengan `_instansi = 4` (BKN) dan `_akun = alamat Akun 5`.

### Tahap B: Demo Alur Positif Laporan #1 sampai Ditindaklanjuti KPU

1. Ganti ke **Akun 2 (Staf)**:
   - Panggil `catatLaporanMasuk`:
     - `_nomorLaporan`: `001/LP/PL/Kab/05.05/X/2026`
     - `_hashFormDanBukti`: `0x4717bc058e63f3e386b0c5c040972178cee92f663b16ef136004fa821966532a`
     - `_referensiOffChain`: `offchain://bawaslu/001/form`
   - Panggil `periksaDanRegistrasi`:
     - `_idLaporan`: `1`, `_memenuhiSyarat`: `true`, `_nomorRegister`: `001/Reg/LP/PL/Kab/05.05/X/2026`, `_kodeAlasan`: `` (kosong)
   - Panggil `catatKajianAwal`:
     - `_idLaporan`: `1`
     - `_hashKajianAwal`: `0xc45357ccbb860975e3ebdb082dcaf73b3d0a0699f6138b9dc0dffdf7eeb89a86`
     - `_referensiOffChain`: `offchain://bawaslu/001/kajian-awal-v1`
   - (Opsional untuk demo *append-only*) Panggil `perbaruiHashDokumen`:
     - `_idLaporan`: `1`, `_jenisDokumen`: `KajianAwal`
     - `_hashDokumenBaru`: `0xad5a13ffa13ac92696df58b32c6c7298012846787503314daa5ed8f278462698`
     - `_referensiOffChain`: `offchain://bawaslu/001/kajian-awal-v2`, `_kodeAlasan`: `KOREKSI_TYPO_PASAL`
2. Ganti ke **Akun 3 (Pimpinan)**:
   - Panggil `putuskanPlenoAwal`:
     - `_idLaporan`: `1`, `_dilanjutkan`: `true`
     - `_hashBAPlenoAwal`: `0x27c8e0a860f1c208c98ed1bfd41e73363f5746f29380906d7db2dd270f28d193`
     - `_referensiOffChain`: `offchain://bawaslu/001/pleno-awal`, `_kodeAlasan`: `` (kosong)
3. Ganti ke **Akun 2 (Staf)**:
   - Panggil `catatKlarifikasiDanKajianAkhir`:
     - `_idLaporan`: `1`
     - `_hashKlarifikasi`: `0x33a602a47abe4aa93aad1a7890876db7871a513efd6cd70f946a9fd262942c29`
     - `_hashKajianAkhir`: `0x394aa50c0b57cdebb102f9f6f69e14cc9dc9128137094e3fc5193e27c1569eb1`
     - `_referensiOffChain`: `offchain://bawaslu/001/klarifikasi-akhir`
4. Ganti ke **Akun 3 (Pimpinan)**:
   - Panggil `tetapkanPlenoAkhirDanRekomendasi`:
     - `_idLaporan`: `1`, `_jenisPelanggaran`: `1` (Administrasi), `_instansiTujuan`: `1` (KPU)
     - `_hashPlenoDanRekomendasi`: `0x0e096d5f37398bf12def1030635eb14c841d0cc37cebe0df8522e2f77ef59785`
     - `_referensiOffChain`: `offchain://bawaslu/001/rekomendasi-kpu`
5. Demonstrasi **Negative Test Cepat** (masih sebelum KPU mengonfirmasi):
   - Ganti ke **Akun 5 (BKN)** lalu panggil `konfirmasiRekomendasi` untuk `_idLaporan = 1` -> harus **ditolak** dengan pesan `"Akses ditolak: hanya instansi penerima tujuan yang berwenang"`.
6. Ganti ke **Akun 4 (KPU)**:
   - Panggil `konfirmasiRekomendasi`:
     - `_idLaporan`: `1`, `_statusTindakLanjut`: `DITERIMA_DAN_DITINDAKLANJUTI`
     - `_hashBuktiTindakLanjut`: `0xc2e863c3a3f84cbdb606380554f1c9055780b32fb6f7eca3aaf45e0a8429eb98`
     - `_referensiOffChain`: `offchain://kpu/001/tindak-lanjut`

### Tahap C: Demo Pembacaan dan Verifikasi Hash (Akun 6 / Auditor)

1. Ganti ke **Akun 6 (Auditor tanpa peran khusus)**.
2. Panggil `ambilRingkasanLaporan(1)` -> status harus `8` (`Ditindaklanjuti`), `jenisPelanggaran = 1`, `instansiTujuan = 1`, `penanggungJawab = alamat Akun 2`.
3. Panggil `ambilJumlahDokumen(1)` -> hasil `8` (jika `perbaruiHashDokumen` dijalankan).
4. Panggil `verifikasiHashDokumen(1, 1, 0xc45357ccbb860975e3ebdb082dcaf73b3d0a0699f6138b9dc0dffdf7eeb89a86)` -> hasil `true` (hash dokumen asli cocok).
5. Panggil `verifikasiHashDokumen(1, 1, 0x1be5374c359ec8e7cacab38b99eff5d6c6ec22ea2064fa20e71a27c5fbe04480)` -> hasil `false` (dokumen terdeteksi telah diubah).

### Tahap D: Demo Penghentian Darurat dan Pemisahan Tugas

1. Ganti ke **Akun 1 (Owner)**, coba panggil `catatLaporanMasuk` -> harus **ditolak** (`"Akses ditolak: akun bukan staf terdaftar"`).
2. Masih di **Akun 1**, panggil `jeda()`.
3. Ganti ke **Akun 2 (Staf)**, coba panggil `catatLaporanMasuk` untuk `002/LP/PL/Kab/05.05/X/2026` -> harus **ditolak** (`"Kontrak sedang dijeda"`).
4. Ganti ke **Akun 6 (Auditor)**, panggil `ambilRingkasanLaporan(1)` -> **tetap berhasil** dibaca walaupun kontrak sedang dijeda.
5. Ganti ke **Akun 1 (Owner)**, panggil `lanjutkan()` agar sistem kembali aktif.

### Tahap E: Demo Cabang Ditolak dan Dihentikan (Opsional bila waktu cukup)

- **Laporan #2 (Ditolak):** Akun 2 mencatat `002/LP/PL/Kab/05.05/X/2026` dengan `form002`, lalu memanggil `periksaDanRegistrasi(2, false, "", "KEDALUWARSA_LEBIH_7_HARI")`.
- **Laporan #3 (Dihentikan):** Akun 2 mencatat `003/LP/PL/Kab/05.05/X/2026`, registrasi, dan kajian awal, lalu Akun 3 memanggil `putuskanPlenoAwal(3, false, plenoAwal003, "offchain://bawaslu/003/pleno-awal", "BUKAN_PELANGGARAN_PEMILU")`.
