import { useEffect, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { AlertCircle, Handshake, Image as ImageIcon, Info, Printer, Search } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import BarcodeBadge from '../../Components/BarcodeBadge';
import BuktiPeminjamanPrint from '../../Components/BuktiPeminjamanPrint';
import Modal from '../../Components/Modal';
import Pagination from '../../Components/Pagination';
import StatusBadge from '../../Components/StatusBadge';

export default function Alat({ alat, kategoriList, kuotaAktif, maksKuota, defaultDurasi = 3, statsPribadi, lastPeminjaman, filters }) {
    const [search, setSearch] = useState(filters?.search || '');
    const [kategori, setKategori] = useState(filters?.kategori || '');
    const [selectedAlat, setSelectedAlat] = useState(null);
    const [receiptModalOpen, setReceiptModalOpen] = useState(Boolean(lastPeminjaman));

    useEffect(() => {
        if (lastPeminjaman) {
            setReceiptModalOpen(true);
        }
    }, [lastPeminjaman]);

    const today = new Date().toISOString().slice(0, 10);
    const defaultReturn = new Date(Date.now() + Number(defaultDurasi || 3) * 86400000).toISOString().slice(0, 10);
    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        id_alat: '',
        jumlah: 1,
        tgl_pinjam: today,
        tgl_kembali_rencana: defaultReturn,
    });

    const formatRupiah = (val) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

    const kuotaPenuh = kuotaAktif >= maksKuota;

    const applyFilters = (e) => {
        e.preventDefault();
        router.get('/peminjam/alat', { search, kategori }, { preserveState: true, replace: true });
    };

    const openAjukan = (item) => {
        clearErrors();
        reset();
        setData({
            id_alat: item.id_alat,
            jumlah: 1,
            tgl_pinjam: today,
            tgl_kembali_rencana: defaultReturn,
        });
        setSelectedAlat(item);
    };

    const submitAjukan = (e) => {
        e.preventDefault();
        post('/peminjam/ajukan', {
            onSuccess: () => setSelectedAlat(null),
        });
    };

    return (
        <AuthenticatedLayout title="Katalog Alat Laboratorium RPL">
            <Head title="Katalog Alat" />

            {/* Widget Statistik Pribadi Siswa */}
            {statsPribadi && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5 print:hidden">
                    <div className="bg-white rounded-2xl border border-[#E6EAE7] p-4 shadow-2xs">
                        <p className="text-xs text-[#7D8781]">Sisa Kuota Pinjaman</p>
                        <p className="text-2xl font-bold text-[#176B45] mt-1">
                            {Math.max(0, maksKuota - kuotaAktif)} / {maksKuota}
                        </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-[#E6EAE7] p-4 shadow-2xs">
                        <p className="text-xs text-[#7D8781]">Total Riwayat Peminjaman</p>
                        <p className="text-2xl font-bold text-[#111814] mt-1">{statsPribadi.total_riwayat}</p>
                    </div>
                    <div className="bg-white rounded-2xl border border-[#E6EAE7] p-4 shadow-2xs">
                        <p className="text-xs text-[#7D8781]">Peminjaman Sedang Berjalan</p>
                        <p className="text-2xl font-bold text-[#111814] mt-1">
                            {statsPribadi.sedang_berjalan?.length || 0}
                        </p>
                        {statsPribadi.sedang_berjalan?.[0] && (
                            <p className="text-[11px] text-[#176B45] mt-0.5 truncate">
                                {statsPribadi.sedang_berjalan[0].alat?.nama_alat} (
                                {statsPribadi.sedang_berjalan[0].sisa_hari >= 0
                                    ? `sisa ${statsPribadi.sedang_berjalan[0].sisa_hari} hari`
                                    : `terlambat ${Math.abs(statsPribadi.sedang_berjalan[0].sisa_hari)} hari`}
                                )
                            </p>
                        )}
                    </div>
                    <div className="bg-white rounded-2xl border border-[#E6EAE7] p-4 shadow-2xs">
                        <p className="text-xs text-[#7D8781]">Total Riwayat Denda</p>
                        <p className="text-2xl font-bold text-[#111814] mt-1">
                            {formatRupiah(statsPribadi.total_denda)}
                        </p>
                    </div>
                </div>
            )}

            {/* Banner Kuota Pinjaman Aktif */}
            <div
                className={`mb-5 p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                    kuotaPenuh
                        ? 'bg-[#FDECEB] border-[#F5CBC7] text-[#962D22]'
                        : 'bg-[#E8F3EC] border-[#D5DDF5] text-[#111814]'
                }`}
            >
                <div className="flex items-start gap-3">
                    {kuotaPenuh ? (
                        <AlertCircle className="w-5 h-5 text-[#D14334] shrink-0 mt-0.5" />
                    ) : (
                        <Info className="w-5 h-5 text-[#176B45] shrink-0 mt-0.5" />
                    )}
                    <div>
                        <p className="text-sm font-semibold">
                            Kuota Peminjaman Aktif: {kuotaAktif} / {maksKuota}
                        </p>
                        <p className="text-xs opacity-85">
                            {kuotaPenuh
                                ? 'Anda telah mencapai batas maksimal 3 peminjaman aktif (menunggu/disetujui). Kembalikan alat terlebih dahulu untuk meminjam lagi.'
                                : 'Anda dapat mengajukan peminjaman alat laboratorium maksimal 3 transaksi aktif secara bersamaan.'}
                        </p>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E6EAE7] p-4 mb-5 print:hidden">
                <form onSubmit={applyFilters} className="flex flex-wrap items-center gap-2.5">
                    <div className="relative flex-1 min-w-52">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama alat, kode, atau barcode..."
                            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                    </div>
                    <select
                        value={kategori}
                        onChange={(e) => setKategori(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                        <option value="">Semua Kategori</option>
                        {kategoriList.map((k) => (
                            <option key={k.id_kategori} value={k.id_kategori}>
                                {k.nama_kategori}
                            </option>
                        ))}
                    </select>
                    <button type="submit" className="px-4 py-2 rounded-lg bg-[#238A5B] hover:bg-[#176B45] text-white text-sm font-medium">
                        Cari
                    </button>
                </form>
            </div>

            {alat.data.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E6EAE7] p-10 text-center text-[#7D8781] text-sm">
                    Tidak ada alat yang sesuai dengan pencarian Anda.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 print:hidden">
                    {alat.data.map((item) => {
                        const habis = Number(item.stok_tersedia) <= 0;
                        const disabled = habis || kuotaPenuh;

                        return (
                            <div
                                key={item.id_alat}
                                className="bg-white rounded-2xl border border-[#E6EAE7] overflow-hidden shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow"
                            >
                                {/* Gambar Produk Besar */}
                                <div className="h-44 bg-[#F7F8F7] border-b border-[#E6EAE7] relative overflow-hidden flex items-center justify-center">
                                    {item.gambar_url ? (
                                        <img
                                            src={item.gambar_url}
                                            alt={item.nama_alat}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex flex-col items-center text-[#8B958F]">
                                            <ImageIcon className="w-10 h-10 mb-1" />
                                            <span className="text-[11px]">Belum ada foto alat</span>
                                        </div>
                                    )}
                                    <div className="absolute top-3 right-3">
                                        <StatusBadge value={item.kondisi} />
                                    </div>
                                </div>

                                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                                    <div>
                                        <div className="mb-2.5">
                                            <BarcodeBadge code={item.barcode || item.kode_alat} height={22} width={1} />
                                        </div>

                                        <h3 className="font-bold text-[#111814] text-base">{item.nama_alat}</h3>
                                        <p className="text-xs text-[#7D8781] mt-0.5">
                                            {item.nama_kategori} • <span className="font-mono">{item.kode_alat}</span>
                                        </p>

                                        {item.keterangan && (
                                            <p className="text-xs text-[#6B7670] mt-2 line-clamp-2">{item.keterangan}</p>
                                        )}
                                    </div>

                                    <div className="pt-3 border-t border-[#EEF1FA] flex items-center justify-between gap-3">
                                        <div>
                                            <p className="text-[11px] uppercase tracking-wider text-[#8B958F]">Stok Tersedia</p>
                                            <p
                                                className={`text-lg font-bold ${
                                                    habis ? 'text-rose-600' : 'text-emerald-600'
                                                }`}
                                            >
                                                {item.stok_tersedia} unit
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={disabled}
                                            onClick={() => openAjukan(item)}
                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#176B45] hover:bg-[#135336] disabled:bg-[#E8F3EC] disabled:text-[#8B958F] disabled:cursor-not-allowed text-white text-xs font-medium transition-colors"
                                        >
                                            <Handshake className="w-4 h-4" />
                                            <span>{habis ? 'Stok Habis' : kuotaPenuh ? 'Kuota Penuh' : 'Ajukan Pinjam'}</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <div className="print:hidden">
                <Pagination links={alat.links} />
            </div>

            {/* Modal Ajukan Pinjam */}
            <Modal
                open={Boolean(selectedAlat)}
                onClose={() => setSelectedAlat(null)}
                title="Ajukan Peminjaman Alat"
                maxWidth="max-w-md"
            >
                <form onSubmit={submitAjukan} className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-[#F7F8F7] border border-[#E6EAE7] text-xs space-y-1">
                        <p className="text-sm font-semibold text-[#111814]">{selectedAlat?.nama_alat}</p>
                        <p className="text-[#6B7670]">
                            Kode: <span className="font-mono">{selectedAlat?.kode_alat}</span> • Stok tersedia:{' '}
                            <strong>{selectedAlat?.stok_tersedia} unit</strong>
                        </p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-[#111814] mb-1">Jumlah Pinjam</label>
                        <input
                            type="number"
                            min="1"
                            max={selectedAlat?.stok_tersedia || 1}
                            value={data.jumlah}
                            onChange={(e) => setData('jumlah', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                        {errors.jumlah && <p className="text-xs text-rose-600 mt-1">{errors.jumlah}</p>}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-[#111814] mb-1">Tanggal Pinjam</label>
                            <input
                                type="date"
                                value={data.tgl_pinjam}
                                onChange={(e) => setData('tgl_pinjam', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                            />
                            {errors.tgl_pinjam && <p className="text-xs text-rose-600 mt-1">{errors.tgl_pinjam}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#111814] mb-1">Rencana Kembali</label>
                            <input
                                type="date"
                                min={data.tgl_pinjam}
                                value={data.tgl_kembali_rencana}
                                onChange={(e) => setData('tgl_kembali_rencana', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                            />
                            {errors.tgl_kembali_rencana && (
                                <p className="text-xs text-rose-600 mt-1">{errors.tgl_kembali_rencana}</p>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setSelectedAlat(null)}
                            className="px-4 py-2 rounded-lg border border-slate-300 text-sm"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="px-4 py-2 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white text-sm font-medium"
                        >
                            {processing ? 'Mengajukan...' : 'Kirim Pengajuan'}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Modal Cetak Bukti Peminjaman Otomatis */}
            <Modal
                open={receiptModalOpen && Boolean(lastPeminjaman)}
                onClose={() => setReceiptModalOpen(false)}
                title="Bukti Pengajuan Peminjaman"
                maxWidth="max-w-3xl"
            >
                <div className="space-y-4">
                    <div className="flex justify-end gap-2 print:hidden">
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#176B45] hover:bg-[#135336] text-white text-xs font-semibold"
                        >
                            <Printer className="w-4 h-4" />
                            <span>Cetak Bukti Peminjaman</span>
                        </button>
                    </div>
                    <BuktiPeminjamanPrint peminjaman={lastPeminjaman} />
                </div>
            </Modal>
        </AuthenticatedLayout>
    );
}
