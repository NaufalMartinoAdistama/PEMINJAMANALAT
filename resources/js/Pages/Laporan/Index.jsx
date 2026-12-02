import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Download, FileSpreadsheet, FileText, Filter, RotateCcw } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Pagination from '../../Components/Pagination';
import StatusBadge from '../../Components/StatusBadge';

export default function Index({ laporan, totalDenda, kelasList, kategoriList, filters, rolePrefix }) {
    const [jenis, setJenis] = useState(filters?.jenis || 'semua');
    const [tglMulai, setTglMulai] = useState(filters?.tgl_mulai || '');
    const [tglAkhir, setTglAkhir] = useState(filters?.tgl_akhir || '');
    const [kelas, setKelas] = useState(filters?.kelas || '');
    const [kategori, setKategori] = useState(filters?.kategori || '');
    const [nama, setNama] = useState(filters?.nama || '');
    const [nis, setNis] = useState(filters?.nis || '');
    const [terlambat, setTerlambat] = useState(Boolean(filters?.terlambat) || filters?.jenis === 'terlambat');

    const formatRupiah = (val) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

    const buildQueryString = () => {
        const params = new URLSearchParams();
        if (jenis) params.set('jenis', jenis);
        if (tglMulai) params.set('tgl_mulai', tglMulai);
        if (tglAkhir) params.set('tgl_akhir', tglAkhir);
        if (kelas) params.set('kelas', kelas);
        if (kategori) params.set('kategori', kategori);
        if (nama) params.set('nama', nama);
        if (nis) params.set('nis', nis);
        if (terlambat) params.set('terlambat', '1');
        return params.toString();
    };

    const applyFilters = (e) => {
        e.preventDefault();
        router.get(
            `/${rolePrefix}/laporan`,
            {
                jenis,
                tgl_mulai: tglMulai,
                tgl_akhir: tglAkhir,
                kelas,
                kategori,
                nama,
                nis,
                terlambat: terlambat ? '1' : '',
            },
            { preserveState: true, replace: true }
        );
    };

    const resetFilters = () => {
        setJenis('semua');
        setTglMulai('');
        setTglAkhir('');
        setKelas('');
        setKategori('');
        setNama('');
        setNis('');
        setTerlambat(false);
        router.get(`/${rolePrefix}/laporan`, {}, { preserveState: true, replace: true });
    };

    const qs = buildQueryString();

    return (
        <AuthenticatedLayout title="Laporan Peminjaman & Pengembalian">
            <Head title="Laporan Peminjaman" />

            <div className="bg-white rounded-2xl border border-[#E6EAE7] p-5 mb-5 space-y-4">
                <form onSubmit={applyFilters} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                            <label className="block text-[11px] font-semibold text-[#6B7670] mb-1">Nama Peminjam</label>
                            <input
                                type="text"
                                value={nama}
                                onChange={(e) => setNama(e.target.value)}
                                placeholder="Cari nama peminjam..."
                                className="w-full px-3 py-2 rounded-xl border border-[#DCE0DD] text-xs"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-[#6B7670] mb-1">NIS / NIP</label>
                            <input
                                type="text"
                                value={nis}
                                onChange={(e) => setNis(e.target.value)}
                                placeholder="Cari NIS / NIP..."
                                className="w-full px-3 py-2 rounded-xl border border-[#DCE0DD] text-xs"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-[#6B7670] mb-1">Jenis Laporan</label>
                            <select
                                value={jenis}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setJenis(val);
                                    if (val === 'terlambat') setTerlambat(true);
                                }}
                                className="w-full px-3 py-2 rounded-xl border border-[#DCE0DD] text-xs bg-white"
                            >
                                <option value="semua">Semua Transaksi</option>
                                <option value="aktif">Sedang Dipinjam</option>
                                <option value="dikembalikan">Sudah Dikembalikan</option>
                                <option value="terlambat">Terlambat</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-[#6B7670] mb-1">Kelas</label>
                            <select
                                value={kelas}
                                onChange={(e) => setKelas(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-[#DCE0DD] text-xs bg-white"
                            >
                                <option value="">Semua Kelas</option>
                                {kelasList.map((k) => (
                                    <option key={k.id_kelas} value={k.nama_kelas}>
                                        {k.nama_kelas}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-[#6B7670] mb-1">Kategori Alat</label>
                            <select
                                value={kategori}
                                onChange={(e) => setKategori(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-[#DCE0DD] text-xs bg-white"
                            >
                                <option value="">Semua Kategori</option>
                                {kategoriList.map((kat) => (
                                    <option key={kat.id_kategori} value={kat.id_kategori}>
                                        {kat.nama_kategori}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-[#6B7670] mb-1">Dari Tanggal</label>
                            <input
                                type="date"
                                value={tglMulai}
                                onChange={(e) => setTglMulai(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-[#DCE0DD] text-xs"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-[#6B7670] mb-1">Sampai Tanggal</label>
                            <input
                                type="date"
                                value={tglAkhir}
                                onChange={(e) => setTglAkhir(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-[#DCE0DD] text-xs"
                            />
                        </div>
                        <div className="flex items-end">
                            <label className="w-full flex items-center gap-2 px-3 py-2 rounded-xl border border-[#DCE0DD] bg-[#F7F8F7] cursor-pointer text-xs font-semibold text-[#111814]">
                                <input
                                    type="checkbox"
                                    checked={terlambat}
                                    onChange={(e) => setTerlambat(e.target.checked)}
                                    className="rounded border-[#DCE0DD] text-[#176B45] focus:ring-[#176B45]"
                                />
                                <span>Hanya yang Terlambat</span>
                            </label>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-[#DCE0DD] hover:bg-[#F7F8F7] text-[#4E5A53] text-xs font-semibold"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reset</span>
                        </button>
                        <button
                            type="submit"
                            className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-[#176B45] hover:bg-[#135336] text-white text-xs font-semibold"
                        >
                            <Filter className="w-3.5 h-3.5" />
                            <span>Terapkan Filter</span>
                        </button>
                    </div>
                </form>

                <div className="pt-3 border-t border-[#EEF2EF] flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-[#4E5A53]">
                        Total Denda pada Filter: <strong className="text-sm text-[#135336]">{formatRupiah(totalDenda)}</strong>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <a
                            href={`/${rolePrefix}/laporan/export/pdf?${qs}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-2xs"
                        >
                            <FileText className="w-4 h-4" />
                            <span>Download PDF</span>
                        </a>
                        <a
                            href={`/${rolePrefix}/laporan/export/excel?${qs}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#176B45] hover:bg-[#135336] text-white text-xs font-semibold shadow-2xs"
                        >
                            <FileSpreadsheet className="w-4 h-4" />
                            <span>Download Excel (.xlsx)</span>
                        </a>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E6EAE7] shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                        <thead className="bg-[#F2F5F3] text-[#176B45] uppercase">
                            <tr>
                                <th className="px-4 py-3">NIS/NIP</th>
                                <th className="px-4 py-3">Nama Siswa</th>
                                <th className="px-4 py-3">Kelas</th>
                                <th className="px-4 py-3">Alat</th>
                                <th className="px-4 py-3 text-center">Jml</th>
                                <th className="px-4 py-3">Tgl Pinjam</th>
                                <th className="px-4 py-3">Rencana Kembali</th>
                                <th className="px-4 py-3">Tgl Kembali</th>
                                <th className="px-4 py-3 text-center">Telat</th>
                                <th className="px-4 py-3">Denda</th>
                                <th className="px-4 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EEF2EF]">
                            {laporan.data.length === 0 ? (
                                <tr>
                                    <td colSpan="11" className="px-5 py-8 text-center text-[#7D8781]">
                                        Tidak ada data laporan untuk filter yang dipilih.
                                    </td>
                                </tr>
                            ) : (
                                laporan.data.map((row) => (
                                    <tr key={row.id_peminjaman} className="hover:bg-[#F7F8F7]">
                                        <td className="px-4 py-3 font-mono text-[#6B7670]">{row.nis_nip || '-'}</td>
                                        <td className="px-4 py-3 font-semibold text-[#111814]">{row.peminjam}</td>
                                        <td className="px-4 py-3 text-[#4E5A53]">{row.kelas || '-'}</td>
                                        <td className="px-4 py-3">
                                            <p className="font-medium text-[#111814]">{row.nama_alat}</p>
                                            <p className="text-[11px] text-[#7D8781]">{row.nama_kategori}</p>
                                        </td>
                                        <td className="px-4 py-3 text-center font-semibold">{row.jumlah}</td>
                                        <td className="px-4 py-3 text-[#4E5A53]">{row.tgl_pinjam}</td>
                                        <td className="px-4 py-3 text-[#4E5A53]">{row.tgl_kembali_rencana}</td>
                                        <td className="px-4 py-3 text-[#4E5A53]">{row.tgl_kembali || '-'}</td>
                                        <td className="px-4 py-3 text-center font-semibold text-rose-600">
                                            {row.hari_terlambat > 0 ? `${row.hari_terlambat} hr` : '-'}
                                        </td>
                                        <td className="px-4 py-3 font-semibold text-[#111814]">
                                            {row.denda > 0 ? formatRupiah(row.denda) : '-'}
                                        </td>
                                        <td className="px-4 py-3"><StatusBadge value={row.status} /></td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <Pagination links={laporan.links} />
        </AuthenticatedLayout>
    );
}
