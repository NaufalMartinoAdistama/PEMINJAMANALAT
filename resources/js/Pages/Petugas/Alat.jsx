import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Image as ImageIcon, Search } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import BarcodeBadge from '../../Components/BarcodeBadge';
import BarcodeScannerInput from '../../Components/BarcodeScannerInput';
import Pagination from '../../Components/Pagination';
import StatusBadge from '../../Components/StatusBadge';
import { parseBarcodeUnit } from '../../utils/barcodeUnit';

export default function Alat({ alat, kategoriList, filters }) {
    const [search, setSearch] = useState(filters?.search || '');
    const [kategori, setKategori] = useState(filters?.kategori || '');
    const [kondisi, setKondisi] = useState(filters?.kondisi || '');
    const [scannedUnit, setScannedUnit] = useState(null);

    const applyFilters = (e) => {
        e?.preventDefault();
        const { baseCode, unitNo, raw } = parseBarcodeUnit(search);
        setScannedUnit(unitNo ? { unitNo, raw } : null);
        router.get('/petugas/alat', { search: baseCode, kategori, kondisi }, { preserveState: true, replace: true });
    };

    const handleScanCheck = (code) => {
        const { baseCode, unitNo, raw } = parseBarcodeUnit(code);
        setScannedUnit(unitNo ? { unitNo, raw } : null);
        setSearch(baseCode);
        router.get('/petugas/alat', { search: baseCode, kategori, kondisi }, { preserveState: true, replace: true });
    };

    return (
        <AuthenticatedLayout title="Daftar & Stok Alat Lab">
            <Head title="Daftar & Stok Alat" />

            <div className="bg-white rounded-xl border border-slate-200 p-4 mb-5 space-y-3">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                        Scan Barcode Cek Inventaris & Stok
                    </p>
                    <BarcodeScannerInput
                        value={search}
                        onChange={setSearch}
                        onScan={handleScanCheck}
                        scanButtonLabel="Scan Cek Stok"
                        placeholder="Scan barcode alat untuk mengecek stok dan kondisi..."
                    />
                    {scannedUnit && (
                        <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#E8F3EC] border border-[#BBE0CA] text-xs text-[#135336]">
                            <span className="font-bold">Unit Terdeteksi: Unit #{scannedUnit.unitNo}</span>
                            <span className="font-mono text-[11px]">({scannedUnit.raw})</span>
                        </div>
                    )}
                </div>

                <form onSubmit={applyFilters} className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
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
                    <select
                        value={kondisi}
                        onChange={(e) => setKondisi(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                        <option value="">Semua Kondisi</option>
                        <option value="baik">Baik</option>
                        <option value="rusak ringan">Rusak Ringan</option>
                        <option value="rusak berat">Rusak Berat</option>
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
                                <th className="px-5 py-3">Foto</th>
                                <th className="px-5 py-3">Barcode</th>
                                <th className="px-5 py-3">Nama Alat</th>
                                <th className="px-5 py-3">Kategori</th>
                                <th className="px-5 py-3">Kondisi</th>
                                <th className="px-5 py-3 text-center">Tersedia</th>
                                <th className="px-5 py-3 text-center">Dipinjam</th>
                                <th className="px-5 py-3 text-center">Total Aset</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {alat.data.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="px-5 py-8 text-center text-slate-500">
                                        Tidak ada data alat ditemukan.
                                    </td>
                                </tr>
                            ) : (
                                alat.data.map((item) => (
                                    <tr key={item.id_alat} className="hover:bg-slate-50/70">
                                        <td className="px-5 py-3">
                                            {item.gambar_url ? (
                                                <img
                                                    src={item.gambar_url}
                                                    alt={item.nama_alat}
                                                    className="w-11 h-11 rounded-xl object-cover border border-[#E6EAE7]"
                                                />
                                            ) : (
                                                <div className="w-11 h-11 rounded-xl bg-[#F7F8F7] border border-[#E6EAE7] flex items-center justify-center text-[#8B958F]">
                                                    <ImageIcon className="w-4 h-4" />
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-5 py-3">
                                            <BarcodeBadge code={item.barcode || item.kode_alat} />
                                        </td>
                                        <td className="px-5 py-3">
                                            <p className="font-medium text-slate-900">{item.nama_alat}</p>
                                            <p className="text-xs text-slate-500 font-mono">{item.kode_alat}</p>
                                        </td>
                                        <td className="px-5 py-3 text-slate-700">{item.nama_kategori}</td>
                                        <td className="px-5 py-3"><StatusBadge value={item.kondisi} /></td>
                                        <td className="px-5 py-3 text-center font-semibold text-emerald-700">
                                            {item.stok_tersedia}
                                        </td>
                                        <td className="px-5 py-3 text-center font-semibold text-blue-700">
                                            {item.sedang_dipinjam}
                                        </td>
                                        <td className="px-5 py-3 text-center font-semibold text-slate-800">
                                            {item.total_aset}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <Pagination links={alat.links} />
        </AuthenticatedLayout>
    );
}
