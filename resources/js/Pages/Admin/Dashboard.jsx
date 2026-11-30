import { Head, Link } from '@inertiajs/react';
import { Activity, Banknote, ClipboardList, Package, PackageCheck, Plus, Users } from 'lucide-react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import StatCard from '../../Components/StatCard';
import StatusBadge from '../../Components/StatusBadge';

export default function Dashboard({ stats, trenBulanan, topAlat, perKelas, kondisiAlat, logTerbaru, jatuhTempo }) {
    const formatRupiah = (val) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

    const diffBulan = stats.transaksi_bulan_ini - stats.transaksi_bulan_lalu;
    const diffText =
        diffBulan >= 0
            ? `+${diffBulan} dibanding bulan lalu`
            : `${diffBulan} dibanding bulan lalu`;

    const PIE_COLORS = ['#176B45', '#D97706', '#DC2626'];

    return (
        <AuthenticatedLayout title="Dashboard Admin">
            <Head title="Dashboard Admin" />

            {/* Header Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                    <h2 className="text-2xl font-bold text-[#111814] tracking-tight">Dashboard Analitik</h2>
                    <p className="text-xs text-[#7D8781] mt-0.5">
                        Statistik real-time inventaris, tren peminjaman, dan kondisi aset Lab RPL.
                    </p>
                </div>
                <div className="flex items-center gap-2.5">
                    <Link
                        href="/admin/alat"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#176B45] hover:bg-[#135336] text-white text-xs font-semibold shadow-2xs"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Alat</span>
                    </Link>
                    <Link
                        href="/admin/laporan"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#D4DBD6] hover:bg-[#F2F4F2] text-[#111814] text-xs font-semibold"
                    >
                        <span>Export Laporan</span>
                    </Link>
                </div>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
                <StatCard
                    featured={true}
                    title="Total Aset & Unit Alat"
                    value={stats.total_aset}
                    subtitle={`${stats.total_jenis_alat} jenis • Tersedia: ${stats.stok_tersedia} • Dipinjam: ${stats.sedang_dipinjam}`}
                    icon={Package}
                />
                <StatCard
                    title="Transaksi Bulan Ini"
                    value={stats.transaksi_bulan_ini}
                    subtitle={diffText}
                    icon={Activity}
                />
                <StatCard
                    title="Peminjaman Aktif & Telat"
                    value={`${stats.peminjaman_aktif} Aktif`}
                    subtitle={
                        stats.terlambat_count > 0
                            ? `${stats.terlambat_count} melewati jatuh tempo!`
                            : 'Semua tepat waktu'
                    }
                    icon={ClipboardList}
                />
                <StatCard
                    title="Total Pendapatan Denda"
                    value={formatRupiah(stats.total_denda)}
                    subtitle={`${stats.menunggu_validasi} pengajuan menunggu`}
                    icon={Banknote}
                />
            </div>

            {/* Row 1 Charts: 12-Month Trend AreaChart + Kondisi Alat Donut PieChart */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
                <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E6EAE7] p-5 shadow-2xs">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-bold text-[#111814]">Tren Peminjaman & Pengembalian</h3>
                            <p className="text-xs text-[#7D8781]">12 bulan terakhir</p>
                        </div>
                    </div>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={trenBulanan} margin={{ top: 5, right: 15, left: -15, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorPinjam" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#176B45" stopOpacity={0.35} />
                                        <stop offset="95%" stopColor="#176B45" stopOpacity={0.02} />
                                    </linearGradient>
                                    <linearGradient id="colorKembali" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#238A5B" stopOpacity={0.25} />
                                        <stop offset="95%" stopColor="#238A5B" stopOpacity={0.02} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#E6EAE7" />
                                <XAxis dataKey="bulan" tick={{ fontSize: 11, fill: '#6B7670' }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7670' }} />
                                <Tooltip />
                                <Legend wrapperStyle={{ fontSize: 12 }} />
                                <Area
                                    type="monotone"
                                    dataKey="peminjaman"
                                    name="Peminjaman"
                                    stroke="#176B45"
                                    strokeWidth={2.5}
                                    fillOpacity={1}
                                    fill="url(#colorPinjam)"
                                />
                                <Area
                                    type="monotone"
                                    dataKey="pengembalian"
                                    name="Pengembalian"
                                    stroke="#3A9D6E"
                                    strokeWidth={2}
                                    fillOpacity={1}
                                    fill="url(#colorKembali)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E6EAE7] p-5 shadow-2xs flex flex-col justify-between">
                    <div>
                        <h3 className="text-sm font-bold text-[#111814]">Kondisi Inventaris Alat</h3>
                        <p className="text-xs text-[#7D8781]">Proporsi kondisi seluruh jenis alat</p>
                    </div>
                    <div className="h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={kondisiAlat}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={45}
                                    outerRadius={75}
                                    paddingAngle={3}
                                >
                                    {kondisiAlat.map((entry, index) => (
                                        <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend wrapperStyle={{ fontSize: 11 }} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Row 2 Charts: Top 5 Alat Horizontal Bar + Peminjaman per Kelas Vertical Bar */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
                <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E6EAE7] p-5 shadow-2xs">
                    <h3 className="text-sm font-bold text-[#111814] mb-1">Top 5 Alat Paling Sering Dipinjam</h3>
                    <p className="text-xs text-[#7D8781] mb-4">Berdasarkan frekuensi transaksi peminjaman</p>
                    <div className="h-60 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={topAlat} layout="vertical" margin={{ top: 0, right: 20, left: 20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#E6EAE7" />
                                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7670' }} />
                                <YAxis dataKey="nama_alat" type="category" width={120} tick={{ fontSize: 11, fill: '#111814' }} />
                                <Tooltip />
                                <Bar dataKey="frekuensi" name="Frekuensi Pinjam" fill="#176B45" radius={[0, 8, 8, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E6EAE7] p-5 shadow-2xs">
                    <h3 className="text-sm font-bold text-[#111814] mb-1">Statistik Peminjaman per Kelas</h3>
                    <p className="text-xs text-[#7D8781] mb-4">Perbandingan keaktifan peminjaman antar kelas</p>
                    <div className="h-60 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={perKelas} margin={{ top: 5, right: 15, left: -15, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#E6EAE7" />
                                <XAxis dataKey="kelas" tick={{ fontSize: 11, fill: '#6B7670' }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7670' }} />
                                <Tooltip />
                                <Bar dataKey="total" name="Total Peminjaman" fill="#238A5B" radius={[8, 8, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Bottom Grid: Jatuh Tempo + 8 Log Aktivitas Terbaru */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E6EAE7] shadow-2xs overflow-hidden">
                    <div className="px-5 py-4 border-b border-[#E6EAE7] flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[#111814]">Peminjaman Jatuh Tempo</h3>
                        <Link href="/admin/transaksi?status=disetujui" className="text-xs font-semibold text-[#176B45] hover:underline">
                            Lihat Semua
                        </Link>
                    </div>
                    <div className="divide-y divide-[#EEF2EF]">
                        {jatuhTempo.length === 0 ? (
                            <p className="p-6 text-xs text-center text-[#7D8781]">Tidak ada peminjaman terlambat.</p>
                        ) : (
                            jatuhTempo.map((item) => (
                                <div key={item.id_peminjaman} className="px-5 py-3 flex items-center justify-between gap-2 text-xs">
                                    <div>
                                        <p className="font-semibold text-[#111814]">
                                            {item.user?.nama_lengkap} {item.user?.kelas ? `(${item.user.kelas})` : ''}
                                        </p>
                                        <p className="text-[#7D8781]">{item.alat?.nama_alat} • {item.jumlah} unit</p>
                                    </div>
                                    <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold">
                                        {item.tgl_kembali_rencana}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E6EAE7] shadow-2xs overflow-hidden">
                    <div className="px-5 py-4 border-b border-[#E6EAE7] flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[#111814]">8 Log Aktivitas Terbaru</h3>
                        <Link href="/admin/log-aktivitas" className="text-xs font-semibold text-[#176B45] hover:underline">
                            Semua Log
                        </Link>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-[#F2F5F3] text-[#176B45] uppercase">
                                <tr>
                                    <th className="px-4 py-2.5">Waktu</th>
                                    <th className="px-4 py-2.5">Pengguna</th>
                                    <th className="px-4 py-2.5">Aktivitas</th>
                                    <th className="px-4 py-2.5">Keterangan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EF]">
                                {logTerbaru.map((log) => (
                                    <tr key={log.id_log} className="hover:bg-[#F7F8F7]">
                                        <td className="px-4 py-2.5 text-[#7D8781] whitespace-nowrap">
                                            {new Date(log.waktu).toLocaleString('id-ID')}
                                        </td>
                                        <td className="px-4 py-2.5 font-semibold text-[#111814]">
                                            {log.user?.nama_lengkap || 'Sistem'}
                                        </td>
                                        <td className="px-4 py-2.5 font-semibold text-[#176B45]">{log.aktivitas}</td>
                                        <td className="px-4 py-2.5 text-[#4E5A53]">{log.keterangan}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
