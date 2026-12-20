# Matriks Pengujian Smart Contract `PenangananLaporanBawaslu`

Matriks ini mengikuti format Modul Praktikum 4 (positive dan negative test case) dan merangkum hasil pengujian otomatis menggunakan Hardhat (`17/17` kelompok uji **lulus**). Saat menyusun Laporan Tugas Besar Tahap II, tambahkan tangkapan layar (*screenshot*) console Remix IDE pada kolom bukti pengujian.

## A. Pengujian RBAC, Kepemilikan Dua Tahap, dan Deployment

| No | Kategori | Skenario Uji | Aktor / Akun | Input Utama | Hasil yang Diharapkan | Hasil Aktual (Hardhat) | Status |
|---|---|---|---|---|---|---|---|
| 1 | Positif | Deploy awal kontrak | Akun 1 (Owner) | Tanpa parameter | `pemilik` = Akun 1, `dijeda` = `false`, `jumlahStaf/Pimpinan/Laporan` = `0` | Sesuai spesifikasi | Lulus |
| 2 | Positif | Tambah dan cabut peran Staf, Pimpinan, dan Instansi Penerima | Akun 1 (Owner) | Akun 2 (Staf), Akun 3 (Pimpinan), Akun 4 (KPU), Akun 5 (BKN) | Status peran aktif lalu `false` setelah dicabut; event terkait terpancar | Sesuai, event terpancar | Lulus |
| 3 | Negatif | Pendaftaran `address(0)`, peran ganda, dan pencabutan peran tidak aktif | Akun 1 (Owner) | `0x000...000`, akun sudah aktif, akun belum aktif | Transaksi ditolak dengan pesan galat validasi yang sesuai | Seluruhnya *revert* sesuai pesan | Lulus |
| 4 | Negatif | Non-owner mencoba mengelola peran | Akun 2, 3, 6 | `tambahStaf`, `tambahPimpinan`, `aturInstansiPenerima` | Ditolak: `Akses ditolak: hanya pemilik kontrak` | *Revert* sesuai pesan | Lulus |
| 5 | Positif & Negatif | Pengalihan kepemilikan dua tahap | Akun 1, Akun 6, Akun 7 (calon) | `usulkanPemilik(Akun 7)`, Akun 6 coba terima, Akun 7 terima | Sebelum diterima pemilik tetap Akun 1; Akun 6 ditolak; setelah Akun 7 menerima, Akun 1 kehilangan akses owner | Sesuai spesifikasi | Lulus |

## B. Pengujian Positif Alur Bisnis Utama

