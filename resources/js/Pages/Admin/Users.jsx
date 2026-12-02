import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { CreditCard, Eye, EyeOff, KeyRound, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Modal from '../../Components/Modal';
import Pagination from '../../Components/Pagination';
import RfidTapBox from '../../Components/RfidTapBox';
import StatusBadge from '../../Components/StatusBadge';

export default function Users({ users, kelasList = [], filters }) {
    const [search, setSearch] = useState(filters?.search || '');
    const [role, setRole] = useState(filters?.role || '');
    const [status, setStatus] = useState(filters?.status || '');

    const [formModal, setFormModal] = useState(false);
    const [resetModal, setResetModal] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [targetResetUser, setTargetResetUser] = useState(null);
    const [showPass, setShowPass] = useState(false);
    const [showResetPass, setShowResetPass] = useState(false);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        nama_lengkap: '',
        nis_nip: '',
        kelas: '',
        jurusan: 'Rekayasa Perangkat Lunak',
        jenis_kelamin: '',
        username: '',
        rfid_uid: '',
        password: '',
        role: 'peminjam',
        no_telp: '',
        alamat: '',
        status: 'aktif',
    });

    const resetForm = useForm({ password: '' });

    const applyFilters = (e) => {
        e?.preventDefault();
        router.get('/admin/users', { search, role, status }, { preserveState: true, replace: true });
    };

    const openCreate = () => {
        clearErrors();
        reset();
        setEditingUser(null);
        setFormModal(true);
    };

    const openEdit = (user) => {
        clearErrors();
        setEditingUser(user);
        setData({
            nama_lengkap: user.nama_lengkap,
            nis_nip: user.nis_nip || '',
            kelas: user.kelas || '',
            jurusan: user.jurusan || 'Rekayasa Perangkat Lunak',
            jenis_kelamin: user.jenis_kelamin || '',
            username: user.username,
            rfid_uid: user.rfid_uid || '',
            password: '',
            role: user.role,
            no_telp: user.no_telp || '',
            alamat: user.alamat || '',
            status: user.status,
        });
        setFormModal(true);
    };

    const openResetPassword = (user) => {
        resetForm.reset();
        resetForm.clearErrors();
        setTargetResetUser(user);
        setResetModal(true);
    };

    const submitUser = (e) => {
        e.preventDefault();
        if (editingUser) {
            put(`/admin/users/${editingUser.id_user}`, {
                onSuccess: () => setFormModal(false),
            });
        } else {
            post('/admin/users', {
                onSuccess: () => setFormModal(false),
            });
        }
    };

    const handleUnbindRfid = () => {
        setData('rfid_uid', '');
        if (editingUser?.rfid_uid) {
            router.patch(`/admin/users/${editingUser.id_user}/unbind-rfid`, {}, { preserveScroll: true });
        }
    };

    const submitResetPassword = (e) => {
        e.preventDefault();
        resetForm.post(`/admin/users/${targetResetUser.id_user}/reset-password`, {
            onSuccess: () => setResetModal(false),
        });
    };

    const handleDelete = (user) => {
        if (confirm(`Yakin ingin menghapus user "${user.nama_lengkap}"?`)) {
            router.delete(`/admin/users/${user.id_user}`);
        }
    };

    return (
        <AuthenticatedLayout title="Kelola Data Users & Kartu RFID">
            <Head title="Kelola Users" />

            <div className="bg-white rounded-xl border border-slate-200 p-4 mb-5 flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
                <form onSubmit={applyFilters} className="flex flex-wrap items-center gap-2.5 flex-1">
                    <div className="relative flex-1 min-w-52">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama, username, atau UID RFID..."
                            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#176B45]"
                        />
                    </div>
                    <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                        <option value="">Semua Role</option>
                        <option value="admin">Admin</option>
                        <option value="petugas">Petugas</option>
                        <option value="peminjam">Peminjam</option>
                    </select>
                    <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                        <option value="">Semua Status</option>
                        <option value="aktif">Aktif</option>
                        <option value="nonaktif">Nonaktif</option>
                    </select>
                    <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#238A5B] hover:bg-[#176B45] text-white text-sm font-medium"
                    >
                        Filter
                    </button>
                </form>

                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white text-sm font-medium"
                >
                    <Plus className="w-4 h-4" />
                    <span>Tambah User</span>
                </button>
            </div>

            <div className="bg-white rounded-2xl border border-[#E6EAE7] shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-[#E8F3EC] text-[#135336] text-xs uppercase">
                            <tr>
                                <th className="px-5 py-3">Nama & NIS/NIP</th>
                                <th className="px-5 py-3">Kelas</th>
                                <th className="px-5 py-3">Username</th>
                                <th className="px-5 py-3">Kartu RFID</th>
                                <th className="px-5 py-3">Role</th>
                                <th className="px-5 py-3">Status</th>
                                <th className="px-5 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {users.data.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="px-5 py-8 text-center text-slate-500">
                                        Tidak ada data user ditemukan.
                                    </td>
                                </tr>
                            ) : (
                                users.data.map((u) => (
                                    <tr key={u.id_user} className="hover:bg-slate-50/70">
                                        <td className="px-5 py-3">
                                            <p className="font-medium text-slate-900">{u.nama_lengkap}</p>
                                            <p className="text-xs text-slate-500 font-mono">{u.nis_nip || '-'}</p>
                                        </td>
                                        <td className="px-5 py-3 text-xs text-slate-700">{u.kelas || '-'}</td>
                                        <td className="px-5 py-3 font-mono text-xs text-slate-600">@{u.username}</td>
                                        <td className="px-5 py-3">
                                            {u.rfid_uid ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-xs">
                                                    <CreditCard className="w-3 h-3" />
                                                    {u.rfid_uid}
                                                </span>
                                            ) : (
                                                <span className="text-xs text-slate-400">Belum ada kartu</span>
                                            )}
                                        </td>
                                        <td className="px-5 py-3"><StatusBadge value={u.role} /></td>
                                        <td className="px-5 py-3"><StatusBadge value={u.status} /></td>
                                        <td className="px-5 py-3 text-right">
                                            <div className="inline-flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openEdit(u)}
                                                    title="Edit User & RFID"
                                                    className="p-1.5 rounded-lg text-slate-600 hover:text-[#176B45] hover:bg-[#E8F3EC]"
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openResetPassword(u)}
                                                    title="Reset Password"
                                                    className="p-1.5 rounded-lg text-slate-600 hover:text-amber-600 hover:bg-amber-50"
                                                >
                                                    <KeyRound className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(u)}
                                                    title="Hapus User"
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

            <Pagination links={users.links} />

            {/* Modal Tambah / Edit User + Registrasi Kartu RFID */}
            <Modal
                open={formModal}
                onClose={() => setFormModal(false)}
                title={editingUser ? 'Edit Data User & Kartu RFID' : 'Tambah User Baru'}
                maxWidth="max-w-xl"
            >
                <form onSubmit={submitUser} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Nama Lengkap</label>
                            <input
                                type="text"
                                value={data.nama_lengkap}
                                onChange={(e) => setData('nama_lengkap', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                            />
                            {errors.nama_lengkap && <p className="text-xs text-rose-600 mt-1">{errors.nama_lengkap}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">NIS / NIP</label>
                            <input
                                type="text"
                                value={data.nis_nip}
                                onChange={(e) => setData('nis_nip', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Kelas</label>
                            <select
                                value={data.kelas}
                                onChange={(e) => setData('kelas', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                            >
                                <option value="">- Pilih Kelas -</option>
                                {kelasList.map((k) => (
                                    <option key={k.id_kelas} value={k.nama_kelas}>
                                        {k.nama_kelas}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Jurusan</label>
                            <input
                                type="text"
                                value={data.jurusan}
                                onChange={(e) => setData('jurusan', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Jenis Kelamin</label>
                            <select
                                value={data.jenis_kelamin}
                                onChange={(e) => setData('jenis_kelamin', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                            >
                                <option value="">-</option>
                                <option value="L">Laki-laki</option>
                                <option value="P">Perempuan</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Alamat</label>
                        <input
                            type="text"
                            value={data.alamat}
                            onChange={(e) => setData('alamat', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
                            <input
                                type="text"
                                value={data.username}
                                onChange={(e) => setData('username', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                            />
                            {errors.username && <p className="text-xs text-rose-600 mt-1">{errors.username}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">No. Telepon</label>
                            <input
                                type="text"
                                value={data.no_telp}
                                onChange={(e) => setData('no_telp', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                            />
                            {errors.no_telp && <p className="text-xs text-rose-600 mt-1">{errors.no_telp}</p>}
                        </div>
                    </div>

                    {!editingUser && (
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                            <div className="relative">
                                <input
                                    type={showPass ? 'text' : 'password'}
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    className="w-full pl-3 pr-10 py-2 rounded-lg border border-slate-300 text-sm"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPass((v) => !v)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                                    tabIndex={-1}
                                >
                                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                            {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password}</p>}
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
                            <select
                                value={data.role}
                                onChange={(e) => setData('role', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                            >
                                <option value="admin">Admin</option>
                                <option value="petugas">Petugas</option>
                                <option value="peminjam">Peminjam</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                            <select
                                value={data.status}
                                onChange={(e) => setData('status', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                            >
                                <option value="aktif">Aktif</option>
                                <option value="nonaktif">Nonaktif</option>
                            </select>
                        </div>
                    </div>

                    {/* Bagian Khusus Registrasi Kartu RFID */}
                    <RfidTapBox
                        mode="register"
                        value={data.rfid_uid}
                        onChange={(val) => setData('rfid_uid', val)}
                        onTap={(uid) => setData('rfid_uid', uid)}
                        onUnbind={handleUnbindRfid}
                        error={errors.rfid_uid}
                    />

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setFormModal(false)}
                            className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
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

            {/* Modal Reset Password */}
            <Modal
                open={resetModal}
                onClose={() => setResetModal(false)}
                title={`Reset Password: ${targetResetUser?.username || ''}`}
                maxWidth="max-w-md"
            >
                <form onSubmit={submitResetPassword} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Password Baru</label>
                        <div className="relative">
                            <input
                                type={showResetPass ? 'text' : 'password'}
                                value={resetForm.data.password}
                                onChange={(e) => resetForm.setData('password', e.target.value)}
                                placeholder="Minimal 6 karakter"
                                className="w-full pl-3 pr-10 py-2 rounded-lg border border-slate-300 text-sm"
                            />
                            <button
                                type="button"
                                onClick={() => setShowResetPass((v) => !v)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                                tabIndex={-1}
                            >
                                {showResetPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                        {resetForm.errors.password && (
                            <p className="text-xs text-rose-600 mt-1">{resetForm.errors.password}</p>
                        )}
                    </div>
                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setResetModal(false)}
                            className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={resetForm.processing}
                            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium"
                        >
                            Reset Password
                        </button>
                    </div>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
