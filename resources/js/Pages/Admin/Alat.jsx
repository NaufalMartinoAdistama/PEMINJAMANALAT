import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Copy, Image as ImageIcon, Pencil, Plus, Printer, Search, Trash2 } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import BarcodeBadge from '../../Components/BarcodeBadge';
import BarcodeScannerInput from '../../Components/BarcodeScannerInput';
import CetakLabelBarcodeModal from '../../Components/CetakLabelBarcodeModal';
import Modal from '../../Components/Modal';
import Pagination from '../../Components/Pagination';
import StatusBadge from '../../Components/StatusBadge';
import { parseBarcodeUnit } from '../../utils/barcodeUnit';

export default function Alat({ alat, kategoriList, allAlatForPrint, filters }) {
    const [search, setSearch] = useState(filters?.search || '');
    const [kategori, setKategori] = useState(filters?.kategori || '');
    const [kondisi, setKondisi] = useState(filters?.kondisi || '');
    const [scannedUnit, setScannedUnit] = useState(null);

    const [openModal, setOpenModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);

    const [labelModalOpen, setLabelModalOpen] = useState(false);
    const [labelTarget, setLabelTarget] = useState(null);

    const { data, setData, post, transform, processing, errors, reset, clearErrors } = useForm({
        id_kategori: kategoriList[0]?.id_kategori || '',
        kode_alat: '',
        barcode: '',
        nama_alat: '',
        gambar: null,
        stok: 1,
        kondisi: 'baik',
        keterangan: '',
    });

    const applyFilters = (e) => {
        e?.preventDefault();
        const { baseCode, unitNo, raw } = parseBarcodeUnit(search);
        setScannedUnit(unitNo ? { unitNo, raw } : null);
        router.get('/admin/alat', { search: baseCode, kategori, kondisi }, { preserveState: true, replace: true });
    };

    const handleScanSearch = (code) => {
        const { baseCode, unitNo, raw } = parseBarcodeUnit(code);
        setScannedUnit(unitNo ? { unitNo, raw } : null);
        setSearch(baseCode);
        router.get('/admin/alat', { search: baseCode, kategori, kondisi }, { preserveState: true, replace: true });
    };

    const openCreate = () => {
        clearErrors();
        reset();
        setData('id_kategori', kategoriList[0]?.id_kategori || '');
        setPreviewUrl(null);
        setEditing(null);
        setOpenModal(true);
    };

    const openEdit = (item) => {
        clearErrors();
        setEditing(item);
        setPreviewUrl(item.gambar_url || null);
        setData({
            id_kategori: item.id_kategori,
            kode_alat: item.kode_alat,
            barcode: item.barcode || '',
            nama_alat: item.nama_alat,
            gambar: null,
            stok: item.stok_tersedia,
            kondisi: item.kondisi,
            keterangan: item.keterangan || '',
        });
        setOpenModal(true);
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0] || null;
        setData('gambar', file);
        if (file) {
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editing) {
            transform((formData) => ({
                ...formData,
                _method: 'put',
            }));
            post(`/admin/alat/${editing.id_alat}`, {
                forceFormData: true,
                onSuccess: () => setOpenModal(false),
            });
        } else {
            transform((formData) => formData);
            post('/admin/alat', {
                forceFormData: true,
                onSuccess: () => setOpenModal(false),
            });
        }
    };

    const handleDelete = (item) => {
        if (confirm(`Hapus alat "${item.nama_alat}" (${item.kode_alat})?`)) {
            router.delete(`/admin/alat/${item.id_alat}`);
        }
    };

    return (
        <AuthenticatedLayout title="Kelola Data Alat & Barcode">
            <Head title="Alat & Barcode" />

            <div className="bg-white rounded-2xl border border-[#E6EAE7] p-4 mb-5 space-y-3 print:hidden">
                <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
                    <form onSubmit={applyFilters} className="flex flex-wrap items-center gap-2.5 flex-1">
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
                        <button
                            type="submit"
                            className="px-4 py-2 rounded-lg bg-[#238A5B] hover:bg-[#176B45] text-white text-sm font-medium"
                        >
                            Filter
                        </button>
                    </form>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                setLabelTarget(null);
                                setLabelModalOpen(true);
                            }}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E6EAE7] bg-white hover:bg-[#E8F3EC] text-[#135336] text-sm font-medium"
                        >
                            <Printer className="w-4 h-4" />
                            <span>Cetak Label Massal</span>
                        </button>
                        <button
                            type="button"
                            onClick={openCreate}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white text-sm font-medium"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Tambah Alat</span>
                        </button>
                    </div>
                </div>

                {/* Scan Cek Inventaris */}
                <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-medium text-slate-500 mb-1.5">Scan Cek Inventaris Cepat (USB / Kamera)</p>
                    <BarcodeScannerInput
                        value={search}
                        onChange={setSearch}
                        onScan={handleScanSearch}
                        scanButtonLabel="Scan Cek Stok"
                        placeholder="Scan barcode fisik alat untuk cek detail stok..."
                    />
                    {scannedUnit && (
                        <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#E8F3EC] border border-[#BBE0CA] text-xs text-[#135336]">
                            <span className="font-bold">Unit Terdeteksi: Unit #{scannedUnit.unitNo}</span>
                            <span className="font-mono text-[11px]">({scannedUnit.raw})</span>
                        </div>
                    )}
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E6EAE7] shadow-xs overflow-hidden print:hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-[#E8F3EC] text-[#135336] text-xs uppercase">
                            <tr>
                                <th className="px-4 py-3">Foto</th>
                                <th className="px-4 py-3">Kode / Barcode</th>
                                <th className="px-4 py-3">Nama Alat</th>
                                <th className="px-4 py-3">Kategori</th>
                                <th className="px-4 py-3">Kondisi</th>
                                <th className="px-4 py-3 text-center">Tersedia</th>
                                <th className="px-4 py-3 text-center">Dipinjam</th>
                                <th className="px-4 py-3 text-center">Total Aset</th>
                                <th className="px-4 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {alat.data.length === 0 ? (
                                <tr>
                                    <td colSpan="9" className="px-5 py-8 text-center text-slate-500">
                                        Tidak ada data alat ditemukan.
                                    </td>
                                </tr>
                            ) : (
                                alat.data.map((item) => (
                                    <tr key={item.id_alat} className="hover:bg-slate-50/70">
                                        <td className="px-4 py-3">
                                            {item.gambar_url ? (
                                                <img
                                                    src={item.gambar_url}
                                                    alt={item.nama_alat}
                                                    className="w-12 h-12 rounded-xl object-cover border border-[#E6EAE7]"
                                                />
                                            ) : (
                                                <div className="w-12 h-12 rounded-xl bg-[#F7F8F7] border border-[#E6EAE7] flex items-center justify-center text-[#8B958F]">
                                                    <ImageIcon className="w-5 h-5" />
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <BarcodeBadge code={item.barcode || item.kode_alat} />
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="font-medium text-slate-900">{item.nama_alat}</p>
                                            <p className="text-xs text-slate-500 font-mono">{item.kode_alat}</p>
                                        </td>
                                        <td className="px-4 py-3 text-slate-700">{item.nama_kategori}</td>
                                        <td className="px-4 py-3"><StatusBadge value={item.kondisi} /></td>
                                        <td className="px-4 py-3 text-center font-semibold text-emerald-700">
                                            {item.stok_tersedia}
                                        </td>
                                        <td className="px-4 py-3 text-center font-semibold text-blue-700">
                                            {item.sedang_dipinjam}
                                        </td>
                                        <td className="px-4 py-3 text-center font-semibold text-slate-800">
                                            {item.total_aset}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setLabelTarget(item);
                                                        setLabelModalOpen(true);
                                                    }}
                                                    title="Cetak Label Aset"
                                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-[#176B45] bg-[#E8F3EC] hover:bg-[#D5EADF]"
                                                >
                                                    <Printer className="w-3.5 h-3.5" />
                                                    <span className="hidden xl:inline">Label</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openEdit(item)}
                                                    title="Edit Alat"
                                                    className="p-1.5 rounded-lg text-slate-600 hover:text-[#176B45] hover:bg-[#E8F3EC]"
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(item)}
                                                    title="Hapus Alat"
                                                    className="p-1.5 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50"
                                                >
                                                    <Trash2 className="w-4 h-4" />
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

            <div className="print:hidden">
                <Pagination links={alat.links} />
            </div>

            {/* Modal Tambah / Edit Alat + Upload Gambar + Scan Barcode */}
            <Modal
                open={openModal}
                onClose={() => setOpenModal(false)}
                title={editing ? 'Edit Data Alat & Barcode' : 'Tambah Alat Baru'}
                maxWidth="max-w-xl"
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Upload Gambar + Live Preview */}
                    <div className="p-4 rounded-xl bg-[#F7F8F7] border border-[#E6EAE7] flex flex-col sm:flex-row items-center gap-4">
                        {previewUrl ? (
                            <img
                                src={previewUrl}
                                alt="Preview"
                                className="w-20 h-20 rounded-xl object-cover border border-[#DCE0DD] shrink-0"
                            />
                        ) : (
                            <div className="w-20 h-20 rounded-xl bg-white border border-[#DCE0DD] flex items-center justify-center text-[#8B958F] shrink-0">
                                <ImageIcon className="w-7 h-7" />
                            </div>
                        )}
                        <div className="flex-1 w-full">
                            <label className="block text-sm font-semibold text-[#111814] mb-1">
                                Foto Produk / Alat (Maks. 2MB)
                            </label>
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleFileChange}
                                className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#176B45] file:text-white hover:file:bg-[#3B4F9E]"
                            />
                            {errors.gambar && <p className="text-xs text-rose-600 mt-1">{errors.gambar}</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Kode Alat</label>
                            <input
                                type="text"
                                value={data.kode_alat}
                                onChange={(e) => setData('kode_alat', e.target.value)}
                                placeholder="Misal: RPL-KMP-01"
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                            />
                            {errors.kode_alat && <p className="text-xs text-rose-600 mt-1">{errors.kode_alat}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Nama Alat</label>
                            <input
                                type="text"
                                value={data.nama_alat}
                                onChange={(e) => setData('nama_alat', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                            />
                            {errors.nama_alat && <p className="text-xs text-rose-600 mt-1">{errors.nama_alat}</p>}
                        </div>
                    </div>

                    {/* Input & Scan Barcode Alat */}
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-sm font-semibold text-slate-800">
                                Registrasi Kode Barcode Fisik
                            </label>
                            <button
                                type="button"
                                onClick={() => setData('barcode', data.kode_alat)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#176B45] hover:underline"
                            >
                                <Copy className="w-3.5 h-3.5" />
                                <span>Samakan dengan Kode Alat</span>
                            </button>
                        </div>

                        <BarcodeScannerInput
                            value={data.barcode}
                            onChange={(val) => setData('barcode', val)}
                            preventFormSubmit={true}
                            placeholder="Kosongkan untuk auto-generate, atau scan stiker barcode..."
                        />
                        <p className="text-[11px] text-slate-500">
                            Jika dikosongkan saat tambah alat, trigger database otomatis mengisi barcode = kode alat.
                        </p>
                        {errors.barcode && <p className="text-xs text-rose-600 font-medium">{errors.barcode}</p>}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Kategori</label>
                            <select
                                value={data.id_kategori}
                                onChange={(e) => setData('id_kategori', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                            >
                                {kategoriList.map((k) => (
                                    <option key={k.id_kategori} value={k.id_kategori}>
                                        {k.nama_kategori}
                                    </option>
                                ))}
                            </select>
                            {errors.id_kategori && <p className="text-xs text-rose-600 mt-1">{errors.id_kategori}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Stok Tersedia</label>
                            <input
                                type="number"
                                min="0"
                                value={data.stok}
                                onChange={(e) => setData('stok', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                            />
                            {errors.stok && <p className="text-xs text-rose-600 mt-1">{errors.stok}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Kondisi</label>
                            <select
                                value={data.kondisi}
                                onChange={(e) => setData('kondisi', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                            >
                                <option value="baik">Baik</option>
                                <option value="rusak ringan">Rusak Ringan</option>
                                <option value="rusak berat">Rusak Berat</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Keterangan</label>
                        <textarea
                            rows="2"
                            value={data.keterangan}
                            onChange={(e) => setData('keterangan', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setOpenModal(false)}
                            className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="px-4 py-2 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white text-sm font-medium"
                        >
                            {processing ? 'Menyimpan...' : 'Simpan'}
                        </button>
                    </div>
                </form>
            </Modal>

            <CetakLabelBarcodeModal
                open={labelModalOpen}
                onClose={() => setLabelModalOpen(false)}
                alatList={allAlatForPrint || alat.data}
                initialAlat={labelTarget}
            />
        </AuthenticatedLayout>
    );
}