| No | Kategori | Skenario Uji | Aktor / Akun | Input Utama | Hasil yang Diharapkan | Hasil Aktual (Hardhat) | Status |
|---|---|---|---|---|---|---|---|
| 6 | Positif | Alur A langkah 1: Catat laporan masuk | Akun 2 (Staf) | `001/LP/PL/Kab/05.05/X/2026`, `form001`, `offchain://bawaslu/001/form` | Status `Diterima`, `penanggungJawab` = Akun 2, dokumen ke-1 tercatat, event `LaporanMasukDicatat` | Sesuai (`gasUsed: 403017`) | Lulus |
| 7 | Positif | Alur A langkah 2: Pemeriksaan syarat dan registrasi | Akun 2 (Staf) | `id=1`, `true`, `001/Reg/LP/PL/Kab/05.05/X/2026` | Status berubah ke `Terregistrasi`, nomor register tersimpan | Sesuai (`gasUsed: 110902`) | Lulus |
| 8 | Positif | Alur A langkah 3: Catat kajian awal | Akun 2 (Staf) | `id=1`, `kajianAwal001`, `offchain://bawaslu/001/kajian-awal-v1` | Status `KajianAwal`, dokumen `KajianAwal` tersimpan | Sesuai (`gasUsed: 250327`) | Lulus |
| 9 | Positif | Alur A langkah 4: Putusan pleno awal dilanjutkan | Akun 3 (Pimpinan) | `id=1`, `true`, `plenoAwal001` | Status `Dilanjutkan`, `dicatatOleh` = Akun 3 | Sesuai (`gasUsed: 255621`) | Lulus |
| 10 | Positif | Alur A langkah 5: Klarifikasi dan kajian akhir | Akun 2 (Staf) | `id=1`, `klarifikasi001`, `kajianAkhir001` | Status `KajianAkhir`, 2 dokumen baru tercatat | Sesuai (`gasUsed: 453711`) | Lulus |
| 11 | Positif | Alur A langkah 6: Pleno akhir dan penerusan rekomendasi | Akun 3 (Pimpinan) | `id=1`, `Administrasi (1)`, `KPU (1)`, `plenoAkhir001` | Status `Direkomendasikan`, `instansiTujuan` = KPU | Sesuai (`gasUsed: 299321`) | Lulus |
| 12 | Positif | Alur A langkah 7: Konfirmasi rekomendasi oleh KPU | Akun 4 (KPU) | `id=1`, `DITERIMA_DAN_DITINDAKLANJUTI`, `tindakLanjutKpu001` | Status `Ditindaklanjuti`, `dicatatOleh` = Akun 4 | Sesuai (`gasUsed: 254073`) | Lulus |
| 13 | Positif | Alur B: Laporan ditolak saat pemeriksaan syarat | Akun 2 (Staf) | `id=2`, `false`, alasan `KEDALUWARSA_LEBIH_7_HARI` | Status `Ditolak`, kode alasan tercatat | Sesuai (`gasUsed: 88262`) | Lulus |
| 14 | Positif | Alur C: Laporan dihentikan pada pleno awal | Akun 3 (Pimpinan) | `id=3`, `false`, alasan `BUKAN_PELANGGARAN_PEMILU` | Status `Dihentikan`, kode alasan tercatat | Sesuai (`gasUsed: 276998`) | Lulus |
| 15 | Positif | Alur D: Pembaruan hash dokumen (*append-only*) oleh Staf/Pimpinan | Akun 2 / Akun 3 | `id=1`, `KajianAwal`, `kajianAwal001Revisi`, `KOREKSI_TYPO_PASAL` | Entri versi baru bertambah, dokumen lama tetap utuh | Sesuai (`gasUsed: 253054`) | Lulus |
| 16 | Positif | Verifikasi integritas hash dokumen dan pembacaan oleh Auditor | Akun 6 (Auditor) | `verifikasiHashDokumen` dengan hash asli vs hash diubah | Hash asli mengembalikan `true`, hash diubah mengembalikan `false` | `true`, `true`, `false` sesuai | Lulus |

## C. Pengujian Negatif (Kontrol Akses, Alur Status, dan Validasi Input)

| No | Kategori | Skenario Uji | Aktor / Akun | Input Utama | Hasil yang Diharapkan | Hasil Aktual (Hardhat) | Status |
|---|---|---|---|---|---|---|---|
| 17 | Negatif | Owner mencoba mencatat laporan tanpa peran Staf | Akun 1 (Owner) | `catatLaporanMasuk(...)` | Ditolak: `Akses ditolak: akun bukan staf terdaftar` | *Revert* sesuai pesan | Lulus |
| 18 | Negatif | Pimpinan mencoba menjalankan fungsi operasional Staf | Akun 3 (Pimpinan) | `catatLaporanMasuk`, `periksaDanRegistrasi`, `catatKajianAwal`, `catatKlarifikasiDanKajianAkhir` | Ditolak: `Akses ditolak: akun bukan staf terdaftar` | *Revert* sesuai pesan | Lulus |
| 19 | Negatif | Staf mencoba memutus Pleno Awal atau Pleno Akhir | Akun 2 (Staf) | `putuskanPlenoAwal`, `tetapkanPlenoAkhirDanRekomendasi` | Ditolak: `Akses ditolak: akun bukan pimpinan terdaftar` | *Revert* sesuai pesan | Lulus |
| 20 | Negatif | Auditor mencoba mengubah data atau memperbarui hash | Akun 6 (Auditor) | `catatLaporanMasuk`, `perbaruiHashDokumen` | Ditolak oleh modifier akses | *Revert* sesuai pesan | Lulus |
| 21 | Negatif | BKN mencoba mengonfirmasi rekomendasi milik KPU | Akun 5 (BKN) | `konfirmasiRekomendasi` pada laporan tujuan KPU | Ditolak: `Akses ditolak: hanya instansi penerima tujuan yang berwenang` | *Revert* sesuai pesan | Lulus |
| 22 | Negatif | Mantan Staf yang telah dicabut mencoba mencatat laporan | Mantan Akun 2 | `catatLaporanMasuk` setelah `hapusStaf` | Ditolak; data laporan lama tetap utuh | *Revert* sesuai pesan | Lulus |
| 23 | Negatif | Melompati tahapan status atau mengonfirmasi dua kali | Akun 2, 3, 5 | `catatKajianAwal` sebelum registrasi; `putuskanPlenoAwal` sebelum kajian awal; konfirmasi ulang | Ditolak dengan pesan `Tahap tidak sesuai: ...` | *Revert* sesuai pesan | Lulus |
| 24 | Negatif | Memperbarui dokumen pada laporan yang sudah selesai | Akun 2 (Staf) | `perbaruiHashDokumen` pada laporan `Ditolak` | Ditolak: `Laporan sudah selesai dan tidak dapat diperbarui` | *Revert* sesuai pesan | Lulus |
| 25 | Negatif | Input kosong, hash nol, nomor laporan/register duplikat, instansi belum terdaftar, indeks tidak ada | Akun 2, 3, 6 | `""`, `0x000...000`, duplikat nomor, `DKPP` belum diatur, `id=99`, `indeks=99` | Seluruhnya ditolak dengan pesan galat spesifik | *Revert* sesuai pesan | Lulus |

