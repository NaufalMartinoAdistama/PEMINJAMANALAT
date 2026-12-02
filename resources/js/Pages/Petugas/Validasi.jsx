import { useEffect, useMemo, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Check, Printer, X } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import BuktiPeminjamanPrint from '../../Components/BuktiPeminjamanPrint';
import Modal from '../../Components/Modal';
import Pagination from '../../Components/Pagination';
import PetugasRfidPanel from '../../Components/PetugasRfidPanel';
import StatusBadge from '../../Components/StatusBadge';

export default function Validasi({ pengajuan, peminjamList, lastPeminjaman }) {
    const [tolakTarget, setTolakTarget] = useState(null);
    const [filterUserId, setFilterUserId] = useState(null);
    const [receiptModalOpen, setReceiptModalOpen] = useState(Boolean(lastPeminjaman));
    const { data, setData, post, processing, errors, reset } = useForm({ catatan: '' });

    useEffect(() => {
        if (lastPeminjaman) {
            setReceiptModalOpen(true);
        }
    }, [lastPeminjaman]);

    const pengajuanRows = pengajuan?.data || pengajuan || [];
    const filteredPengajuan = useMemo(() => {
        if (!filterUserId) return pengajuanRows;
        return pengajuanRows.filter((p) => Number(p.id_user) === Number(filterUserId));
    }, [pengajuanRows, filterUserId]);

    const handleSetujui = (item) => {
        if (confirm(`Setujui pengajuan ${item.alat?.nama_alat} (${item.jumlah} unit) untuk ${item.user?.nama_lengkap}?`)) {
            router.post(`/petugas/validasi/${item.id_peminjaman}/setujui`);
        }
    };

    const openTolak = (item) => {
        reset();
        setTolakTarget(item);
    };

    const submitTolak = (e) => {
        e.preventDefault();
        post(`/petugas/validasi/${tolakTarget.id_peminjaman}/tolak`, {
            onSuccess: () => setTolakTarget(null),
        });
    };

    return (
        <AuthenticatedLayout title="Validasi Pengajuan Peminjaman">
            <Head title="Validasi Peminjaman" />

            <PetugasRfidPanel
                peminjamList={peminjamList}
                onSiswaFound={(siswa) => setFilterUserId(siswa.id_user)}
                onResetFilter={() => setFilterUserId(null)}
            />

            <div className="bg-white rounded-2xl border border-[#E6EAE7] shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-[#E8F3EC] text-[#135336] text-xs uppercase">
                            <tr>
                                <th className="px-5 py-3">ID</th>
                                <th className="px-5 py-3">Peminjam</th>
                                <th className="px-5 py-3">Alat</th>
                                <th className="px-5 py-3 text-center">Jml / Stok</th>
                                <th className="px-5 py-3">Periode Pinjam</th>
                                <th className="px-5 py-3">Status</th>
                                <th className="px-5 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredPengajuan.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="px-5 py-10 text-center text-slate-500">
                                        Tidak ada pengajuan peminjaman yang menunggu validasi.
                                    </td>
                                </tr>
                            ) : (
                                filteredPengajuan.map((item) => (
                                    <tr key={item.id_peminjaman} className="hover:bg-slate-50/70">
                                        <td className="px-5 py-3 font-mono text-xs text-slate-500">#{item.id_peminjaman}</td>
                                        <td className="px-5 py-3">
                                            <p className="font-medium text-slate-900">{item.user?.nama_lengkap}</p>
                                            <p className="text-xs text-slate-500">@{item.user?.username}</p>
                                        </td>
                                        <td className="px-5 py-3">
                                            <p className="font-medium text-slate-800">{item.alat?.nama_alat}</p>
                                            <p className="text-xs text-slate-500">
                                                {item.alat?.kategori?.nama_kategori} • {item.alat?.kode_alat}
                                            </p>
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                            <span className="font-semibold text-slate-900">{item.jumlah}</span>
                                            <span className="text-xs text-slate-500"> / {item.alat?.stok}</span>
                                        </td>
                                        <td className="px-5 py-3 text-xs text-slate-700">
                                            {item.tgl_pinjam} s/d {item.tgl_kembali_rencana}
                                        </td>
                                        <td className="px-5 py-3"><StatusBadge value={item.status} /></td>
                                        <td className="px-5 py-3 text-right">
                                            <div className="inline-flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleSetujui(item)}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                                                >
                                                    <Check className="w-3.5 h-3.5" />
                                                    <span>Setujui</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openTolak(item)}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                    <span>Tolak</span>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <Pagination links={pengajuan?.links} />

            {/* Modal Bukti Peminjaman setelah disetujui */}
            <Modal
                open={receiptModalOpen && Boolean(lastPeminjaman)}
                onClose={() => setReceiptModalOpen(false)}
                title="Bukti Peminjaman Alat (Disetujui)"
                maxWidth="max-w-3xl"
            >
                <div className="space-y-4">
                    <div className="flex justify-end gap-2 print:hidden">
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#176B45] hover:bg-[#135336] text-white text-xs font-semibold"
                        >
                            <Printer className="w-4 h-4" />
                            <span>Cetak Bukti Peminjaman</span>
                        </button>
                    </div>
                    <BuktiPeminjamanPrint peminjaman={lastPeminjaman} />
                </div>
            </Modal>

            <Modal
                open={Boolean(tolakTarget)}
                onClose={() => setTolakTarget(null)}
                title={`Tolak Pengajuan #${tolakTarget?.id_peminjaman || ''}`}
                maxWidth="max-w-md"
            >
                <form onSubmit={submitTolak} className="space-y-4">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                        <p>Peminjam: <strong>{tolakTarget?.user?.nama_lengkap}</strong></p>
                        <p>Alat: <strong>{tolakTarget?.alat?.nama_alat}</strong> ({tolakTarget?.jumlah} unit)</p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Alasan Penolakan</label>
                        <textarea
                            rows="3"
                            value={data.catatan}
                            onChange={(e) => setData('catatan', e.target.value)}
                            placeholder="Contoh: Alat sedang dalam perbaikan atau digunakan kelas lain."
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                        {errors.catatan && <p className="text-xs text-rose-600 mt-1">{errors.catatan}</p>}
                    </div>
                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setTolakTarget(null)}
                            className="px-4 py-2 rounded-lg border border-slate-300 text-sm"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium"
                        >
                            {processing ? 'Memproses...' : 'Tolak Pengajuan'}
                        </button>
                    </div>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
