const { ethers } = require("hardhat");

function sha256Hex(teks) {
  return ethers.sha256(ethers.toUtf8Bytes(teks));
}

const DATA_HASH = {
  form001: sha256Hex("FORM_B1_BUKTI_LAPORAN_001_FIKTIF"),
  kajianAwal001: sha256Hex("KAJIAN_AWAL_LAPORAN_001_FIKTIF"),
  kajianAwal001Revisi: sha256Hex("KAJIAN_AWAL_LAPORAN_001_REVISI_FIKTIF"),
  plenoAwal001: sha256Hex("BA_PLENO_AWAL_LAPORAN_001_FIKTIF"),
  klarifikasi001: sha256Hex("BA_KLARIFIKASI_LAPORAN_001_FIKTIF"),
  kajianAkhir001: sha256Hex("KAJIAN_AKHIR_LAPORAN_001_FIKTIF"),
  plenoAkhir001: sha256Hex("BA_PLENO_AKHIR_DAN_REKOM_001_FIKTIF"),
  tindakLanjutKpu001: sha256Hex("SURAT_TINDAK_LANJUT_KPU_001_FIKTIF"),
  form002: sha256Hex("FORM_B1_BUKTI_LAPORAN_002_FIKTIF"),
  form003: sha256Hex("FORM_B1_BUKTI_LAPORAN_003_FIKTIF"),
  kajianAwal003: sha256Hex("KAJIAN_AWAL_LAPORAN_003_FIKTIF"),
  plenoAwal003: sha256Hex("BA_PLENO_AWAL_LAPORAN_003_FIKTIF"),
  tamperedKajianAwal: sha256Hex("KAJIAN_AWAL_LAPORAN_001_DIUBAH"),
};

async function cetakGas(label, txPromise) {
  const tx = await txPromise;
  const rc = await tx.wait();
  console.log(`  [OK] ${label} | gasUsed: ${rc.gasUsed.toString()}`);
  return rc;
}

