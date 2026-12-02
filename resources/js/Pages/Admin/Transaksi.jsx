import { useMemo, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Check, Printer, RotateCcw, Search, X } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import BuktiPeminjamanPrint from '../../Components/BuktiPeminjamanPrint';
import BuktiPengembalianPrint from '../../Components/BuktiPengembalianPrint';
import Modal from '../../Components/Modal';
import Pagination from '../../Components/Pagination';
import StatusBadge from '../../Components/StatusBadge';

export default function Transaksi({ transaksi, receiptMap = {}, filters }) {
    const [search, setSearch] = useState(filters?.search || '');
    const [status, setStatus] = useState(filters?.status || '');

    const [tolakTarget, setTolakTarget] = useState(null);
    const [kembaliTarget, setKembaliTarget] = useState(null);
    const [pinjamReceiptTarget, setPinjamReceiptTarget] = useState(null);
    const [kembaliReceiptTarget, setKembaliReceiptTarget] = useState(null);

    const tolakForm = useForm({ catatan: '' });
    const kembaliForm = useForm({
        tgl_kembali: new Date().toISOString().slice(0, 10),
        kondisi_kembali: 'baik',
    });

    const formatRupiah = (val) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

    const applyFilters = (e) => {
        e.preventDefault();
        router.get('/admin/transaksi', { search, status }, { preserveState: true, replace: true });
    };

    const handleSetujui = (item) => {
        if (confirm(`Setujui peminjaman ${item.nama_alat} oleh ${item.peminjam}?`)) {
            router.post(`/admin/transaksi/${item.id_peminjaman}/setujui`);
        }
    };

    const submitTolak = (e) => {
        e.preventDefault();
        tolakForm.post(`/admin/transaksi/${tolakTarget.id_peminjaman}/tolak`, {
            onSuccess: () => setTolakTarget(null),
        });
    };

    const submitKembali = (e) => {
        e.preventDefault();
        kembaliForm.post(`/admin/transaksi/${kembaliTarget.id_peminjaman}/kembalikan`, {
            onSuccess: () => setKembaliTarget(null),
        });
    };

    const previewDenda = useMemo(() => {
        if (!kembaliTarget || !kembaliForm.data.tgl_kembali) return { hari: 0, denda: 0 };
        const rencana = new Date(`${kembaliTarget.tgl_kembali_rencana}T00:00:00`);
        const kembali = new Date(`${kembaliForm.data.tgl_kembali}T00:00:00`);
        const diff = Math.floor((kembali - rencana) / (1000 * 60 * 60 * 24));
        const hari = Math.max(0, diff);
        return { hari, denda: hari * 2000 * Number(kembaliTarget.jumlah || 1) };
    }, [kembaliTarget, kembaliForm.data.tgl_kembali]);

    return (
        <AuthenticatedLayout title="Semua Peminjaman & Laporan">
            <Head title="Transaksi & Laporan" />

            <div className="bg-white rounded-xl border border-slate-200 p-4 mb-5 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between print:hidden">
                <form onSubmit={applyFilters} className="flex flex-wrap items-center gap-2.5 flex-1">
                    <div className="relative flex-1 min-w-52">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari peminjam, alat, atau kode..."
                            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                    </div>
                    <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                        <option value="">Semua Status</option>
                        <option value="menunggu">Menunggu</option>
                        <option value="disetujui">Disetujui</option>
                        <option value="ditolak">Ditolak</option>
                        <option value="dikembalikan">Dikembalikan</option>
                    </select>
                    <button type="submit" className="px-4 py-2 rounded-lg bg-[#238A5B] hover:bg-[#176B45] text-white text-sm font-medium">
                        Filter
                    </button>
                </form>
            </div>

            <div className="bg-white rounded-2xl border border-[#E6EAE7] shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-[#E8F3EC] text-[#135336] text-xs uppercase">
                            <tr>
                                <th className="px-4 py-3">ID</th>
                                <th className="px-4 py-3">Peminjam</th>
                                <th className="px-4 py-3">Alat</th>
                                <th className="px-4 py-3 text-center">Jml</th>
                                <th className="px-4 py-3">Tgl Pinjam</th>
                                <th className="px-4 py-3">Rencana Kembali</th>
                                <th className="px-4 py-3">Tgl Kembali</th>
                                <th className="px-4 py-3">Denda</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right print:hidden">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {transaksi.data.length === 0 ? (
                                <tr>
                                    <td colSpan="10" className="px-5 py-8 text-center text-slate-500">
                                        Tidak ada data transaksi.
                                    </td>
                                </tr>
                            ) : (
                                transaksi.data.map((row) => (
                                    <tr key={row.id_peminjaman} className="hover:bg-slate-50/70">
                                        <td className="px-4 py-3 font-mono text-xs text-slate-500">#{row.id_peminjaman}</td>
                                        <td className="px-4 py-3 font-medium text-slate-900">{row.peminjam}</td>
                                        <td className="px-4 py-3">
                                            <p className="font-medium text-slate-800">{row.nama_alat}</p>
                                            <p className="text-xs text-slate-500">{row.nama_kategori} • {row.kode_alat}</p>
                                        </td>
                                        <td className="px-4 py-3 text-center font-semibold">{row.jumlah}</td>
                                        <td className="px-4 py-3 text-xs text-slate-600">{row.tgl_pinjam}</td>
                                        <td className="px-4 py-3 text-xs text-slate-600">{row.tgl_kembali_rencana}</td>
                                        <td className="px-4 py-3 text-xs text-slate-600">{row.tgl_kembali || '-'}</td>
                                        <td className="px-4 py-3 text-xs font-medium text-slate-800">
                                            {row.denda > 0 ? formatRupiah(row.denda) : '-'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge value={row.status} />
                                            {row.catatan && row.status === 'ditolak' && (
                                                <p className="text-[11px] text-rose-600 mt-1">{row.catatan}</p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right print:hidden">
                                            <div className="inline-flex flex-wrap justify-end items-center gap-1.5">
                                                {row.status === 'menunggu' && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleSetujui(row)}
                                                            title="Setujui"
                                                            className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                                        >
                                                            <Check className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                tolakForm.reset();
                                                                setTolakTarget(row);
                                                            }}
                                                            title="Tolak"
                                                            className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                                                        >
                                                            <X className="w-4 h-4" />
                                                        </button>
                                                    </>
                                                )}
                                                {row.status === 'disetujui' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            kembaliForm.setData({
                                                                tgl_kembali: new Date().toISOString().slice(0, 10),
                                                                kondisi_kembali: 'baik',
                                                            });
                                                            setKembaliTarget(row);
                                                        }}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E8F3EC] text-blue-700 hover:bg-blue-100 text-xs font-medium"
                                                    >
                                                        <RotateCcw className="w-3.5 h-3.5" />
                                                        <span>Kembalikan</span>
                                                    </button>
                                                )}
                                                {['disetujui', 'dikembalikan'].includes(row.status) && receiptMap[row.id_peminjaman] && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setPinjamReceiptTarget(receiptMap[row.id_peminjaman])}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
                                                    >
                                                        <Printer className="w-3.5 h-3.5" />
                                                        <span>Bukti Pinjam</span>
                                                    </button>
                                                )}
                                                {row.status === 'dikembalikan' && receiptMap[row.id_peminjaman]?.pengembalian && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setKembaliReceiptTarget(receiptMap[row.id_peminjaman])}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white text-xs font-medium"
                                                    >
                                                        <Printer className="w-3.5 h-3.5" />
                                                        <span>Bukti Kembali</span>
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="print:hidden">
                <Pagination links={transaksi.links} />
            </div>

            <Modal
                open={Boolean(tolakTarget)}
                onClose={() => setTolakTarget(null)}
                title={`Tolak Peminjaman #${tolakTarget?.id_peminjaman || ''}`}
                maxWidth="max-w-md"
            >
                <form onSubmit={submitTolak} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Alasan Penolakan</label>
                        <textarea
                            rows="3"
                            value={tolakForm.data.catatan}
                            onChange={(e) => tolakForm.setData('catatan', e.target.value)}
                            placeholder="Tuliskan alasan penolakan..."
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                        {tolakForm.errors.catatan && (
                            <p className="text-xs text-rose-600 mt-1">{tolakForm.errors.catatan}</p>
                        )}
                    </div>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setTolakTarget(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">
                            Batal
                        </button>
                        <button type="submit" disabled={tolakForm.processing} className="px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-medium">
                            Tolak Pengajuan
                        </button>
                    </div>
                </form>
            </Modal>

            <Modal
                open={Boolean(kembaliTarget)}
                onClose={() => setKembaliTarget(null)}
                title={`Proses Pengembalian #${kembaliTarget?.id_peminjaman || ''}`}
                maxWidth="max-w-md"
            >
                <form onSubmit={submitKembali} className="space-y-4">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                        <p><span className="text-slate-500">Peminjam:</span> <strong>{kembaliTarget?.peminjam}</strong></p>
                        <p><span className="text-slate-500">Alat:</span> <strong>{kembaliTarget?.nama_alat}</strong> ({kembaliTarget?.jumlah} unit)</p>
                        <p><span className="text-slate-500">Jatuh Tempo:</span> <strong>{kembaliTarget?.tgl_kembali_rencana}</strong></p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Tanggal Dikembalikan</label>
                        <input
                            type="date"
                            value={kembaliForm.data.tgl_kembali}
                            onChange={(e) => kembaliForm.setData('tgl_kembali', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Kondisi Saat Kembali</label>
                        <select
                            value={kembaliForm.data.kondisi_kembali}
                            onChange={(e) => kembaliForm.setData('kondisi_kembali', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        >
                            <option value="baik">Baik</option>
                            <option value="rusak ringan">Rusak Ringan</option>
                            <option value="rusak berat">Rusak Berat</option>
                        </select>
                    </div>

                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex justify-between">
                        <span>Keterlambatan: <strong>{previewDenda.hari} hari</strong></span>
                        <span>Estimasi Denda: <strong>{formatRupiah(previewDenda.denda)}</strong></span>
                    </div>

                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setKembaliTarget(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">
                            Batal
                        </button>
                        <button type="submit" disabled={kembaliForm.processing} className="px-4 py-2 rounded-lg bg-[#176B45] text-white text-sm font-medium">
                            Simpan Pengembalian
                        </button>
                    </div>
                </form>
            </Modal>

            <Modal
                open={Boolean(pinjamReceiptTarget)}
                onClose={() => setPinjamReceiptTarget(null)}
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
                    <BuktiPeminjamanPrint peminjaman={pinjamReceiptTarget} />
                </div>
            </Modal>

            <Modal
                open={Boolean(kembaliReceiptTarget)}
                onClose={() => setKembaliReceiptTarget(null)}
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
                    <BuktiPengembalianPrint peminjaman={kembaliReceiptTarget} />
                </div>
            </Modal>
        </AuthenticatedLayout>
    );
}
