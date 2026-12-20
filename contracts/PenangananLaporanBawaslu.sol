// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title PenangananLaporanBawaslu
 * @notice Prototipe smart contract untuk Tugas Besar Mata Kuliah Blockchain (DSI60221),
 *         Kelompok 7, Departemen Sistem Informasi, FTI Universitas Andalas.
 *         Kasus: Penanganan Laporan Dugaan Pelanggaran Pemilu di Bawaslu Kabupaten Kerinci.
 * @dev Kontrak ini menerapkan arsitektur hybrid: data pribadi dan berkas asli disimpan
 *      secara off-chain, sedangkan metadata transaksi, status laporan, jejak peran pelaku,
 *      referensi lokasi berkas, dan nilai hash SHA-256 dicatat secara on-chain (append-only).
 *      Seluruh data yang digunakan pada simulasi bersifat fiktif.
 */
contract PenangananLaporanBawaslu {
    // -------------------------------------------------------------------------
    // Enumerasi dan Struktur Data
    // -------------------------------------------------------------------------

    enum StatusLaporan {
        Diterima,          // 0
        Ditolak,           // 1
        Terregistrasi,     // 2
        KajianAwal,        // 3
        Dilanjutkan,       // 4
        Dihentikan,        // 5
        KajianAkhir,       // 6
        Direkomendasikan,  // 7
        Ditindaklanjuti    // 8
    }

    enum JenisPelanggaran {
        BelumDitetapkan,   // 0
        Administrasi,      // 1
        KodeEtik,          // 2
        PidanaPemilu,      // 3
        HukumLainnyaASN    // 4
    }

    enum InstansiTujuan {
        BelumAda,          // 0
        KPU,               // 1
        DKPP,              // 2
        SentraGakkumdu,    // 3
        BKN                // 4
    }

    struct Laporan {
        uint idLaporan;
        string nomorLaporan;
        string nomorRegister;
        StatusLaporan status;
        JenisPelanggaran jenisPelanggaran;
        InstansiTujuan instansiTujuan;
        string kodeAlasan;
        string statusTindakLanjut;
        address penanggungJawab;
        uint waktuDibuat;
        uint waktuDiperbarui;
        bool ada;
    }

    struct RiwayatDokumen {
        string jenisDokumen;
        bytes32 hashDokumen;
        string referensiOffChain;
        uint versi;
        string catatan;
        uint waktu;
        address dicatatOleh;
    }

    // -------------------------------------------------------------------------
    // State Variables (Kontrol Akses & Penyimpanan On-Chain)
    // -------------------------------------------------------------------------

    address public pemilik;
    address public calonPemilik;
    bool public dijeda;
    uint public jumlahStaf;
    uint public jumlahPimpinan;

    mapping(address => bool) public adalahStaf;
    mapping(address => bool) public adalahPimpinan;
    mapping(InstansiTujuan => address) public alamatInstansi;

    uint private penghitungLaporan;
    mapping(uint => Laporan) private daftarLaporan;
    mapping(uint => RiwayatDokumen[]) private riwayatDokumen;
    mapping(bytes32 => bool) private nomorLaporanTerpakai;
    mapping(bytes32 => bool) private nomorRegisterTerpakai;

    // -------------------------------------------------------------------------
    // Events (Jejak Audit)
    // -------------------------------------------------------------------------

    event StafDitambahkan(address indexed akun, address indexed oleh);
    event StafDihapus(address indexed akun, address indexed oleh);
    event PimpinanDitambahkan(address indexed akun, address indexed oleh);
    event PimpinanDihapus(address indexed akun, address indexed oleh);
    event InstansiPenerimaDiatur(
        InstansiTujuan indexed instansi,
        address indexed akun,
        address indexed oleh
    );
    event InstansiPenerimaDihapus(
        InstansiTujuan indexed instansi,
        address indexed akunLama,
        address indexed oleh
    );
    event KepemilikanDiusulkan(
        address indexed pemilikSaatIni,
        address indexed calon
    );
    event KepemilikanDialihkan(
        address indexed pemilikLama,
        address indexed pemilikBaru
    );
    event KontrakDijeda(address indexed oleh);
    event KontrakDilanjutkan(address indexed oleh);

    event LaporanMasukDicatat(
        uint indexed idLaporan,
        string nomorLaporan,
        bytes32 hashFormDanBukti,
        address indexed dicatatOleh
    );
    event PemeriksaanDanRegistrasiDicatat(
        uint indexed idLaporan,
        bool memenuhiSyarat,
        string nomorRegister,
        string kodeAlasan,
        StatusLaporan statusBaru,
        address indexed dicatatOleh
    );
    event KajianAwalDicatat(
        uint indexed idLaporan,
        bytes32 hashKajianAwal,
        address indexed dicatatOleh
    );
    event PlenoAwalDiputuskan(
        uint indexed idLaporan,
        bool dilanjutkan,
        bytes32 hashBAPlenoAwal,
        string kodeAlasan,
        StatusLaporan statusBaru,
        address indexed diputuskanOleh
    );
    event KlarifikasiDanKajianAkhirDicatat(
        uint indexed idLaporan,
        bytes32 hashKlarifikasi,
        bytes32 hashKajianAkhir,
        address indexed dicatatOleh
    );
    event PlenoAkhirDanRekomendasiDitetapkan(
        uint indexed idLaporan,
        JenisPelanggaran jenisPelanggaran,
        InstansiTujuan indexed instansiTujuan,
        bytes32 hashPlenoDanRekomendasi,
        address indexed ditetapkanOleh
    );
    event RekomendasiDikonfirmasi(
        uint indexed idLaporan,
        InstansiTujuan indexed instansi,
        string statusTindakLanjut,
        bytes32 hashBuktiTindakLanjut,
        address indexed dikonfirmasiOleh
    );
    event DokumenDiperbarui(
        uint indexed idLaporan,
        uint indexed versi,
        string jenisDokumen,
        bytes32 hashDokumenBaru,
        string kodeAlasan,
        address indexed dicatatOleh
    );

    // -------------------------------------------------------------------------
    // Constructor & Modifiers
    // -------------------------------------------------------------------------

    constructor() {
        pemilik = msg.sender;
    }

    modifier hanyaPemilik() {
        _cekPemilik();
        _;
    }

    modifier hanyaStaf() {
        _cekStaf();
        _;
    }

    modifier hanyaPimpinan() {
        _cekPimpinan();
        _;
    }

    modifier hanyaStafAtauPimpinan() {
        _cekStafAtauPimpinan();
        _;
    }

    modifier saatAktif() {
        _cekAktif();
        _;
    }

    modifier laporanAda(uint _idLaporan) {
        _cekLaporanAda(_idLaporan);
        _;
    }

    // -------------------------------------------------------------------------
    // Fungsi Internal Bantu
    // -------------------------------------------------------------------------

    function _cekPemilik() internal view {
        require(msg.sender == pemilik, "Akses ditolak: hanya pemilik kontrak");
    }

    function _cekStaf() internal view {
        require(adalahStaf[msg.sender], "Akses ditolak: akun bukan staf terdaftar");
    }

    function _cekPimpinan() internal view {
        require(
            adalahPimpinan[msg.sender],
            "Akses ditolak: akun bukan pimpinan terdaftar"
        );
    }

    function _cekStafAtauPimpinan() internal view {
        require(
            adalahStaf[msg.sender] || adalahPimpinan[msg.sender],
            "Akses ditolak: hanya staf atau pimpinan terdaftar"
        );
    }

    function _cekAktif() internal view {
        require(!dijeda, "Kontrak sedang dijeda");
    }

    function _cekLaporanAda(uint _idLaporan) internal view {
        require(daftarLaporan[_idLaporan].ada, "Laporan tidak ditemukan");
    }

    function _cekValidIndeksDokumen(
        uint _idLaporan,
        uint _indeksDokumen
    ) internal view {
        require(
            _indeksDokumen < riwayatDokumen[_idLaporan].length,
            "Indeks dokumen tidak ditemukan"
        );
    }

    function _validasiHashDanRef(
        bytes32 _hashDokumen,
        string memory _referensiOffChain
    ) internal pure {
        require(_hashDokumen != bytes32(0), "Hash dokumen tidak boleh nol");
        require(
            bytes(_referensiOffChain).length > 0,
            "Referensi dokumen tidak boleh kosong"
        );
    }

    function _tambahDokumen(
        uint _idLaporan,
        string memory _jenisDokumen,
        bytes32 _hashDokumen,
        string memory _referensiOffChain,
        string memory _catatan
    ) internal returns (uint versiBaru) {
        versiBaru = riwayatDokumen[_idLaporan].length + 1;
        riwayatDokumen[_idLaporan].push(
            RiwayatDokumen({
                jenisDokumen: _jenisDokumen,
                hashDokumen: _hashDokumen,
                referensiOffChain: _referensiOffChain,
                versi: versiBaru,
                catatan: _catatan,
                waktu: block.timestamp,
                dicatatOleh: msg.sender
            })
        );
    }

    // -------------------------------------------------------------------------
    // Manajemen Peran, Pengalihan Kepemilikan Dua Tahap, dan Jeda Darurat
    // -------------------------------------------------------------------------

    function tambahStaf(address _akun) public hanyaPemilik {
        require(_akun != address(0), "Alamat staf tidak valid");
        require(!adalahStaf[_akun], "Akun sudah terdaftar sebagai staf");
        adalahStaf[_akun] = true;
        jumlahStaf += 1;
        emit StafDitambahkan(_akun, msg.sender);
    }

    function hapusStaf(address _akun) public hanyaPemilik {
        require(adalahStaf[_akun], "Akun bukan staf aktif");
        adalahStaf[_akun] = false;
        jumlahStaf -= 1;
        emit StafDihapus(_akun, msg.sender);
    }

    function tambahPimpinan(address _akun) public hanyaPemilik {
        require(_akun != address(0), "Alamat pimpinan tidak valid");
        require(!adalahPimpinan[_akun], "Akun sudah terdaftar sebagai pimpinan");
        adalahPimpinan[_akun] = true;
        jumlahPimpinan += 1;
        emit PimpinanDitambahkan(_akun, msg.sender);
    }

    function hapusPimpinan(address _akun) public hanyaPemilik {
        require(adalahPimpinan[_akun], "Akun bukan pimpinan aktif");
        adalahPimpinan[_akun] = false;
        jumlahPimpinan -= 1;
        emit PimpinanDihapus(_akun, msg.sender);
    }

    function aturInstansiPenerima(
        InstansiTujuan _instansi,
        address _akun
    ) public hanyaPemilik {
        require(_instansi != InstansiTujuan.BelumAda, "Instansi tujuan tidak valid");
        require(_akun != address(0), "Alamat instansi tidak valid");
        alamatInstansi[_instansi] = _akun;
        emit InstansiPenerimaDiatur(_instansi, _akun, msg.sender);
    }

    function hapusInstansiPenerima(InstansiTujuan _instansi) public hanyaPemilik {
        require(_instansi != InstansiTujuan.BelumAda, "Instansi tujuan tidak valid");
        address akunLama = alamatInstansi[_instansi];
        require(akunLama != address(0), "Instansi belum terdaftar");
        alamatInstansi[_instansi] = address(0);
        emit InstansiPenerimaDihapus(_instansi, akunLama, msg.sender);
    }

    function usulkanPemilik(address _calon) public hanyaPemilik {
        require(_calon != address(0), "Alamat calon pemilik tidak valid");
        require(_calon != pemilik, "Alamat sudah menjadi pemilik saat ini");
        calonPemilik = _calon;
        emit KepemilikanDiusulkan(msg.sender, _calon);
    }

    function terimaKepemilikan() public {
        require(
            msg.sender == calonPemilik,
            "Hanya calon pemilik yang dapat menerima"
        );
        address pemilikLama = pemilik;
        pemilik = msg.sender;
        calonPemilik = address(0);
        emit KepemilikanDialihkan(pemilikLama, msg.sender);
    }

    function jeda() public hanyaPemilik {
        require(!dijeda, "Kontrak sudah dijeda");
        dijeda = true;
        emit KontrakDijeda(msg.sender);
    }

    function lanjutkan() public hanyaPemilik {
        require(dijeda, "Kontrak tidak sedang dijeda");
        dijeda = false;
        emit KontrakDilanjutkan(msg.sender);
    }

    // -------------------------------------------------------------------------
    // Fungsi Proses Bisnis Utama (7 Transaksi Inti + 1 Pembaruan Dokumen)
    // -------------------------------------------------------------------------

    /**
     * @notice 1. Mencatat laporan masuk dan menugaskan pencatat sebagai PIC awal.
     */
    function catatLaporanMasuk(
        string memory _nomorLaporan,
        bytes32 _hashFormDanBukti,
        string memory _referensiOffChain
    ) public hanyaStaf saatAktif returns (uint idLaporanBaru) {
        require(bytes(_nomorLaporan).length > 0, "Nomor laporan tidak boleh kosong");
        bytes32 kunciNomor = keccak256(bytes(_nomorLaporan));
        require(!nomorLaporanTerpakai[kunciNomor], "Nomor laporan sudah terdaftar");
        _validasiHashDanRef(_hashFormDanBukti, _referensiOffChain);

        penghitungLaporan += 1;
        idLaporanBaru = penghitungLaporan;
        nomorLaporanTerpakai[kunciNomor] = true;

        daftarLaporan[idLaporanBaru] = Laporan({
            idLaporan: idLaporanBaru,
            nomorLaporan: _nomorLaporan,
            nomorRegister: "",
            status: StatusLaporan.Diterima,
            jenisPelanggaran: JenisPelanggaran.BelumDitetapkan,
            instansiTujuan: InstansiTujuan.BelumAda,
            kodeAlasan: "",
            statusTindakLanjut: "",
            penanggungJawab: msg.sender,
            waktuDibuat: block.timestamp,
            waktuDiperbarui: block.timestamp,
            ada: true
        });

        _tambahDokumen(
            idLaporanBaru,
            "FormLaporanDanBukti",
            _hashFormDanBukti,
            _referensiOffChain,
            "Pencatatan awal laporan masuk"
        );

        emit LaporanMasukDicatat(
            idLaporanBaru,
            _nomorLaporan,
            _hashFormDanBukti,
            msg.sender
        );
    }

    /**
     * @notice 2. Mencatat hasil pemeriksaan syarat formil/materiil dan registrasi laporan.
     */
    function periksaDanRegistrasi(
        uint _idLaporan,
        bool _memenuhiSyarat,
        string memory _nomorRegister,
        string memory _kodeAlasan
    ) public hanyaStaf saatAktif laporanAda(_idLaporan) {
        Laporan storage l = daftarLaporan[_idLaporan];
        require(
            l.status == StatusLaporan.Diterima,
            "Tahap tidak sesuai: status harus Diterima"
        );

        if (_memenuhiSyarat) {
            require(
                bytes(_nomorRegister).length > 0,
                "Nomor register tidak boleh kosong"
            );
            bytes32 kunciReg = keccak256(bytes(_nomorRegister));
            require(!nomorRegisterTerpakai[kunciReg], "Nomor register sudah digunakan");
            nomorRegisterTerpakai[kunciReg] = true;
            l.nomorRegister = _nomorRegister;
            l.status = StatusLaporan.Terregistrasi;
        } else {
            require(
                bytes(_kodeAlasan).length > 0,
                "Kode alasan penolakan wajib diisi"
            );
            l.kodeAlasan = _kodeAlasan;
            l.status = StatusLaporan.Ditolak;
        }

        l.waktuDiperbarui = block.timestamp;
        emit PemeriksaanDanRegistrasiDicatat(
            _idLaporan,
            _memenuhiSyarat,
            l.nomorRegister,
            l.kodeAlasan,
            l.status,
            msg.sender
        );
    }

    /**
     * @notice 3. Mencatat hash dokumen kajian awal oleh staf.
     */
    function catatKajianAwal(
        uint _idLaporan,
        bytes32 _hashKajianAwal,
        string memory _referensiOffChain
    ) public hanyaStaf saatAktif laporanAda(_idLaporan) {
        Laporan storage l = daftarLaporan[_idLaporan];
        require(
            l.status == StatusLaporan.Terregistrasi,
            "Tahap tidak sesuai: status harus Terregistrasi"
        );
        _validasiHashDanRef(_hashKajianAwal, _referensiOffChain);

        l.status = StatusLaporan.KajianAwal;
        l.waktuDiperbarui = block.timestamp;

        _tambahDokumen(
            _idLaporan,
            "KajianAwal",
            _hashKajianAwal,
            _referensiOffChain,
            "Dokumen kajian awal staf"
        );

        emit KajianAwalDicatat(_idLaporan, _hashKajianAwal, msg.sender);
    }

    /**
     * @notice 4. Mencatat keputusan rapat pleno awal oleh pimpinan.
     */
    function putuskanPlenoAwal(
        uint _idLaporan,
        bool _dilanjutkan,
        bytes32 _hashBAPlenoAwal,
        string memory _referensiOffChain,
        string memory _kodeAlasan
    ) public hanyaPimpinan saatAktif laporanAda(_idLaporan) {
        Laporan storage l = daftarLaporan[_idLaporan];
        require(
            l.status == StatusLaporan.KajianAwal,
            "Tahap tidak sesuai: status harus KajianAwal"
        );
        _validasiHashDanRef(_hashBAPlenoAwal, _referensiOffChain);

        if (_dilanjutkan) {
            l.status = StatusLaporan.Dilanjutkan;
        } else {
            require(
                bytes(_kodeAlasan).length > 0,
                "Kode alasan penghentian wajib diisi"
            );
            l.kodeAlasan = _kodeAlasan;
            l.status = StatusLaporan.Dihentikan;
        }

        l.waktuDiperbarui = block.timestamp;

        _tambahDokumen(
            _idLaporan,
            "BA_PlenoAwal",
            _hashBAPlenoAwal,
            _referensiOffChain,
            _dilanjutkan ? "Pleno awal dilanjutkan" : _kodeAlasan
        );

        emit PlenoAwalDiputuskan(
            _idLaporan,
            _dilanjutkan,
            _hashBAPlenoAwal,
            l.kodeAlasan,
            l.status,
            msg.sender
        );
    }

    /**
     * @notice 5. Mencatat berita acara klarifikasi dan kajian akhir oleh staf.
     */
    function catatKlarifikasiDanKajianAkhir(
        uint _idLaporan,
        bytes32 _hashKlarifikasi,
        bytes32 _hashKajianAkhir,
        string memory _referensiOffChain
    ) public hanyaStaf saatAktif laporanAda(_idLaporan) {
        Laporan storage l = daftarLaporan[_idLaporan];
        require(
            l.status == StatusLaporan.Dilanjutkan,
            "Tahap tidak sesuai: status harus Dilanjutkan"
        );
        require(_hashKlarifikasi != bytes32(0), "Hash klarifikasi tidak boleh nol");
        _validasiHashDanRef(_hashKajianAkhir, _referensiOffChain);

        l.status = StatusLaporan.KajianAkhir;
        l.waktuDiperbarui = block.timestamp;

        _tambahDokumen(
            _idLaporan,
            "BA_Klarifikasi",
            _hashKlarifikasi,
            _referensiOffChain,
            "Berita acara klarifikasi"
        );
        _tambahDokumen(
            _idLaporan,
            "KajianAkhir",
            _hashKajianAkhir,
            _referensiOffChain,
            "Dokumen kajian akhir staf"
        );

        emit KlarifikasiDanKajianAkhirDicatat(
            _idLaporan,
            _hashKlarifikasi,
            _hashKajianAkhir,
            msg.sender
        );
    }

    /**
     * @notice 6. Menetapkan hasil pleno akhir dan meneruskan rekomendasi ke instansi tujuan.
     */
    function tetapkanPlenoAkhirDanRekomendasi(
        uint _idLaporan,
        JenisPelanggaran _jenisPelanggaran,
        InstansiTujuan _instansiTujuan,
        bytes32 _hashPlenoDanRekomendasi,
        string memory _referensiOffChain
    ) public hanyaPimpinan saatAktif laporanAda(_idLaporan) {
        Laporan storage l = daftarLaporan[_idLaporan];
        require(
            l.status == StatusLaporan.KajianAkhir,
            "Tahap tidak sesuai: status harus KajianAkhir"
        );
        require(
            _jenisPelanggaran != JenisPelanggaran.BelumDitetapkan,
            "Jenis pelanggaran tidak valid"
        );
        require(
            _instansiTujuan != InstansiTujuan.BelumAda,
            "Instansi tujuan tidak valid"
        );
        require(
            alamatInstansi[_instansiTujuan] != address(0),
            "Instansi tujuan belum terdaftar"
        );
        _validasiHashDanRef(_hashPlenoDanRekomendasi, _referensiOffChain);

        l.jenisPelanggaran = _jenisPelanggaran;
        l.instansiTujuan = _instansiTujuan;
        l.status = StatusLaporan.Direkomendasikan;
        l.waktuDiperbarui = block.timestamp;

        _tambahDokumen(
            _idLaporan,
            "BA_PlenoAkhir_Dan_Rekomendasi",
            _hashPlenoDanRekomendasi,
            _referensiOffChain,
            "Penetapan pleno akhir dan surat rekomendasi"
        );

        emit PlenoAkhirDanRekomendasiDitetapkan(
            _idLaporan,
            _jenisPelanggaran,
            _instansiTujuan,
            _hashPlenoDanRekomendasi,
            msg.sender
        );
    }

    /**
     * @notice 7. Mengonfirmasi penerimaan dan tindak lanjut rekomendasi oleh instansi tujuan.
     */
    function konfirmasiRekomendasi(
        uint _idLaporan,
        string memory _statusTindakLanjut,
        bytes32 _hashBuktiTindakLanjut,
        string memory _referensiOffChain
    ) public saatAktif laporanAda(_idLaporan) {
        Laporan storage l = daftarLaporan[_idLaporan];
        require(
            l.status == StatusLaporan.Direkomendasikan,
            "Tahap tidak sesuai: status harus Direkomendasikan"
        );
        require(
            msg.sender == alamatInstansi[l.instansiTujuan],
            "Akses ditolak: hanya instansi penerima tujuan yang berwenang"
        );
        require(
            bytes(_statusTindakLanjut).length > 0,
            "Status tindak lanjut tidak boleh kosong"
        );
        _validasiHashDanRef(_hashBuktiTindakLanjut, _referensiOffChain);

        l.statusTindakLanjut = _statusTindakLanjut;
        l.status = StatusLaporan.Ditindaklanjuti;
        l.waktuDiperbarui = block.timestamp;

        _tambahDokumen(
            _idLaporan,
            "Bukti_TindakLanjut_Instansi",
            _hashBuktiTindakLanjut,
            _referensiOffChain,
            _statusTindakLanjut
        );

        emit RekomendasiDikonfirmasi(
            _idLaporan,
            l.instansiTujuan,
            _statusTindakLanjut,
            _hashBuktiTindakLanjut,
            msg.sender
        );
    }

    /**
     * @notice 8. Menambahkan versi hash dokumen baru secara append-only tanpa menghapus riwayat lama.
     */
    function perbaruiHashDokumen(
        uint _idLaporan,
        string memory _jenisDokumen,
        bytes32 _hashDokumenBaru,
        string memory _referensiOffChain,
        string memory _kodeAlasan
    ) public hanyaStafAtauPimpinan saatAktif laporanAda(_idLaporan) {
        Laporan storage l = daftarLaporan[_idLaporan];
        require(
            l.status != StatusLaporan.Ditolak &&
                l.status != StatusLaporan.Dihentikan &&
                l.status != StatusLaporan.Ditindaklanjuti,
            "Laporan sudah selesai dan tidak dapat diperbarui"
        );
        require(bytes(_jenisDokumen).length > 0, "Jenis dokumen tidak boleh kosong");
        require(bytes(_kodeAlasan).length > 0, "Kode alasan pembaruan wajib diisi");
        _validasiHashDanRef(_hashDokumenBaru, _referensiOffChain);

        l.waktuDiperbarui = block.timestamp;
        uint versiBaru = _tambahDokumen(
            _idLaporan,
            _jenisDokumen,
            _hashDokumenBaru,
            _referensiOffChain,
            _kodeAlasan
        );

        emit DokumenDiperbarui(
            _idLaporan,
            versiBaru,
            _jenisDokumen,
            _hashDokumenBaru,
            _kodeAlasan,
            msg.sender
        );
    }

    // -------------------------------------------------------------------------
    // Fungsi Pembacaan dan Verifikasi Integritas (Terbuka untuk Auditor/Publik)
    // -------------------------------------------------------------------------

    function jumlahLaporan() public view returns (uint) {
        return penghitungLaporan;
    }

    function ambilRingkasanLaporan(
        uint _idLaporan
    )
        public
        view
        laporanAda(_idLaporan)
        returns (
            string memory nomorLaporan,
            string memory nomorRegister,
            StatusLaporan status,
            JenisPelanggaran jenisPelanggaran,
            InstansiTujuan instansiTujuan,
            address penanggungJawab
        )
    {
        Laporan storage l = daftarLaporan[_idLaporan];
        return (
            l.nomorLaporan,
            l.nomorRegister,
            l.status,
            l.jenisPelanggaran,
            l.instansiTujuan,
            l.penanggungJawab
        );
    }

    function ambilMetadataLaporan(
        uint _idLaporan
    )
        public
        view
        laporanAda(_idLaporan)
        returns (
            string memory kodeAlasan,
            string memory statusTindakLanjut,
            uint waktuDibuat,
            uint waktuDiperbarui,
            uint jumlahDokumen
        )
    {
        Laporan storage l = daftarLaporan[_idLaporan];
        return (
            l.kodeAlasan,
            l.statusTindakLanjut,
            l.waktuDibuat,
            l.waktuDiperbarui,
            riwayatDokumen[_idLaporan].length
        );
    }

    function ambilJumlahDokumen(
        uint _idLaporan
    ) public view laporanAda(_idLaporan) returns (uint) {
        return riwayatDokumen[_idLaporan].length;
    }

    function ambilRiwayatDokumen(
        uint _idLaporan,
        uint _indeksDokumen
    )
        public
        view
        laporanAda(_idLaporan)
        returns (
            string memory jenisDokumen,
            bytes32 hashDokumen,
            string memory referensiOffChain,
            uint versi,
            string memory catatan,
            uint waktu,
            address dicatatOleh
        )
    {
        _cekValidIndeksDokumen(_idLaporan, _indeksDokumen);
        RiwayatDokumen storage d = riwayatDokumen[_idLaporan][_indeksDokumen];
        return (
            d.jenisDokumen,
            d.hashDokumen,
            d.referensiOffChain,
            d.versi,
            d.catatan,
            d.waktu,
            d.dicatatOleh
        );
    }

    function verifikasiHashDokumen(
        uint _idLaporan,
        uint _indeksDokumen,
        bytes32 _hashYangDiuji
    ) public view laporanAda(_idLaporan) returns (bool) {
        _cekValidIndeksDokumen(_idLaporan, _indeksDokumen);
        return riwayatDokumen[_idLaporan][_indeksDokumen].hashDokumen == _hashYangDiuji;
    }
}