async function main() {
  const [owner, staf, pimpinan, kpu, bkn, auditor] = await ethers.getSigners();

  console.log("=================================================================");
  console.log("SIMULASI PROTOTIPE SMART CONTRACT BAWASLU KABUPATEN KERINCI");
  console.log("Tugas Besar Mata Kuliah Blockchain (DSI60221) - Kelompok 7");
  console.log("Seluruh data di bawah bersifat fiktif untuk keperluan akademik.");
  console.log("=================================================================\n");

  console.log("Daftar Akun Uji:");
  console.log("  Akun 1 (Owner / Bawaslu RI) :", owner.address);
  console.log("  Akun 2 (Staf Bawaslu)       :", staf.address);
  console.log("  Akun 3 (Pimpinan Pleno)     :", pimpinan.address);
  console.log("  Akun 4 (Instansi KPU)       :", kpu.address);
  console.log("  Akun 5 (Instansi BKN)       :", bkn.address);
  console.log("  Akun 6 (Auditor / Pembaca)  :", auditor.address);

  console.log("\nDaftar Nilai Hash SHA-256 (Siap Salin ke Remix IDE):");
  for (const [kunci, nilai] of Object.entries(DATA_HASH)) {
    console.log(`  ${kunci.padEnd(20)}: ${nilai}`);
  }

  console.log("\n1. Deploy dan Konfigurasi Peran (RBAC)");
  const Factory = await ethers.getContractFactory("PenangananLaporanBawaslu");
  const kontrak = await Factory.deploy();
  const deployTx = kontrak.deploymentTransaction();
  const deployRc = await deployTx.wait();
  console.log(
    `  [OK] Deploy PenangananLaporanBawaslu | alamat: ${await kontrak.getAddress()} | gasUsed: ${deployRc.gasUsed.toString()}`
  );

  await cetakGas("tambahStaf(Akun 2)", kontrak.connect(owner).tambahStaf(staf.address));
  await cetakGas("tambahPimpinan(Akun 3)", kontrak.connect(owner).tambahPimpinan(pimpinan.address));
  await cetakGas("aturInstansiPenerima(KPU=1, Akun 4)", kontrak.connect(owner).aturInstansiPenerima(1, kpu.address));
  await cetakGas("aturInstansiPenerima(BKN=4, Akun 5)", kontrak.connect(owner).aturInstansiPenerima(4, bkn.address));

  console.log("\n2. Alur A: Laporan #1 Lengkap sampai Ditindaklanjuti KPU");
  await cetakGas(
    "catatLaporanMasuk(001/LP/PL/Kab/05.05/X/2026)",
    kontrak.connect(staf).catatLaporanMasuk(
      "001/LP/PL/Kab/05.05/X/2026",
      DATA_HASH.form001,
      "offchain://bawaslu/001/form"
    )
  );
  await cetakGas(
    "periksaDanRegistrasi(1, true, 001/Reg/LP/PL/Kab/05.05/X/2026)",
    kontrak.connect(staf).periksaDanRegistrasi(
      1,
      true,
      "001/Reg/LP/PL/Kab/05.05/X/2026",
      ""
    )
  );
  await cetakGas(
    "catatKajianAwal(1)",
    kontrak.connect(staf).catatKajianAwal(
      1,
      DATA_HASH.kajianAwal001,
      "offchain://bawaslu/001/kajian-awal-v1"
    )
  );
  await cetakGas(
    "perbaruiHashDokumen(1, KajianAwal, v2 - append-only)",
    kontrak.connect(staf).perbaruiHashDokumen(
      1,
      "KajianAwal",
      DATA_HASH.kajianAwal001Revisi,
      "offchain://bawaslu/001/kajian-awal-v2",
      "KOREKSI_TYPO_PASAL"
    )
  );
  await cetakGas(
    "putuskanPlenoAwal(1, true - Dilanjutkan)",
    kontrak.connect(pimpinan).putuskanPlenoAwal(
      1,
      true,
      DATA_HASH.plenoAwal001,
      "offchain://bawaslu/001/pleno-awal",
      ""
    )
  );
  await cetakGas(
    "catatKlarifikasiDanKajianAkhir(1)",
    kontrak.connect(staf).catatKlarifikasiDanKajianAkhir(
      1,
      DATA_HASH.klarifikasi001,
      DATA_HASH.kajianAkhir001,
      "offchain://bawaslu/001/klarifikasi-akhir"
    )
  );
  await cetakGas(
    "tetapkanPlenoAkhirDanRekomendasi(1, Administrasi=1, KPU=1)",
    kontrak.connect(pimpinan).tetapkanPlenoAkhirDanRekomendasi(
      1,
      1,
      1,
      DATA_HASH.plenoAkhir001,
      "offchain://bawaslu/001/rekomendasi-kpu"
    )
  );
  await cetakGas(
    "konfirmasiRekomendasi(1, oleh KPU)",
    kontrak.connect(kpu).konfirmasiRekomendasi(
      1,
      "DITERIMA_DAN_DITINDAKLANJUTI",
      DATA_HASH.tindakLanjutKpu001,
      "offchain://kpu/001/tindak-lanjut"
    )
  );

  console.log("\n3. Alur B: Laporan #2 Ditolak karena Kedaluwarsa");
  await cetakGas(
    "catatLaporanMasuk(002/LP/PL/Kab/05.05/X/2026)",
    kontrak.connect(staf).catatLaporanMasuk(
      "002/LP/PL/Kab/05.05/X/2026",
      DATA_HASH.form002,
      "offchain://bawaslu/002/form"
    )
  );
  await cetakGas(
    "periksaDanRegistrasi(2, false, KEDALUWARSA_LEBIH_7_HARI)",
    kontrak.connect(staf).periksaDanRegistrasi(
      2,
      false,
      "",
      "KEDALUWARSA_LEBIH_7_HARI"
    )
  );

  console.log("\n4. Alur C: Laporan #3 Dihentikan pada Pleno Awal");
  await cetakGas(
    "catatLaporanMasuk(003/LP/PL/Kab/05.05/X/2026)",
    kontrak.connect(staf).catatLaporanMasuk(
      "003/LP/PL/Kab/05.05/X/2026",
      DATA_HASH.form003,
      "offchain://bawaslu/003/form"
    )
  );
  await cetakGas(
    "periksaDanRegistrasi(3, true, 003/Reg/LP/PL/Kab/05.05/X/2026)",
    kontrak.connect(staf).periksaDanRegistrasi(
      3,
      true,
      "003/Reg/LP/PL/Kab/05.05/X/2026",
      ""
    )
  );
  await cetakGas(
    "catatKajianAwal(3)",
    kontrak.connect(staf).catatKajianAwal(
      3,
      DATA_HASH.kajianAwal003,
      "offchain://bawaslu/003/kajian-awal"
    )
  );
  await cetakGas(
    "putuskanPlenoAwal(3, false, BUKAN_PELANGGARAN_PEMILU)",
    kontrak.connect(pimpinan).putuskanPlenoAwal(
      3,
      false,
      DATA_HASH.plenoAwal003,
      "offchain://bawaslu/003/pleno-awal",
      "BUKAN_PELANGGARAN_PEMILU"
    )
  );

  console.log("\n5. Verifikasi Integritas Hash Dokumen oleh Auditor (Akun 6)");
  const cocokAsli = await kontrak
    .connect(auditor)
    .verifikasiHashDokumen(1, 1, DATA_HASH.kajianAwal001);
  const cocokRevisi = await kontrak
    .connect(auditor)
    .verifikasiHashDokumen(1, 2, DATA_HASH.kajianAwal001Revisi);
  const cocokPalsu = await kontrak
    .connect(auditor)
    .verifikasiHashDokumen(1, 1, DATA_HASH.tamperedKajianAwal);
  console.log("  verifikasiHashDokumen(1, 1, kajianAwal001)       :", cocokAsli);
  console.log("  verifikasiHashDokumen(1, 2, kajianAwal001Revisi) :", cocokRevisi);
  console.log("  verifikasiHashDokumen(1, 1, tamperedKajianAwal)  :", cocokPalsu);

  console.log("\n6. Ringkasan Akhir");
  console.log("  Total laporan tercatat :", (await kontrak.jumlahLaporan()).toString());
  console.log(
    "  Jumlah dokumen Lap #1  :",
    (await kontrak.ambilJumlahDokumen(1)).toString()
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
