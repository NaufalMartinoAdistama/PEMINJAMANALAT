import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Printer, RotateCcw, Search } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import BuktiPeminjamanPrint from '../../Components/BuktiPeminjamanPrint';
import BuktiPengembalianPrint from '../../Components/BuktiPengembalianPrint';
import Modal from '../../Components/Modal';
import Pagination from '../../Components/Pagination';
import StatusBadge from '../../Components/StatusBadge';

export default function Riwayat({ riwayat, filters }) {
    const [search, setSearch] = useState(filters?.search || '');
    const [status, setStatus] = useState(filters?.status || '');
    const [pinjamTarget, setPinjamTarget] = useState(null);
    const [kembaliTarget, setKembaliTarget] = useState(null);

    const rows = riwayat?.data || [];

    const formatRupiah = (val) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

    const applyFilters = (e) => {
        e?.preventDefault();
        router.get('/petugas/riwayat', { search, status }, { preserveState: true, replace: true });
    };

    const resetFilters = () => {
        setSearch('');
        setStatus('');
        router.get('/petugas/riwayat', {}, { preserveState: true, replace: true });
    };

    return (
        <AuthenticatedLayout title="Riwayat & Bukti Transaksi">
            <Head title="Riwayat & Bukti Transaksi" />

            <div className="bg-white rounded-2xl border border-[#E6EAE7] p-4 mb-5">
                <form onSubmit={applyFilters} className="flex flex-wrap items-center gap-2.5">
                    <div className="relative flex-1 min-w-52">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama peminjam, NIS, kode alat, atau nama alat..."
                            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                    </div>
                    <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                        <option value="">Semua Status</option>
                        <option value="disetujui">Sedang Dipinjam (Disetujui)</option>
                        <option value="dikembalikan">Sudah Dikembalikan</option>
                        <option value="menunggu">Menunggu Validasi</option>
                        <option value="ditolak">Ditolak</option>
                    </select>
                    <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white text-sm font-medium"
                    >
                        Filter
                    </button>
                    {(search || status) && (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reset</span>
                        </button>
                    )}
                </form>
            </div>

            <div className="bg-white rounded-2xl border border-[#E6EAE7] shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                        <thead className="bg-[#E8F3EC] text-[#135336] uppercase">
                            <tr>
                                <th className="px-4 py-3">No. Transaksi</th>
                                <th className="px-4 py-3">Peminjam</th>
                                <th className="px-4 py-3">Alat & Jumlah</th>
                                <th className="px-4 py-3">Tanggal Pinjam & Kembali</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Denda</th>
                                <th className="px-4 py-3 text-right">Lihat / Cetak Bukti</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {rows.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="px-5 py-10 text-center text-slate-500">
                                        Belum ada data transaksi peminjaman.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((item) => {
                                    const peng = item.pengembalian;
                                    const adaDenda = peng && Number(peng.denda) > 0;
                                    const bolehCetakPinjam = ['disetujui', 'dikembalikan'].includes(item.status);
                                    const bolehCetakKembali = item.status === 'dikembalikan' && Boolean(peng);

                                    return (
                                        <tr key={item.id_peminjaman} className="hover:bg-slate-50/70">
                                            <td className="px-4 py-3 font-mono font-semibold text-[#176B45]">
                                                #PMJ-{String(item.id_peminjaman).padStart(4, '0')}
                                            </td>
                                            <td className="px-4 py-3">
                                                <p className="font-semibold text-slate-900">{item.user?.nama_lengkap}</p>
                                                <p className="text-[11px] text-slate-500">
                                                    {item.user?.nis_nip || '-'} • {item.user?.kelas || '-'}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <p className="font-semibold text-slate-800">{item.alat?.nama_alat}</p>
                                                <p className="text-[11px] text-slate-500">
                                                    {item.alat?.kode_alat} • {item.jumlah} unit
                                                </p>
                                            </td>
                                            <td className="px-4 py-3 text-slate-700">
                                                <p>Pinjam: {item.tgl_pinjam}</p>
                                                <p className="text-[11px] text-slate-500">
                                                    Rencana: {item.tgl_kembali_rencana}
                                                    {peng?.tgl_kembali ? ` • Kembali: ${peng.tgl_kembali}` : ''}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <StatusBadge value={item.status} />
                                            </td>
                                            <td className="px-4 py-3">
                                                {!peng ? (
                                                    <span className="text-slate-400">-</span>
                                                ) : !adaDenda ? (
                                                    <span className="text-emerald-700 font-medium">Tanpa Denda</span>
                                                ) : peng.status_pembayaran === 'lunas' ? (
                                                    <div>
                                                        <p className="font-bold text-emerald-700">{formatRupiah(peng.denda)}</p>
                                                        <p className="text-[10px] font-semibold text-emerald-700">
                                                            LUNAS ({peng.metode_pembayaran || 'OK'})
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <div>
                                                        <p className="font-bold text-rose-700">{formatRupiah(peng.denda)}</p>
                                                        <p className="text-[10px] font-semibold text-rose-600 uppercase">
                                                            {peng.status_pembayaran?.replace('_', ' ')}
                                                        </p>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <div className="inline-flex flex-wrap justify-end gap-1.5">
                                                    {bolehCetakPinjam && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setPinjamTarget(item)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold"
                                                        >
                                                            <Printer className="w-3.5 h-3.5" />
                                                            <span>Bukti Pinjam</span>
                                                        </button>
                                                    )}
                                                    {bolehCetakKembali && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setKembaliTarget(item)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white font-semibold"
                                                        >
                                                            <Printer className="w-3.5 h-3.5" />
                                                            <span>Bukti Kembali</span>
                                                        </button>
                                                    )}
                                                    {!bolehCetakPinjam && !bolehCetakKembali && (
                                                        <span className="text-slate-400 text-[11px]">Belum tersedia</span>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <Pagination links={riwayat?.links} />

            {/* Modal Bukti Peminjaman */}
            <Modal
                open={Boolean(pinjamTarget)}
                onClose={() => setPinjamTarget(null)}
                title="Bukti Peminjaman Alat"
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
                    <BuktiPeminjamanPrint peminjaman={pinjamTarget} />
                </div>
            </Modal>

            {/* Modal Bukti Pengembalian */}
            <Modal
                open={Boolean(kembaliTarget)}
                onClose={() => setKembaliTarget(null)}
                title="Bukti Pengembalian Alat & Kwitansi Denda"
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
                            <span>Cetak Bukti Pengembalian</span>
                        </button>
                    </div>
                    <BuktiPengembalianPrint peminjaman={kembaliTarget} />
                </div>
            </Modal>
        </AuthenticatedLayout>
    );
}
