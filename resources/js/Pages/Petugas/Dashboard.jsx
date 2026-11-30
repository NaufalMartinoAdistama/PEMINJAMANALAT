import { Head, Link, router } from '@inertiajs/react';
import { AlertTriangle, Check, Clock, ClipboardCheck, PackageCheck, Plus, X } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import StatCard from '../../Components/StatCard';
import StatusBadge from '../../Components/StatusBadge';

export default function Dashboard({ stats, grafikHarian, antreanMenunggu, jatuhTempo, stokMenipis }) {
    const formatRupiah = (val) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

    const handleQuickApprove = (item) => {
        if (confirm(`Setujui pengajuan ${item.alat?.nama_alat} untuk ${item.user?.nama_lengkap}?`)) {
            router.post(`/petugas/validasi/${item.id_peminjaman}/setujui`);
        }
    };

    return (
        <AuthenticatedLayout title="Dashboard Petugas">
            <Head title="Dashboard Petugas" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                    <h2 className="text-2xl font-bold text-[#111814] tracking-tight">Dashboard Layanan</h2>
                    <p className="text-xs text-[#7D8781] mt-0.5">
                        Statistik harian sirkulasi, antrean validasi, dan peminjaman jatuh tempo.
                    </p>
                </div>
                <div className="flex items-center gap-2.5">
                    <Link
                        href="/petugas/peminjaman-baru"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#176B45] hover:bg-[#135336] text-white text-xs font-semibold shadow-2xs"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Peminjaman Manual</span>
                    </Link>
                    <Link
                        href="/petugas/pengembalian"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#D4DBD6] hover:bg-[#F2F4F2] text-[#111814] text-xs font-semibold"
                    >
                        <span>Proses Kembali</span>
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
                <StatCard
                    featured={true}
                    title="Antrean Menunggu"
                    value={stats.jumlah_antrean}
                    subtitle="Perlu validasi petugas"
                    icon={ClipboardCheck}
                />
                <StatCard
                    title="Dipinjam Aktif"
                    value={stats.jumlah_dipinjam_aktif}
                    subtitle="Sedang digunakan"
                    icon={PackageCheck}
                />
                <StatCard
                    title="Melewati Jatuh Tempo"
                    value={stats.jumlah_terlambat}
                    subtitle="Overdue / terlambat"
                    icon={Clock}
                />
                <StatCard
                    title="Stok Menipis (<= 2)"
                    value={stats.jumlah_stok_menipis}
                    subtitle="Perlu perhatian stok"
                    icon={AlertTriangle}
                />
            </div>

            {/* Daily Chart (Last 7 Days) */}
            <div className="bg-white rounded-2xl border border-[#E6EAE7] p-5 shadow-2xs mb-5">
                <h3 className="text-sm font-bold text-[#111814] mb-1">Grafik Sirkulasi Harian (7 Hari Terakhir)</h3>
                <p className="text-xs text-[#7D8781] mb-4">Perbandingan jumlah peminjaman dan pengembalian harian</p>
                <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={grafikHarian} margin={{ top: 5, right: 15, left: -15, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E6EAE7" />
                            <XAxis dataKey="tanggal" tick={{ fontSize: 11, fill: '#6B7670' }} />
                            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7670' }} />
                            <Tooltip />
                            <Legend wrapperStyle={{ fontSize: 12 }} />
                            <Bar dataKey="peminjaman" name="Peminjaman" fill="#176B45" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="pengembalian" name="Pengembalian" fill="#3A9D6E" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
                <div className="bg-white rounded-2xl border border-[#E6EAE7] shadow-2xs overflow-hidden">
                    <div className="px-5 py-4 border-b border-[#E6EAE7] flex items-center justify-between">
                        <h2 className="text-sm font-bold text-[#111814]">Antrean Prioritas (Menunggu)</h2>
                        <Link href="/petugas/validasi" className="text-xs font-semibold text-[#176B45] hover:underline">
                            Lihat Semua
                        </Link>
                    </div>
                    <div className="p-4 space-y-2.5">
                        {antreanMenunggu.length === 0 ? (
                            <p className="p-4 text-sm text-center text-[#7D8781]">Tidak ada antrean pengajuan.</p>
                        ) : (
                            antreanMenunggu.map((item) => (
                                <div
                                    key={item.id_peminjaman}
                                    className="px-4 py-3 rounded-xl bg-[#F7F8F7] border border-[#E6EAE7] flex items-center justify-between gap-3"
                                >
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-[#111814] truncate">{item.alat?.nama_alat}</p>
                                        <p className="text-xs text-[#7D8781] truncate">
                                            {item.user?.nama_lengkap} • {item.jumlah} unit • Kembali {item.tgl_kembali_rencana}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => handleQuickApprove(item)}
                                            title="Setujui Cepat"
                                            className="p-1.5 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white"
                                        >
                                            <Check className="w-3.5 h-3.5" />
                                        </button>
                                        <Link
                                            href="/petugas/validasi"
                                            title="Tolak / Detail"
                                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </Link>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="bg-white rounded-2xl border border-[#E6EAE7] shadow-2xs overflow-hidden">
                    <div className="px-5 py-4 border-b border-[#E6EAE7] flex items-center justify-between">
                        <h2 className="text-sm font-bold text-[#111814]">Peminjaman Terlambat (Jatuh Tempo)</h2>
                        <Link href="/petugas/pengembalian" className="text-xs font-semibold text-[#176B45] hover:underline">
                            Proses Kembali
                        </Link>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-[#F2F5F3] text-[#176B45] uppercase">
                                <tr>
                                    <th className="px-4 py-2.5">Peminjam</th>
                                    <th className="px-4 py-2.5">Alat</th>
                                    <th className="px-4 py-2.5">Telat</th>
                                    <th className="px-4 py-2.5">Est. Denda</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EF]">
                                {jatuhTempo.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="px-4 py-6 text-center text-[#7D8781]">
                                            Tidak ada peminjaman terlambat.
                                        </td>
                                    </tr>
                                ) : (
                                    jatuhTempo.map((item) => (
                                        <tr key={item.id_peminjaman} className="hover:bg-[#F7F8F7]">
                                            <td className="px-4 py-2.5 font-semibold text-[#111814]">{item.user?.nama_lengkap}</td>
                                            <td className="px-4 py-2.5 text-[#4E5A53]">{item.alat?.nama_alat}</td>
                                            <td className="px-4 py-2.5 font-semibold text-rose-600">{item.hari_terlambat} hr</td>
                                            <td className="px-4 py-2.5 font-semibold text-amber-700">{formatRupiah(item.estimasi_denda)}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
