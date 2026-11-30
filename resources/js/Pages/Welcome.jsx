import { useMemo, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    Cpu,
    CreditCard,
    FolderKanban,
    Image as ImageIcon,
    MapPin,
    Package,
    Phone,
    Printer,
    QrCode,
    Search,
    ShieldCheck,
} from 'lucide-react';
import StatusBadge from '../Components/StatusBadge';

export default function Welcome({ alatList = [], kategoriList = [], stats = {} }) {
    const { auth, app_settings } = usePage().props;
    const [search, setSearch] = useState('');
    const [selectedKategori, setSelectedKategori] = useState('');

    const filteredAlat = useMemo(() => {
        return alatList.filter((item) => {
            const matchSearch =
                !search.trim() ||
                item.nama_alat.toLowerCase().includes(search.toLowerCase()) ||
                item.kode_alat.toLowerCase().includes(search.toLowerCase());
            const matchKategori = !selectedKategori || String(item.id_kategori) === String(selectedKategori);
            return matchSearch && matchKategori;
        });
    }, [alatList, search, selectedKategori]);

    const dashboardUrl =
        auth?.user?.role === 'admin'
            ? '/admin/dashboard'
            : auth?.user?.role === 'petugas'
            ? '/petugas/dashboard'
            : '/peminjam/alat';

    const formatRupiah = (val) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

    return (
        <div className="min-h-screen bg-[#F7F8F7] text-[#111814]">
            <Head title="Beranda" />

            {/* Top Info Bar */}
            <div className="bg-[#0F3D27] text-white/90 text-[11px] py-2 px-4">
                <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-4">
                        <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#FACC15]" />
                            {app_settings?.alamat_instansi || 'Laboratorium Rekayasa Perangkat Lunak (RPL)'}
                        </span>
                        {app_settings?.telp_instansi && (
                            <span className="inline-flex items-center gap-1.5">
                                <Phone className="w-3.5 h-3.5 text-[#FACC15]" />
                                {app_settings.telp_instansi}
                            </span>
                        )}
                    </div>
                    <span className="font-medium text-white/80">
                        {app_settings?.nama_instansi || 'SMK PGRI 2 PONOROGO'}
                    </span>
                </div>
            </div>

            {/* Navbar */}
            <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-[#E6EAE7]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        {app_settings?.logo_url ? (
                            <img
                                src={app_settings.logo_url}
                                alt="Logo"
                                className="w-10 h-10 rounded-xl object-contain bg-[#F7F8F7] p-1 border border-[#E6EAE7]"
                            />
                        ) : (
                            <div className="w-10 h-10 rounded-xl bg-[#176B45] text-white flex items-center justify-center">
                                <Cpu className="w-5 h-5" />
                            </div>
                        )}
                        <div className="leading-tight">
                            <p className="text-sm font-bold text-[#111814]">
                                {app_settings?.nama_aplikasi || 'SIM-LAB RPL'}
                            </p>
                            <p className="text-[11px] text-[#6B7670]">
                                {app_settings?.nama_instansi || 'Laboratorium RPL'}
                            </p>
                        </div>
                    </div>

                    <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-[#4E5A53]">
                        <a href="#beranda" className="hover:text-[#176B45]">Beranda</a>
                        <a href="#tentang" className="hover:text-[#176B45]">Tentang Lab</a>
                        <a href="#kategori" className="hover:text-[#176B45]">Kategori</a>
                        <a href="#katalog" className="hover:text-[#176B45]">Katalog Alat</a>
                    </nav>

                    <div className="flex items-center gap-2">
                        {auth?.user ? (
                            <Link
                                href={dashboardUrl}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#176B45] hover:bg-[#135336] text-white text-xs font-semibold"
                            >
                                <span>Ke Dashboard</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/login"
                                    className="px-4 py-2 rounded-full border border-[#D4DBD6] bg-white hover:bg-[#F2F4F2] text-[#111814] text-xs font-semibold"
                                >
                                    Masuk
                                </Link>
                                <Link
                                    href="/register"
                                    className="px-4 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#0F3D27] text-xs font-bold shadow-2xs"
                                >
                                    Daftar Siswa
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            {/* Hero Section */}
            <section
                id="beranda"
                className="relative bg-cover bg-center text-white py-14 sm:py-20 px-4 overflow-hidden"
                style={{ backgroundImage: "url('/images/hero-lab-rpl.jpg')" }}
            >
                <div className="absolute inset-0 bg-gradient-to-r from-[#0B2E1E]/90 via-[#0F3D27]/75 to-[#0B2E1E]/55" />
                <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-7 space-y-5">
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-[#FDE047] text-xs font-semibold">
                            Selamat Datang di {app_settings?.nama_aplikasi || 'SIM-LAB RPL'}
                        </span>
                        <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight tracking-tight">
                            Kelola Peminjaman Alat Lab{' '}
                            <span className="text-[#FACC15]">Lebih Cepat & Terdata</span>
                        </h1>
                        <p className="text-sm sm:text-base text-white/85 max-w-2xl leading-relaxed">
                            {app_settings?.subjudul_aplikasi ||
                                'Sistem Informasi Peminjaman Alat & Inventaris Laboratorium Rekayasa Perangkat Lunak'}{' '}
                            dengan dukungan Barcode Scanner, Kartu RFID Siswa, dan Cetak Bukti Resmi.
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-2">
                            <a
                                href="#katalog"
                                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#0F3D27] text-xs sm:text-sm font-bold shadow-md"
                            >
                                <span>Jelajahi Alat Lab</span>
                                <ArrowRight className="w-4 h-4" />
                            </a>
                            <Link
                                href={auth?.user ? dashboardUrl : '/login'}
                                className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-white/40 hover:bg-white/10 text-white text-xs sm:text-sm font-semibold"
                            >
                                <span>{auth?.user ? 'Buka Dashboard' : 'Login / Tap RFID'}</span>
                            </Link>
                        </div>
                    </div>

                    <div className="lg:col-span-5 grid grid-cols-2 gap-4">
                        <div className="p-5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
                            <p className="text-3xl font-extrabold text-[#FACC15]">{stats.total_aset ?? 0}</p>
                            <p className="text-xs text-white/80 mt-1">Total Unit Aset Lab</p>
                        </div>
                        <div className="p-5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
                            <p className="text-3xl font-extrabold text-white">{stats.total_jenis_alat ?? 0}</p>
                            <p className="text-xs text-white/80 mt-1">Jenis Peralatan</p>
                        </div>
                        <div className="p-5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
                            <p className="text-3xl font-extrabold text-white">{stats.total_kategori ?? 0}</p>
                            <p className="text-xs text-white/80 mt-1">Kategori Inventaris</p>
                        </div>
                        <div className="p-5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
                            <p className="text-3xl font-extrabold text-[#FACC15]">{app_settings?.maks_pinjam_aktif ?? 3}x</p>
                            <p className="text-xs text-white/80 mt-1">Kuota Pinjam Siswa</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5 Feature Highlights Strip */}
            <section className="bg-white border-b border-[#E6EAE7] py-6 px-4">
                <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-center">
                    {[
                        { icon: Package, title: 'Inventaris Terpadu', desc: 'Stok tersedia & dipinjam real-time' },
                        { icon: QrCode, title: 'Barcode Scanner', desc: 'Cek stok & kembali cepat' },
                        { icon: CreditCard, title: 'Kartu RFID Siswa', desc: 'Login & layanan tanpa ribet' },
                        { icon: Printer, title: 'Cetak Bukti Resmi', desc: 'Struk pinjam & kwitansi kembali' },
                        { icon: ShieldCheck, title: 'Audit & Laporan', desc: 'Export PDF & Excel instan' },
                    ].map((f) => {
                        const Icon = f.icon;
                        return (
                            <div key={f.title} className="p-3 rounded-xl flex flex-col items-center">
                                <div className="p-2.5 rounded-xl bg-[#E8F3EC] text-[#176B45] mb-2">
                                    <Icon className="w-5 h-5" />
                                </div>
                                <p className="text-xs font-bold text-[#111814]">{f.title}</p>
                                <p className="text-[11px] text-[#7D8781] mt-0.5">{f.desc}</p>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Tentang Lab RPL */}
            <section id="tentang" className="py-12 px-4">
                <div className="max-w-7xl mx-auto bg-white rounded-3xl border border-[#E6EAE7] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#0F3D27] to-[#176B45] text-white p-8 flex flex-col justify-between min-h-56">
                        <div>
                            <p className="text-xs uppercase tracking-widest text-[#FACC15] font-bold">Tata Tertib Lab</p>
                            <h3 className="text-2xl font-bold mt-2">Aturan Peminjaman Alat</h3>
                        </div>
                        <div className="space-y-2 text-xs text-white/90 mt-6">
                            <p>• Batas maksimal pinjaman aktif: <strong>{app_settings?.maks_pinjam_aktif ?? 3} transaksi</strong></p>
                            <p>• Durasi default peminjaman: <strong>{app_settings?.default_durasi_hari ?? 3} hari</strong></p>
                            <p>• Denda keterlambatan: <strong>{formatRupiah(app_settings?.tarif_denda_per_hari ?? 2000)} / hari / unit</strong></p>
                        </div>
                    </div>

                    <div className="lg:col-span-7 space-y-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#176B45]">Tentang Laboratorium</p>
                        <h2 className="text-2xl sm:text-3xl font-bold text-[#111814]">
                            Selamat Datang di {app_settings?.nama_aplikasi || 'SIM-LAB RPL'}
                        </h2>
                        <p className="text-sm text-[#4E5A53] leading-relaxed">
                            Laboratorium Rekayasa Perangkat Lunak (RPL) {app_settings?.nama_instansi || ''} menyediakan
                            berbagai perangkat praktikum jaringan, komputer, elektronika, dan presentasi untuk mendukung
                            kegiatan belajar mengajar siswa secara tertib dan transparan.
                        </p>
                        <ul className="space-y-2 text-xs sm:text-sm text-[#4E5A53]">
                            <li className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-[#176B45] shrink-0" />
                                <span>Ajukan peminjaman langsung dari akun siswa atau meja layanan petugas.</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-[#176B45] shrink-0" />
                                <span>Pantau ketersediaan stok dan riwayat peminjaman kapan saja.</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-[#176B45] shrink-0" />
                                <span>Dilengkapi bukti cetak peminjaman & pengembalian resmi ber-barcode.</span>
                            </li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Kategori Alat */}
            <section id="kategori" className="py-8 px-4">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-6">
                        <h2 className="text-2xl font-bold text-[#111814]">Kategori Peralatan Lab</h2>
                        <p className="text-xs text-[#6B7670] mt-1">Pilih kategori untuk melihat peralatan yang tersedia</p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                        {kategoriList.map((k) => (
                            <button
                                key={k.id_kategori}
                                type="button"
                                onClick={() => {
                                    setSelectedKategori(
                                        String(selectedKategori) === String(k.id_kategori) ? '' : String(k.id_kategori)
                                    );
                                    document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
                                }}
                                className={`p-4 rounded-2xl border text-left transition-all ${
                                    String(selectedKategori) === String(k.id_kategori)
                                        ? 'bg-[#176B45] text-white border-[#176B45] shadow-sm'
                                        : 'bg-white border-[#E6EAE7] hover:border-[#176B45] text-[#111814]'
                                }`}
                            >
                                <FolderKanban
                                    className={`w-5 h-5 mb-2 ${
                                        String(selectedKategori) === String(k.id_kategori) ? 'text-[#FACC15]' : 'text-[#176B45]'
                                    }`}
                                />
                                <p className="text-xs font-bold truncate">{k.nama_kategori}</p>
                                <p
                                    className={`text-[11px] truncate mt-0.5 ${
                                        String(selectedKategori) === String(k.id_kategori) ? 'text-white/80' : 'text-[#7D8781]'
                                    }`}
                                >
                                    {k.deskripsi || 'Peralatan praktikum'}
                                </p>
                            </button>
                        ))}
                    </div>
                </div>
            </section>

            {/* Katalog Alat Laboratorium */}
            <section id="katalog" className="py-10 px-4">
                <div className="max-w-7xl mx-auto">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                        <div>
                            <h2 className="text-2xl font-bold text-[#111814]">Katalog Alat Laboratorium</h2>
                            <p className="text-xs text-[#6B7670] mt-0.5">
                                Daftar peralatan yang dapat dipinjam oleh siswa & guru
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative">
                                <Search className="w-4 h-4 text-[#8B958F] absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari alat atau kode..."
                                    className="pl-9 pr-3 py-2 rounded-full border border-[#DCE0DD] bg-white text-xs w-56"
                                />
                            </div>
                            <select
                                value={selectedKategori}
                                onChange={(e) => setSelectedKategori(e.target.value)}
                                className="px-3 py-2 rounded-full border border-[#DCE0DD] bg-white text-xs"
                            >
                                <option value="">Semua Kategori</option>
                                {kategoriList.map((k) => (
                                    <option key={k.id_kategori} value={k.id_kategori}>
                                        {k.nama_kategori}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {filteredAlat.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-[#E6EAE7] p-10 text-center text-sm text-[#7D8781]">
                            Tidak ada alat yang sesuai dengan pencarian.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                            {filteredAlat.map((item) => (
                                <div
                                    key={item.id_alat}
                                    className="bg-white rounded-2xl border border-[#E6EAE7] overflow-hidden shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between"
                                >
                                    <div className="h-40 bg-[#F2F5F3] relative flex items-center justify-center overflow-hidden">
                                        {item.gambar_url ? (
                                            <img
                                                src={item.gambar_url}
                                                alt={item.nama_alat}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <ImageIcon className="w-10 h-10 text-[#9BA39E]" />
                                        )}
                                        <div className="absolute top-2.5 right-2.5">
                                            <StatusBadge value={item.kondisi} />
                                        </div>
                                    </div>

                                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                                        <div>
                                            <p className="text-[11px] font-mono text-[#176B45] font-semibold">
                                                {item.kode_alat} • {item.nama_kategori}
                                            </p>
                                            <h3 className="text-sm font-bold text-[#111814] mt-0.5 line-clamp-1">
                                                {item.nama_alat}
                                            </h3>
                                            {item.keterangan && (
                                                <p className="text-xs text-[#6B7670] mt-1 line-clamp-2">{item.keterangan}</p>
                                            )}
                                        </div>

                                        <div className="pt-3 border-t border-[#EEF2EF] flex items-center justify-between">
                                            <span className="text-xs font-semibold text-[#111814]">
                                                Stok:{' '}
                                                <strong className={item.stok_tersedia > 0 ? 'text-[#176B45]' : 'text-rose-600'}>
                                                    {item.stok_tersedia} unit
                                                </strong>
                                            </span>
                                            <Link
                                                href={auth?.user ? dashboardUrl : '/login'}
                                                className="text-xs font-semibold text-[#176B45] hover:underline"
                                            >
                                                Pinjam →
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* CTA Banner */}
            <section className="py-10 px-4">
                <div className="max-w-7xl mx-auto rounded-3xl bg-gradient-to-r from-[#0F3D27] to-[#176B45] text-white p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div>
                        <h3 className="text-xl font-bold">Siap Meminjam Alat Praktikum?</h3>
                        <p className="text-xs text-white/80 mt-1">
                            Daftar akun siswa sekarang atau langsung tap kartu RFID Anda di halaman login.
                        </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                        <Link
                            href="/register"
                            className="px-5 py-2.5 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#0F3D27] text-xs font-bold"
                        >
                            Daftar Akun
                        </Link>
                        <Link
                            href="/login"
                            className="px-5 py-2.5 rounded-full bg-white text-[#135336] text-xs font-bold"
                        >
                            Masuk
                        </Link>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-[#0B2E1E] text-white/80 py-10 px-4 text-xs">
                <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div>
                        <p className="text-sm font-bold text-white">{app_settings?.nama_aplikasi || 'SIM-LAB RPL'}</p>
                        <p className="text-white/70 mt-1">{app_settings?.nama_instansi || 'SMK PGRI 2 PONOROGO'}</p>
                        <p className="text-white/60 mt-2">{app_settings?.alamat_instansi}</p>
                    </div>
                    <div>
                        <p className="text-sm font-bold text-white mb-2">Navigasi Cepat</p>
                        <ul className="space-y-1.5">
                            <li><a href="#beranda" className="hover:text-white">Beranda</a></li>
                            <li><a href="#tentang" className="hover:text-white">Tentang Lab</a></li>
                            <li><a href="#katalog" className="hover:text-white">Katalog Alat</a></li>
                            <li><Link href="/login" className="hover:text-white">Login Sistem</Link></li>
                        </ul>
                    </div>
                    <div>
                        <p className="text-sm font-bold text-white mb-2">Penanggung Jawab Lab</p>
                        <p>Kepala Lab: {app_settings?.nama_kepala_lab || 'Kepala Lab RPL'}</p>
                        {app_settings?.telp_instansi && <p className="mt-1">Telp: {app_settings.telp_instansi}</p>}
                    </div>
                </div>
            </footer>
        </div>
    );
}
