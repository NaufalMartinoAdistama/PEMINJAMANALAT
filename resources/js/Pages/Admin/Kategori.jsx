import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Modal from '../../Components/Modal';
import Pagination from '../../Components/Pagination';

export default function Kategori({ kategori, filters }) {
    const [search, setSearch] = useState(filters?.search || '');
    const [openModal, setOpenModal] = useState(false);
    const [editing, setEditing] = useState(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        nama_kategori: '',
        deskripsi: '',
    });

    const handleSearch = (e) => {
        e.preventDefault();
        router.get('/admin/kategori', { search }, { preserveState: true, replace: true });
    };

    const openCreate = () => {
        clearErrors();
        reset();
        setEditing(null);
        setOpenModal(true);
    };

    const openEdit = (kat) => {
        clearErrors();
        setEditing(kat);
        setData({
            nama_kategori: kat.nama_kategori,
            deskripsi: kat.deskripsi || '',
        });
        setOpenModal(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editing) {
            put(`/admin/kategori/${editing.id_kategori}`, { onSuccess: () => setOpenModal(false) });
        } else {
            post('/admin/kategori', { onSuccess: () => setOpenModal(false) });
        }
    };

    const handleDelete = (kat) => {
        if (confirm(`Hapus kategori "${kat.nama_kategori}"?`)) {
            router.delete(`/admin/kategori/${kat.id_kategori}`);
        }
    };

    return (
        <AuthenticatedLayout title="Kelola Kategori Alat">
            <Head title="Kategori Alat" />

            <div className="bg-white rounded-xl border border-slate-200 p-4 mb-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
                <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 max-w-md">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama kategori..."
                            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                    </div>
                    <button type="submit" className="px-4 py-2 rounded-lg bg-[#238A5B] hover:bg-[#176B45] text-white text-sm font-medium">
                        Cari
                    </button>
                </form>

                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white text-sm font-medium"
                >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Kategori</span>
                </button>
            </div>

            <div className="bg-white rounded-2xl border border-[#E6EAE7] shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-[#E8F3EC] text-[#135336] text-xs uppercase">
                            <tr>
                                <th className="px-5 py-3">Nama Kategori</th>
                                <th className="px-5 py-3">Deskripsi</th>
                                <th className="px-5 py-3">Jumlah Alat</th>
                                <th className="px-5 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {kategori.data.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-5 py-8 text-center text-slate-500">
                                        Belum ada data kategori.
                                    </td>
                                </tr>
                            ) : (
                                kategori.data.map((kat) => (
                                    <tr key={kat.id_kategori} className="hover:bg-slate-50/70">
                                        <td className="px-5 py-3 font-medium text-slate-900">{kat.nama_kategori}</td>
                                        <td className="px-5 py-3 text-slate-600">{kat.deskripsi || '-'}</td>
                                        <td className="px-5 py-3">
                                            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                                                {kat.alat_count} alat
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 text-right">
                                            <div className="inline-flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openEdit(kat)}
                                                    className="p-1.5 rounded-lg text-slate-600 hover:text-[#176B45] hover:bg-[#E8F3EC]"
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(kat)}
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

            <Pagination links={kategori.links} />

            <Modal
                open={openModal}
                onClose={() => setOpenModal(false)}
                title={editing ? 'Edit Kategori' : 'Tambah Kategori'}
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Nama Kategori</label>
                        <input
                            type="text"
                            value={data.nama_kategori}
                            onChange={(e) => setData('nama_kategori', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                        {errors.nama_kategori && <p className="text-xs text-rose-600 mt-1">{errors.nama_kategori}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Deskripsi</label>
                        <textarea
                            rows="3"
                            value={data.deskripsi}
                            onChange={(e) => setData('deskripsi', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                        {errors.deskripsi && <p className="text-xs text-rose-600 mt-1">{errors.deskripsi}</p>}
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
        </AuthenticatedLayout>
    );
}
