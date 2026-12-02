import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { CheckCircle2, CreditCard, ExternalLink, Printer, RefreshCw } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import DuitkuPayModal from '../../Components/DuitkuPayModal';
import Pagination from '../../Components/Pagination';
import StatusBadge from '../../Components/StatusBadge';

export default function Riwayat({ riwayat, kuotaAktif, maksKuota }) {
    const [duitkuTarget, setDuitkuTarget] = useState(null);
    const riwayatRows = riwayat?.data || riwayat || [];

    const formatRupiah = (val) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

    const handleCekStatus = (idPengembalian) => {
        router.post(`/peminjam/denda/${idPengembalian}/cek-status`);
    };

    return (
        <AuthenticatedLayout title="Riwayat Peminjaman Saya">
            <Head title="Riwayat Peminjaman" />

            <div className="mb-5 p-4 rounded-2xl bg-white border border-[#E6EAE7] flex items-center justify-between">
                <div>
                    <p className="text-sm font-bold text-[#111814]">Ringkasan Riwayat Anda</p>
                    <p className="text-xs text-[#7D8781]">
                        Total transaksi: {riwayat?.total ?? riwayatRows.length} • Pinjaman aktif saat ini: {kuotaAktif} / {maksKuota}
                    </p>
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E6EAE7] shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-[#E8F3EC] text-[#135336] text-xs uppercase">
                            <tr>
                                <th className="px-4 py-3">ID</th>
                                <th className="px-4 py-3">Alat</th>
                                <th className="px-4 py-3 text-center">Jml</th>
                                <th className="px-4 py-3">Tgl Pinjam / Kembali</th>
                                <th className="px-4 py-3">Rincian Denda & Pembayaran</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Bukti & Bayar</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {riwayatRows.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="px-5 py-10 text-center text-slate-500">
                                        Anda belum memiliki riwayat peminjaman alat.
                                    </td>
                                </tr>
                            ) : (
                                riwayatRows.map((item) => {
                                    const peng = item.pengembalian;
                                    const adaDenda = peng && Number(peng.denda) > 0;
                                    const statusBayar = peng?.status_pembayaran;

                                    return (
                                        <tr key={item.id_peminjaman} className="hover:bg-slate-50/70">
                                            <td className="px-4 py-3 font-mono text-xs text-slate-500">
                                                #PMJ-{String(item.id_peminjaman).padStart(4, '0')}
                                            </td>
                                            <td className="px-4 py-3">
                                                <p className="font-medium text-slate-900">{item.alat?.nama_alat}</p>
                                                <p className="text-xs text-slate-500">
                                                    {item.alat?.kategori?.nama_kategori} • {item.alat?.kode_alat}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3 text-center font-semibold">{item.jumlah}</td>
                                            <td className="px-4 py-3 text-xs text-slate-600">
                                                <p>Pinjam: {item.tgl_pinjam}</p>
                                                <p>Rencana: {item.tgl_kembali_rencana}</p>
                                                {peng && <p className="font-semibold text-slate-800">Kembali: {peng.tgl_kembali}</p>}
                                            </td>
                                            <td className="px-4 py-3 text-xs">
                                                {peng ? (
                                                    adaDenda ? (
                                                        <div className="space-y-1">
                                                            <p className="font-bold text-rose-600 text-sm">
                                                                {formatRupiah(peng.denda)}
                                                            </p>
                                                            <p className="text-[11px] text-slate-500">
                                                                Telat ({peng.hari_terlambat} hr): {formatRupiah(peng.denda_keterlambat)} • Rusak: {formatRupiah(peng.denda_kerusakan)}
                                                            </p>
                                                            {statusBayar === 'lunas' ? (
                                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[10px]">
                                                                    <CheckCircle2 className="w-3 h-3" />
                                                                    LUNAS ({peng.metode_pembayaran || 'OK'})
                                                                </span>
                                                            ) : statusBayar === 'menunggu_pembayaran' ? (
                                                                <span className="inline-flex px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold text-[10px]">
                                                                    MENUNGGU PEMBAYARAN
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[10px]">
                                                                    BELUM LUNAS
                                                                </span>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-emerald-600 font-medium">Tepat waktu (Rp0)</span>
                                                    )
                                                ) : (
                                                    <span className="text-slate-400">-</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <StatusBadge value={item.status} />
                                                {item.status === 'ditolak' && item.catatan && (
                                                    <p className="text-xs text-rose-600 mt-1">
                                                        Alasan: {item.catatan}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <div className="inline-flex flex-wrap justify-end items-center gap-1.5">
                                                    {adaDenda && statusBayar === 'belum_bayar' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setDuitkuTarget(peng)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                                                        >
                                                            <CreditCard className="w-3.5 h-3.5" />
                                                            <span>Bayar Duitku</span>
                                                        </button>
                                                    )}

                                                    {adaDenda && statusBayar === 'menunggu_pembayaran' && (
                                                        <>
                                                            {peng.pembayaran_terakhir?.payment_url && (
                                                                <a
                                                                    href={peng.pembayaran_terakhir.payment_url}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                                                                >
                                                                    <ExternalLink className="w-3.5 h-3.5" />
                                                                    <span>Lanjut Bayar</span>
                                                                </a>
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={() => handleCekStatus(peng.id_pengembalian)}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold"
                                                            >
                                                                <RefreshCw className="w-3.5 h-3.5" />
                                                                <span>Cek Status</span>
                                                            </button>
                                                        </>
                                                    )}

                                                    {['disetujui', 'dikembalikan'].includes(item.status) && (
                                                        <Link
                                                            href={`/peminjam/cetak-bukti/${item.id_peminjaman}`}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
                                                        >
                                                            <Printer className="w-3.5 h-3.5" />
                                                            <span>Bukti Pinjam</span>
                                                        </Link>
                                                    )}
                                                    {item.status === 'dikembalikan' && peng && (
                                                        <Link
                                                            href={`/peminjam/cetak-pengembalian/${item.id_peminjaman}`}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white text-xs font-medium"
                                                        >
                                                            <Printer className="w-3.5 h-3.5" />
                                                            <span>Bukti Kembali</span>
                                                        </Link>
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

            <DuitkuPayModal
                open={Boolean(duitkuTarget)}
                onClose={() => setDuitkuTarget(null)}
                target={duitkuTarget}
                endpointPrefix="/peminjam"
            />
        </AuthenticatedLayout>
    );
}