## D. Pengujian Penghentian Darurat (`jeda` / `lanjutkan`) dan Sifat *Append-Only*

| No | Kategori | Skenario Uji | Aktor / Akun | Input Utama | Hasil yang Diharapkan | Hasil Aktual (Hardhat) | Status |
|---|---|---|---|---|---|---|---|
| 26 | Negatif | Non-owner mencoba menjeda kontrak dan panggilan ganda | Akun 2, Akun 1 | `jeda()` oleh Akun 2; `lanjutkan()` saat aktif; `jeda()` dua kali | Ditolak dengan pesan galat yang sesuai | *Revert* sesuai pesan | Lulus |
| 27 | Negatif & Positif | Transaksi bisnis saat dijeda vs akses baca Auditor | Akun 2, 4, 6, 1 | `catatLaporanMasuk`, `konfirmasiRekomendasi`, `perbaruiHashDokumen`, `ambilRingkasanLaporan`, `verifikasiHashDokumen` | Seluruh penulisan ditolak (`Kontrak sedang dijeda`), pembacaan tetap berhasil, normal kembali setelah `lanjutkan()` | Sesuai spesifikasi | Lulus |
| 28 | Verifikasi | Pemeriksaan antarmuka kontrak terhadap fungsi ubah/hapus riwayat | Auditor / Uji ABI | Inspeksi daftar seluruh fungsi ABI kontrak | Tidak ada fungsi `ubah`/`edit`/`update`/`delete`/`hapusLaporan`/`hapusDokumen` | Tidak ditemukan fungsi terlarang | Lulus |

## E. Checklist Screenshot Remix IDE untuk Laporan

Saat pengambilan bukti untuk Laporan Tugas Besar Tahap II, disarankan mengambil tangkapan layar console Remix IDE minimal untuk skenario berikut:

1. Hasil *compile* sukses `PenangananLaporanBawaslu.sol` (Solidity `0.8.20`, tanpa peringatan).
2. Hasil *deploy* dan pengaturan peran (`tambahStaf`, `tambahPimpinan`, `aturInstansiPenerima`).
3. Log *event* transaksi berhasil (`LaporanMasukDicatat`, `PlenoAkhirDanRekomendasiDitetapkan`, `RekomendasiDikonfirmasi`).
4. Bukti *negative test* (`revert reason` saat Owner mencatat laporan, Staf memutus pleno, BKN mengonfirmasi milik KPU, dan kontrak dijeda).
5. Bukti `verifikasiHashDokumen` mengembalikan `true` (asli) dan `false` (hash dimodifikasi).
6. Bukti pengalihan kepemilikan dua tahap dan pembaruan dokumen *append-only*.
