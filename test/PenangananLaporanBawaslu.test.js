const { expect } = require("chai");
const { ethers } = require("hardhat");

function sha256Hex(teks) {
  return ethers.sha256(ethers.toUtf8Bytes(teks));
}

const Status = {
  Diterima: 0,
  Ditolak: 1,
  Terregistrasi: 2,
  KajianAwal: 3,
  Dilanjutkan: 4,
  Dihentikan: 5,
  KajianAkhir: 6,
  Direkomendasikan: 7,
  Ditindaklanjuti: 8,
};

const JenisPelanggaran = {
  BelumDitetapkan: 0,
  Administrasi: 1,
  KodeEtik: 2,
  PidanaPemilu: 3,
  HukumLainnyaASN: 4,
};

const InstansiTujuan = {
  BelumAda: 0,
  KPU: 1,
  DKPP: 2,
  SentraGakkumdu: 3,
  BKN: 4,
};

describe("PenangananLaporanBawaslu", function () {
  let kontrak;
  let owner, staf, pimpinan, kpu, bkn, auditor, calonPemilik;

  const HASH_FORM_1 = sha256Hex("FORM_B1_BUKTI_LAPORAN_001_FIKTIF");
  const HASH_KAJIAN_AWAL_1 = sha256Hex("KAJIAN_AWAL_LAPORAN_001_FIKTIF");
  const HASH_KAJIAN_AWAL_1_REVISI = sha256Hex("KAJIAN_AWAL_LAPORAN_001_REVISI_FIKTIF");
  const HASH_PLENO_AWAL_1 = sha256Hex("BA_PLENO_AWAL_LAPORAN_001_FIKTIF");
  const HASH_KLARIFIKASI_1 = sha256Hex("BA_KLARIFIKASI_LAPORAN_001_FIKTIF");
  const HASH_KAJIAN_AKHIR_1 = sha256Hex("KAJIAN_AKHIR_LAPORAN_001_FIKTIF");
  const HASH_PLENO_AKHIR_1 = sha256Hex("BA_PLENO_AKHIR_DAN_REKOM_001_FIKTIF");
  const HASH_BUKTI_KPU_1 = sha256Hex("SURAT_TINDAK_LANJUT_KPU_001_FIKTIF");

  async function deployDanSiapkanPeran() {
    [owner, staf, pimpinan, kpu, bkn, auditor, calonPemilik] =
      await ethers.getSigners();
    const Factory = await ethers.getContractFactory("PenangananLaporanBawaslu");
    kontrak = await Factory.deploy();
    await kontrak.waitForDeployment();

    await kontrak.connect(owner).tambahStaf(staf.address);
    await kontrak.connect(owner).tambahPimpinan(pimpinan.address);
    await kontrak
      .connect(owner)
      .aturInstansiPenerima(InstansiTujuan.KPU, kpu.address);
    await kontrak
      .connect(owner)
      .aturInstansiPenerima(InstansiTujuan.BKN, bkn.address);
  }

  async function jalankanSampaiKajianAkhir(nomorLaporan, nomorRegister) {
    await kontrak
      .connect(staf)
      .catatLaporanMasuk(nomorLaporan, HASH_FORM_1, "offchain://bawaslu/001/form");
    const idLaporan = await kontrak.jumlahLaporan();
    await kontrak
      .connect(staf)
      .periksaDanRegistrasi(idLaporan, true, nomorRegister, "");
    await kontrak
      .connect(staf)
      .catatKajianAwal(idLaporan, HASH_KAJIAN_AWAL_1, "offchain://bawaslu/001/kajian-awal");
    await kontrak
      .connect(pimpinan)
      .putuskanPlenoAwal(
        idLaporan,
        true,
        HASH_PLENO_AWAL_1,
        "offchain://bawaslu/001/pleno-awal",
        ""
      );
    await kontrak
      .connect(staf)
      .catatKlarifikasiDanKajianAkhir(
        idLaporan,
        HASH_KLARIFIKASI_1,
        HASH_KAJIAN_AKHIR_1,
        "offchain://bawaslu/001/klarifikasi-akhir"
      );
    return idLaporan;
  }

  beforeEach(async function () {
    await deployDanSiapkanPeran();
  });

  // =========================================================================
  // 1. Deployment, RBAC, dan Pengalihan Kepemilikan Dua Tahap
  // =========================================================================
  describe("1. Deployment, RBAC, dan Pengalihan Kepemilikan Dua Tahap", function () {
    it("menetapkan pemilik awal, status tidak dijeda, dan jumlah laporan nol", async function () {
      const Factory = await ethers.getContractFactory("PenangananLaporanBawaslu");
      const kBaru = await Factory.deploy();
      await kBaru.waitForDeployment();

      expect(await kBaru.pemilik()).to.equal(owner.address);
      expect(await kBaru.dijeda()).to.equal(false);
      expect(await kBaru.jumlahStaf()).to.equal(0);
      expect(await kBaru.jumlahPimpinan()).to.equal(0);
      expect(await kBaru.jumlahLaporan()).to.equal(0);
    });

    it("memungkinkan pemilik menambah dan mencabut staf, pimpinan, serta instansi penerima", async function () {
      expect(await kontrak.adalahStaf(staf.address)).to.equal(true);
      expect(await kontrak.jumlahStaf()).to.equal(1);
      expect(await kontrak.adalahPimpinan(pimpinan.address)).to.equal(true);
      expect(await kontrak.jumlahPimpinan()).to.equal(1);
      expect(await kontrak.alamatInstansi(InstansiTujuan.KPU)).to.equal(kpu.address);

      await expect(kontrak.connect(owner).hapusStaf(staf.address))
        .to.emit(kontrak, "StafDihapus")
        .withArgs(staf.address, owner.address);
      expect(await kontrak.adalahStaf(staf.address)).to.equal(false);
      expect(await kontrak.jumlahStaf()).to.equal(0);

      await expect(kontrak.connect(owner).hapusPimpinan(pimpinan.address))
        .to.emit(kontrak, "PimpinanDihapus")
        .withArgs(pimpinan.address, owner.address);
      expect(await kontrak.adalahPimpinan(pimpinan.address)).to.equal(false);
      expect(await kontrak.jumlahPimpinan()).to.equal(0);

      await expect(
        kontrak.connect(owner).hapusInstansiPenerima(InstansiTujuan.BKN)
      )
        .to.emit(kontrak, "InstansiPenerimaDihapus")
        .withArgs(InstansiTujuan.BKN, bkn.address, owner.address);
      expect(await kontrak.alamatInstansi(InstansiTujuan.BKN)).to.equal(
        ethers.ZeroAddress
      );
    });

    it("menolak pendaftaran address(0), peran ganda, dan penghapusan peran tidak aktif", async function () {
      await expect(
        kontrak.connect(owner).tambahStaf(ethers.ZeroAddress)
      ).to.be.revertedWith("Alamat staf tidak valid");
      await expect(
        kontrak.connect(owner).tambahStaf(staf.address)
      ).to.be.revertedWith("Akun sudah terdaftar sebagai staf");
      await expect(
        kontrak.connect(owner).hapusStaf(auditor.address)
      ).to.be.revertedWith("Akun bukan staf aktif");

      await expect(
        kontrak.connect(owner).tambahPimpinan(ethers.ZeroAddress)
      ).to.be.revertedWith("Alamat pimpinan tidak valid");
      await expect(
        kontrak.connect(owner).tambahPimpinan(pimpinan.address)
      ).to.be.revertedWith("Akun sudah terdaftar sebagai pimpinan");
      await expect(
        kontrak.connect(owner).hapusPimpinan(auditor.address)
      ).to.be.revertedWith("Akun bukan pimpinan aktif");

      await expect(
        kontrak
          .connect(owner)
          .aturInstansiPenerima(InstansiTujuan.BelumAda, auditor.address)
      ).to.be.revertedWith("Instansi tujuan tidak valid");
      await expect(
        kontrak
          .connect(owner)
          .aturInstansiPenerima(InstansiTujuan.DKPP, ethers.ZeroAddress)
      ).to.be.revertedWith("Alamat instansi tidak valid");
      await expect(
        kontrak.connect(owner).hapusInstansiPenerima(InstansiTujuan.DKPP)
      ).to.be.revertedWith("Instansi belum terdaftar");
    });

    it("menolak non-owner mengelola peran", async function () {
      await expect(
        kontrak.connect(staf).tambahStaf(auditor.address)
      ).to.be.revertedWith("Akses ditolak: hanya pemilik kontrak");
      await expect(
        kontrak.connect(pimpinan).tambahPimpinan(auditor.address)
      ).to.be.revertedWith("Akses ditolak: hanya pemilik kontrak");
      await expect(
        kontrak
          .connect(auditor)
          .aturInstansiPenerima(InstansiTujuan.DKPP, auditor.address)
      ).to.be.revertedWith("Akses ditolak: hanya pemilik kontrak");
    });

    it("menjalankan pengalihan kepemilikan dua tahap dengan benar", async function () {
      await expect(
        kontrak.connect(owner).usulkanPemilik(ethers.ZeroAddress)
      ).to.be.revertedWith("Alamat calon pemilik tidak valid");
      await expect(
        kontrak.connect(owner).usulkanPemilik(owner.address)
      ).to.be.revertedWith("Alamat sudah menjadi pemilik saat ini");

      await expect(kontrak.connect(owner).usulkanPemilik(calonPemilik.address))
        .to.emit(kontrak, "KepemilikanDiusulkan")
        .withArgs(owner.address, calonPemilik.address);

      // Kepemilikan belum berpindah sebelum diterima
      expect(await kontrak.pemilik()).to.equal(owner.address);
      expect(await kontrak.calonPemilik()).to.equal(calonPemilik.address);

      // Pihak selain calon ditolak
      await expect(
        kontrak.connect(auditor).terimaKepemilikan()
      ).to.be.revertedWith("Hanya calon pemilik yang dapat menerima");

      // Calon menerima kepemilikan
      await expect(kontrak.connect(calonPemilik).terimaKepemilikan())
        .to.emit(kontrak, "KepemilikanDialihkan")
        .withArgs(owner.address, calonPemilik.address);

      expect(await kontrak.pemilik()).to.equal(calonPemilik.address);
      expect(await kontrak.calonPemilik()).to.equal(ethers.ZeroAddress);

      // Pemilik lama kehilangan akses, pemilik baru memperoleh akses
      await expect(
        kontrak.connect(owner).tambahStaf(auditor.address)
      ).to.be.revertedWith("Akses ditolak: hanya pemilik kontrak");
      await expect(kontrak.connect(calonPemilik).tambahStaf(auditor.address))
        .to.emit(kontrak, "StafDitambahkan")
        .withArgs(auditor.address, calonPemilik.address);
    });
  });

  // =========================================================================
  // 2. Positive Testing (Alur Bisnis Utama)
  // =========================================================================
  describe("2. Positive Testing (Alur Bisnis Utama)", function () {
    it("menjalankan Alur A lengkap dari Diterima hingga Ditindaklanjuti oleh KPU", async function () {
      const nomorLP = "001/LP/PL/Kab/05.05/X/2026";
      const nomorReg = "001/Reg/LP/PL/Kab/05.05/X/2026";

      await expect(
        kontrak
          .connect(staf)
          .catatLaporanMasuk(nomorLP, HASH_FORM_1, "offchain://bawaslu/001/form")
      )
        .to.emit(kontrak, "LaporanMasukDicatat")
        .withArgs(1, nomorLP, HASH_FORM_1, staf.address);

      await expect(
        kontrak.connect(staf).periksaDanRegistrasi(1, true, nomorReg, "")
      )
        .to.emit(kontrak, "PemeriksaanDanRegistrasiDicatat")
        .withArgs(1, true, nomorReg, "", Status.Terregistrasi, staf.address);

      await expect(
        kontrak
          .connect(staf)
          .catatKajianAwal(1, HASH_KAJIAN_AWAL_1, "offchain://bawaslu/001/kajian-awal")
      )
        .to.emit(kontrak, "KajianAwalDicatat")
        .withArgs(1, HASH_KAJIAN_AWAL_1, staf.address);

      await expect(
        kontrak
          .connect(pimpinan)
          .putuskanPlenoAwal(
            1,
            true,
            HASH_PLENO_AWAL_1,
            "offchain://bawaslu/001/pleno-awal",
            ""
          )
      )
        .to.emit(kontrak, "PlenoAwalDiputuskan")
        .withArgs(1, true, HASH_PLENO_AWAL_1, "", Status.Dilanjutkan, pimpinan.address);

      await expect(
        kontrak
          .connect(staf)
          .catatKlarifikasiDanKajianAkhir(
            1,
            HASH_KLARIFIKASI_1,
            HASH_KAJIAN_AKHIR_1,
            "offchain://bawaslu/001/klarifikasi-akhir"
          )
      )
        .to.emit(kontrak, "KlarifikasiDanKajianAkhirDicatat")
        .withArgs(1, HASH_KLARIFIKASI_1, HASH_KAJIAN_AKHIR_1, staf.address);

      await expect(
        kontrak
          .connect(pimpinan)
          .tetapkanPlenoAkhirDanRekomendasi(
            1,
            JenisPelanggaran.Administrasi,
            InstansiTujuan.KPU,
            HASH_PLENO_AKHIR_1,
            "offchain://bawaslu/001/rekomendasi-kpu"
          )
      )
        .to.emit(kontrak, "PlenoAkhirDanRekomendasiDitetapkan")
        .withArgs(
          1,
          JenisPelanggaran.Administrasi,
          InstansiTujuan.KPU,
          HASH_PLENO_AKHIR_1,
          pimpinan.address
        );

      await expect(
        kontrak
          .connect(kpu)
          .konfirmasiRekomendasi(
            1,
            "DITERIMA_DAN_DITINDAKLANJUTI",
            HASH_BUKTI_KPU_1,
            "offchain://kpu/001/tindak-lanjut"
          )
      )
        .to.emit(kontrak, "RekomendasiDikonfirmasi")
        .withArgs(
          1,
          InstansiTujuan.KPU,
          "DITERIMA_DAN_DITINDAKLANJUTI",
          HASH_BUKTI_KPU_1,
          kpu.address
        );

      // Verifikasi pembacaan oleh Auditor (tanpa peran khusus)
      const ringkasan = await kontrak.connect(auditor).ambilRingkasanLaporan(1);
      expect(ringkasan.nomorLaporan).to.equal(nomorLP);
      expect(ringkasan.nomorRegister).to.equal(nomorReg);
      expect(ringkasan.status).to.equal(Status.Ditindaklanjuti);
      expect(ringkasan.jenisPelanggaran).to.equal(JenisPelanggaran.Administrasi);
      expect(ringkasan.instansiTujuan).to.equal(InstansiTujuan.KPU);
      expect(ringkasan.penanggungJawab).to.equal(staf.address);

      const meta = await kontrak.connect(auditor).ambilMetadataLaporan(1);
      expect(meta.statusTindakLanjut).to.equal("DITERIMA_DAN_DITINDAKLANJUTI");
      // Form(0), KajianAwal(1), BA_PlenoAwal(2), BA_Klarifikasi(3), KajianAkhir(4), BA_PlenoAkhir_Dan_Rekomendasi(5), Bukti_TindakLanjut_Instansi(6)
      expect(meta.jumlahDokumen).to.equal(7);
      expect(await kontrak.connect(auditor).ambilJumlahDokumen(1)).to.equal(7);

      // Verifikasi jejak pelaku (accountability)
      const dokPleno = await kontrak.connect(auditor).ambilRiwayatDokumen(1, 2);
      expect(dokPleno.jenisDokumen).to.equal("BA_PlenoAwal");
      expect(dokPleno.dicatatOleh).to.equal(pimpinan.address);

      const dokKpu = await kontrak.connect(auditor).ambilRiwayatDokumen(1, 6);
      expect(dokKpu.jenisDokumen).to.equal("Bukti_TindakLanjut_Instansi");
      expect(dokKpu.dicatatOleh).to.equal(kpu.address);
    });

    it("menjalankan Alur B laporan ditolak saat pemeriksaan syarat", async function () {
      await kontrak
        .connect(staf)
        .catatLaporanMasuk(
          "002/LP/PL/Kab/05.05/X/2026",
          HASH_FORM_1,
          "offchain://bawaslu/002/form"
        );

      await expect(
        kontrak
          .connect(staf)
          .periksaDanRegistrasi(1, false, "", "KEDALUWARSA_LEBIH_7_HARI")
      )
        .to.emit(kontrak, "PemeriksaanDanRegistrasiDicatat")
        .withArgs(
          1,
          false,
          "",
          "KEDALUWARSA_LEBIH_7_HARI",
          Status.Ditolak,
          staf.address
        );

      const ringkasan = await kontrak.connect(auditor).ambilRingkasanLaporan(1);
      const meta = await kontrak.connect(auditor).ambilMetadataLaporan(1);
      expect(ringkasan.status).to.equal(Status.Ditolak);
      expect(meta.kodeAlasan).to.equal("KEDALUWARSA_LEBIH_7_HARI");
    });

    it("menjalankan Alur C laporan dihentikan pada pleno awal", async function () {
      await kontrak
        .connect(staf)
        .catatLaporanMasuk(
          "003/LP/PL/Kab/05.05/X/2026",
          HASH_FORM_1,
          "offchain://bawaslu/003/form"
        );
      await kontrak
        .connect(staf)
        .periksaDanRegistrasi(1, true, "003/Reg/LP/PL/Kab/05.05/X/2026", "");
      await kontrak
        .connect(staf)
        .catatKajianAwal(1, HASH_KAJIAN_AWAL_1, "offchain://bawaslu/003/kajian-awal");

      await expect(
        kontrak
          .connect(pimpinan)
          .putuskanPlenoAwal(
            1,
            false,
            HASH_PLENO_AWAL_1,
            "offchain://bawaslu/003/pleno-awal",
            "BUKAN_PELANGGARAN_PEMILU"
          )
      )
        .to.emit(kontrak, "PlenoAwalDiputuskan")
        .withArgs(
          1,
          false,
          HASH_PLENO_AWAL_1,
          "BUKAN_PELANGGARAN_PEMILU",
          Status.Dihentikan,
          pimpinan.address
        );

      const ringkasan = await kontrak.connect(auditor).ambilRingkasanLaporan(1);
      const meta = await kontrak.connect(auditor).ambilMetadataLaporan(1);
      expect(ringkasan.status).to.equal(Status.Dihentikan);
      expect(meta.kodeAlasan).to.equal("BUKAN_PELANGGARAN_PEMILU");
    });

    it("menjalankan Alur D pembaruan hash dokumen append-only dan verifikasi hash", async function () {
      await kontrak
        .connect(staf)
        .catatLaporanMasuk(
          "004/LP/PL/Kab/05.05/X/2026",
          HASH_FORM_1,
          "offchain://bawaslu/004/form"
        );
      await kontrak
        .connect(staf)
        .periksaDanRegistrasi(1, true, "004/Reg/LP/PL/Kab/05.05/X/2026", "");
      await kontrak
        .connect(staf)
        .catatKajianAwal(1, HASH_KAJIAN_AWAL_1, "offchain://bawaslu/004/kajian-awal-v1");

      // Pembaruan dokumen secara append-only
      await expect(
        kontrak
          .connect(staf)
          .perbaruiHashDokumen(
            1,
            "KajianAwal",
            HASH_KAJIAN_AWAL_1_REVISI,
            "offchain://bawaslu/004/kajian-awal-v2",
            "KOREKSI_TYPO_PASAL"
          )
      )
        .to.emit(kontrak, "DokumenDiperbarui")
        .withArgs(
          1,
          3,
          "KajianAwal",
          HASH_KAJIAN_AWAL_1_REVISI,
          "KOREKSI_TYPO_PASAL",
          staf.address
        );

      // Dokumen lama tetap tersimpan dan tidak tertimpa
      expect(await kontrak.connect(auditor).ambilJumlahDokumen(1)).to.equal(3);
      expect(
        await kontrak.connect(auditor).verifikasiHashDokumen(1, 1, HASH_KAJIAN_AWAL_1)
      ).to.equal(true);
      expect(
        await kontrak
          .connect(auditor)
          .verifikasiHashDokumen(1, 2, HASH_KAJIAN_AWAL_1_REVISI)
      ).to.equal(true);

      // Hash yang diubah sedikit menghasilkan false
      const hashPalsu = sha256Hex("KAJIAN_AWAL_LAPORAN_001_FIKTI");
      expect(
        await kontrak.connect(auditor).verifikasiHashDokumen(1, 1, hashPalsu)
      ).to.equal(false);

      // Pimpinan juga diizinkan memperbarui dokumen selama laporan belum selesai
      await expect(
        kontrak
          .connect(pimpinan)
          .perbaruiHashDokumen(
            1,
            "KajianAwal",
            sha256Hex("KAJIAN_AWAL_REVISI_PIMPINAN"),
            "offchain://bawaslu/004/kajian-awal-v3",
            "PENAMBAHAN_REFERENSI_PASAL"
          )
      ).to.emit(kontrak, "DokumenDiperbarui");
    });
  });

  // =========================================================================
  // 3. Negative Testing (Kontrol Akses, Alur Status, dan Validasi Input)
  // =========================================================================
  describe("3. Negative Testing (Kontrol Akses, Alur Status, Validasi Input)", function () {
    it("menegakkan separation of duties antar peran", async function () {
      // Owner tanpa peran staf ditolak mencatat laporan
      await expect(
        kontrak
          .connect(owner)
          .catatLaporanMasuk(
            "010/LP/PL/Kab/05.05/X/2026",
            HASH_FORM_1,
            "offchain://bawaslu/010/form"
          )
      ).to.be.revertedWith("Akses ditolak: akun bukan staf terdaftar");

      // Pimpinan ditolak menjalankan fungsi operasional staf
      await expect(
        kontrak
          .connect(pimpinan)
          .catatLaporanMasuk(
            "010/LP/PL/Kab/05.05/X/2026",
            HASH_FORM_1,
            "offchain://bawaslu/010/form"
          )
      ).to.be.revertedWith("Akses ditolak: akun bukan staf terdaftar");

      // Auditor ditolak pada fungsi tulis
      await expect(
        kontrak
          .connect(auditor)
          .catatLaporanMasuk(
            "010/LP/PL/Kab/05.05/X/2026",
            HASH_FORM_1,
            "offchain://bawaslu/010/form"
          )
      ).to.be.revertedWith("Akses ditolak: akun bukan staf terdaftar");

      await kontrak
        .connect(staf)
        .catatLaporanMasuk(
          "010/LP/PL/Kab/05.05/X/2026",
          HASH_FORM_1,
          "offchain://bawaslu/010/form"
        );
      await expect(
        kontrak
          .connect(pimpinan)
          .periksaDanRegistrasi(1, true, "010/Reg", "")
      ).to.be.revertedWith("Akses ditolak: akun bukan staf terdaftar");

      await kontrak
        .connect(staf)
        .periksaDanRegistrasi(1, true, "010/Reg", "");
      await expect(
        kontrak
          .connect(pimpinan)
          .catatKajianAwal(1, HASH_KAJIAN_AWAL_1, "offchain://bawaslu/010/kajian")
      ).to.be.revertedWith("Akses ditolak: akun bukan staf terdaftar");

      await kontrak
        .connect(staf)
        .catatKajianAwal(1, HASH_KAJIAN_AWAL_1, "offchain://bawaslu/010/kajian");

      // Staf ditolak memutus pleno awal
      await expect(
        kontrak
          .connect(staf)
          .putuskanPlenoAwal(
            1,
            true,
            HASH_PLENO_AWAL_1,
            "offchain://bawaslu/010/pleno",
            ""
          )
      ).to.be.revertedWith("Akses ditolak: akun bukan pimpinan terdaftar");

      await kontrak
        .connect(pimpinan)
        .putuskanPlenoAwal(
          1,
          true,
          HASH_PLENO_AWAL_1,
          "offchain://bawaslu/010/pleno",
          ""
        );

      // Pimpinan ditolak mencatat klarifikasi dan kajian akhir
      await expect(
        kontrak
          .connect(pimpinan)
          .catatKlarifikasiDanKajianAkhir(
            1,
            HASH_KLARIFIKASI_1,
            HASH_KAJIAN_AKHIR_1,
            "offchain://bawaslu/010/akhir"
          )
      ).to.be.revertedWith("Akses ditolak: akun bukan staf terdaftar");

      await kontrak
        .connect(staf)
        .catatKlarifikasiDanKajianAkhir(
          1,
          HASH_KLARIFIKASI_1,
          HASH_KAJIAN_AKHIR_1,
          "offchain://bawaslu/010/akhir"
        );

      // Staf ditolak menetapkan pleno akhir
      await expect(
        kontrak
          .connect(staf)
          .tetapkanPlenoAkhirDanRekomendasi(
            1,
            JenisPelanggaran.Administrasi,
            InstansiTujuan.KPU,
            HASH_PLENO_AKHIR_1,
            "offchain://bawaslu/010/rekom"
          )
      ).to.be.revertedWith("Akses ditolak: akun bukan pimpinan terdaftar");

      // Auditor ditolak memperbarui hash dokumen
      await expect(
        kontrak
          .connect(auditor)
          .perbaruiHashDokumen(
            1,
            "KajianAwal",
            HASH_KAJIAN_AWAL_1_REVISI,
            "offchain://bawaslu/010/rev",
            "REVISI"
          )
      ).to.be.revertedWith("Akses ditolak: hanya staf atau pimpinan terdaftar");
    });

    it("menolak instansi lain mengonfirmasi rekomendasi milik instansi tujuan", async function () {
      const id = await jalankanSampaiKajianAkhir(
        "011/LP/PL/Kab/05.05/X/2026",
        "011/Reg/LP/PL/Kab/05.05/X/2026"
      );
      await kontrak
        .connect(pimpinan)
        .tetapkanPlenoAkhirDanRekomendasi(
          id,
          JenisPelanggaran.Administrasi,
          InstansiTujuan.KPU,
          HASH_PLENO_AKHIR_1,
          "offchain://bawaslu/011/rekom-kpu"
        );

      // BKN mencoba mengonfirmasi rekomendasi milik KPU -> ditolak
      await expect(
        kontrak
          .connect(bkn)
          .konfirmasiRekomendasi(
            id,
            "DITERIMA",
            HASH_BUKTI_KPU_1,
            "offchain://bkn/011/bukti"
          )
      ).to.be.revertedWith(
        "Akses ditolak: hanya instansi penerima tujuan yang berwenang"
      );

      // State tetap Direkomendasikan
      const ringkasan = await kontrak.ambilRingkasanLaporan(id);
      expect(ringkasan.status).to.equal(Status.Direkomendasikan);
    });

    it("menolak staf yang sudah dicabut hak aksesnya sementara data lama tetap utuh", async function () {
      await kontrak
        .connect(staf)
        .catatLaporanMasuk(
          "012/LP/PL/Kab/05.05/X/2026",
          HASH_FORM_1,
          "offchain://bawaslu/012/form"
        );
      await kontrak.connect(owner).hapusStaf(staf.address);

      await expect(
        kontrak
          .connect(staf)
          .catatLaporanMasuk(
            "013/LP/PL/Kab/05.05/X/2026",
            HASH_FORM_1,
            "offchain://bawaslu/013/form"
          )
      ).to.be.revertedWith("Akses ditolak: akun bukan staf terdaftar");

      expect(await kontrak.jumlahLaporan()).to.equal(1);
      const ringkasan = await kontrak.connect(auditor).ambilRingkasanLaporan(1);
      expect(ringkasan.nomorLaporan).to.equal("012/LP/PL/Kab/05.05/X/2026");
    });

    it("menolak lompatan tahapan status dan pembaruan laporan yang sudah selesai", async function () {
      await kontrak
        .connect(staf)
        .catatLaporanMasuk(
          "014/LP/PL/Kab/05.05/X/2026",
          HASH_FORM_1,
          "offchain://bawaslu/014/form"
        );

      // Langsung ke kajian awal sebelum registrasi -> ditolak
      await expect(
        kontrak
          .connect(staf)
          .catatKajianAwal(1, HASH_KAJIAN_AWAL_1, "offchain://bawaslu/014/kajian")
      ).to.be.revertedWith("Tahap tidak sesuai: status harus Terregistrasi");

      // Langsung pleno awal sebelum kajian awal -> ditolak
      await expect(
        kontrak
          .connect(pimpinan)
          .putuskanPlenoAwal(
            1,
            true,
            HASH_PLENO_AWAL_1,
            "offchain://bawaslu/014/pleno",
            ""
          )
      ).to.be.revertedWith("Tahap tidak sesuai: status harus KajianAwal");

      // Tolak laporan lalu coba perbarui dokumen -> ditolak
      await kontrak
        .connect(staf)
        .periksaDanRegistrasi(1, false, "", "SYARAT_TIDAK_LENGKAP");
      await expect(
        kontrak
          .connect(staf)
          .perbaruiHashDokumen(
            1,
            "FormLaporanDanBukti",
            HASH_KAJIAN_AWAL_1_REVISI,
            "offchain://bawaslu/014/rev",
            "COBA_REVISI"
          )
      ).to.be.revertedWith("Laporan sudah selesai dan tidak dapat diperbarui");

      // Alur lengkap lalu konfirmasi dua kali -> ditolak
      const id2 = await jalankanSampaiKajianAkhir(
        "015/LP/PL/Kab/05.05/X/2026",
        "015/Reg/LP/PL/Kab/05.05/X/2026"
      );
      await kontrak
        .connect(pimpinan)
        .tetapkanPlenoAkhirDanRekomendasi(
          id2,
          JenisPelanggaran.HukumLainnyaASN,
          InstansiTujuan.BKN,
          HASH_PLENO_AKHIR_1,
          "offchain://bawaslu/015/rekom-bkn"
        );
      await kontrak
        .connect(bkn)
        .konfirmasiRekomendasi(
          id2,
          "DITERIMA",
          HASH_BUKTI_KPU_1,
          "offchain://bkn/015/bukti"
        );
      await expect(
        kontrak
          .connect(bkn)
          .konfirmasiRekomendasi(
            id2,
            "ULANG",
            HASH_BUKTI_KPU_1,
            "offchain://bkn/015/bukti-2"
          )
      ).to.be.revertedWith("Tahap tidak sesuai: status harus Direkomendasikan");
    });

    it("memvalidasi seluruh input tidak sah, duplikat, dan indeks di luar jangkauan", async function () {
      await expect(
        kontrak
          .connect(staf)
          .catatLaporanMasuk("", HASH_FORM_1, "offchain://bawaslu/020/form")
      ).to.be.revertedWith("Nomor laporan tidak boleh kosong");
      await expect(
        kontrak
          .connect(staf)
          .catatLaporanMasuk(
            "020/LP",
            ethers.ZeroHash,
            "offchain://bawaslu/020/form"
          )
      ).to.be.revertedWith("Hash dokumen tidak boleh nol");
      await expect(
        kontrak
          .connect(staf)
          .catatLaporanMasuk("020/LP", HASH_FORM_1, "")
      ).to.be.revertedWith("Referensi dokumen tidak boleh kosong");

      await kontrak
        .connect(staf)
        .catatLaporanMasuk("020/LP", HASH_FORM_1, "offchain://bawaslu/020/form");
      await expect(
        kontrak
          .connect(staf)
          .catatLaporanMasuk("020/LP", HASH_FORM_1, "offchain://bawaslu/020/form-2")
      ).to.be.revertedWith("Nomor laporan sudah terdaftar");

      await expect(
        kontrak.connect(staf).periksaDanRegistrasi(1, true, "", "")
      ).to.be.revertedWith("Nomor register tidak boleh kosong");
      await expect(
        kontrak.connect(staf).periksaDanRegistrasi(1, false, "", "")
      ).to.be.revertedWith("Kode alasan penolakan wajib diisi");

      await kontrak.connect(staf).periksaDanRegistrasi(1, true, "020/REG", "");
      await kontrak
        .connect(staf)
        .catatLaporanMasuk("021/LP", HASH_FORM_1, "offchain://bawaslu/021/form");
      await expect(
        kontrak.connect(staf).periksaDanRegistrasi(2, true, "020/REG", "")
      ).to.be.revertedWith("Nomor register sudah digunakan");

      const id3 = await jalankanSampaiKajianAkhir("022/LP", "022/REG");
      await expect(
        kontrak
          .connect(pimpinan)
          .tetapkanPlenoAkhirDanRekomendasi(
            id3,
            JenisPelanggaran.BelumDitetapkan,
            InstansiTujuan.KPU,
            HASH_PLENO_AKHIR_1,
            "offchain://bawaslu/022/rekom"
          )
      ).to.be.revertedWith("Jenis pelanggaran tidak valid");
      await expect(
        kontrak
          .connect(pimpinan)
          .tetapkanPlenoAkhirDanRekomendasi(
            id3,
            JenisPelanggaran.KodeEtik,
            InstansiTujuan.BelumAda,
            HASH_PLENO_AKHIR_1,
            "offchain://bawaslu/022/rekom"
          )
      ).to.be.revertedWith("Instansi tujuan tidak valid");
      await expect(
        kontrak
          .connect(pimpinan)
          .tetapkanPlenoAkhirDanRekomendasi(
            id3,
            JenisPelanggaran.KodeEtik,
            InstansiTujuan.DKPP, // belum didaftarkan
            HASH_PLENO_AKHIR_1,
            "offchain://bawaslu/022/rekom"
          )
      ).to.be.revertedWith("Instansi tujuan belum terdaftar");

      // ID laporan dan indeks dokumen di luar jangkauan
      await expect(kontrak.ambilRingkasanLaporan(99)).to.be.revertedWith(
        "Laporan tidak ditemukan"
      );
      await expect(kontrak.ambilRiwayatDokumen(1, 99)).to.be.revertedWith(
        "Indeks dokumen tidak ditemukan"
      );
      await expect(
        kontrak.verifikasiHashDokumen(1, 99, HASH_FORM_1)
      ).to.be.revertedWith("Indeks dokumen tidak ditemukan");
    });
  });

  // =========================================================================
  // 4. Penghentian Darurat (Pause) dan Sifat Append-Only
  // =========================================================================
  describe("4. Penghentian Darurat (Pause) dan Sifat Append-Only", function () {
    it("menolak jeda/lanjutkan oleh non-owner serta mencegah panggilan ganda", async function () {
      await expect(kontrak.connect(staf).jeda()).to.be.revertedWith(
        "Akses ditolak: hanya pemilik kontrak"
      );
      await expect(kontrak.connect(owner).lanjutkan()).to.be.revertedWith(
        "Kontrak tidak sedang dijeda"
      );
      await expect(kontrak.connect(owner).jeda())
        .to.emit(kontrak, "KontrakDijeda")
        .withArgs(owner.address);
      await expect(kontrak.connect(owner).jeda()).to.be.revertedWith(
        "Kontrak sudah dijeda"
      );
    });

    it("menolak semua transaksi bisnis saat dijeda tetapi tetap membuka akses baca", async function () {
      const id = await jalankanSampaiKajianAkhir("030/LP", "030/REG");
      await kontrak
        .connect(pimpinan)
        .tetapkanPlenoAkhirDanRekomendasi(
          id,
          JenisPelanggaran.Administrasi,
          InstansiTujuan.KPU,
          HASH_PLENO_AKHIR_1,
          "offchain://bawaslu/030/rekom"
        );

      await kontrak.connect(owner).jeda();
      expect(await kontrak.dijeda()).to.equal(true);

      await expect(
        kontrak
          .connect(staf)
          .catatLaporanMasuk("031/LP", HASH_FORM_1, "offchain://bawaslu/031/form")
      ).to.be.revertedWith("Kontrak sedang dijeda");
      await expect(
        kontrak
          .connect(kpu)
          .konfirmasiRekomendasi(
            id,
            "DITERIMA",
            HASH_BUKTI_KPU_1,
            "offchain://kpu/030/bukti"
          )
      ).to.be.revertedWith("Kontrak sedang dijeda");
      await expect(
        kontrak
          .connect(staf)
          .perbaruiHashDokumen(
            id,
            "KajianAwal",
            HASH_KAJIAN_AWAL_1_REVISI,
            "offchain://bawaslu/030/rev",
            "REVISI"
          )
      ).to.be.revertedWith("Kontrak sedang dijeda");

      // Auditor tetap dapat membaca dan memverifikasi hash saat kontrak dijeda
      const ringkasan = await kontrak.connect(auditor).ambilRingkasanLaporan(id);
      expect(ringkasan.nomorLaporan).to.equal("030/LP");
      expect(
        await kontrak.connect(auditor).verifikasiHashDokumen(id, 0, HASH_FORM_1)
      ).to.equal(true);

      // Setelah dilanjutkan, transaksi kembali berjalan normal
      await expect(kontrak.connect(owner).lanjutkan())
        .to.emit(kontrak, "KontrakDilanjutkan")
        .withArgs(owner.address);
      await expect(
        kontrak
          .connect(kpu)
          .konfirmasiRekomendasi(
            id,
            "DITERIMA",
            HASH_BUKTI_KPU_1,
            "offchain://kpu/030/bukti"
          )
      ).to.emit(kontrak, "RekomendasiDikonfirmasi");
    });

    it("tidak menyediakan fungsi untuk mengubah atau menghapus riwayat laporan/dokumen", async function () {
      const namaFungsi = kontrak.interface.fragments
        .filter((f) => f.type === "function")
        .map((f) => f.name.toLowerCase());

      const terlarang = ["ubah", "edit", "update", "delete", "hapuslaporan", "hapusdokumen"];
      for (const kata of terlarang) {
        const ditemukan = namaFungsi.find((n) => n.includes(kata));
        expect(ditemukan, `Ditemukan fungsi terlarang: ${ditemukan}`).to.equal(
          undefined
        );
      }
    });
  });
});
