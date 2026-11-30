import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Building2, Copy, Eye, EyeOff, GraduationCap, Image as ImageIcon, Pencil, Plus, RotateCcw, Save, Sliders, Trash2 } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Modal from '../../Components/Modal';
import StatusBadge from '../../Components/StatusBadge';

export default function Pengaturan({ pengaturan, kelasList }) {
    const [activeTab, setActiveTab] = useState('identitas'); // 'identitas' | 'kelas' | 'aturan'
    const [logoPreview, setLogoPreview] = useState(pengaturan?.logo_url || null);
    const [showApiKey, setShowApiKey] = useState(false);
    const [copiedCb, setCopiedCb] = useState(false);

    const { data, setData, processing, errors } = useForm({
        nama_aplikasi: pengaturan?.nama_aplikasi || 'SIM-LAB RPL',
        subjudul_aplikasi: pengaturan?.subjudul_aplikasi || '',
        nama_instansi: pengaturan?.nama_instansi || '',
        alamat_instansi: pengaturan?.alamat_instansi || '',
        telp_instansi: pengaturan?.telp_instansi || '',
        nama_kepala_lab: pengaturan?.nama_kepala_lab || '',
        nip_kepala_lab: pengaturan?.nip_kepala_lab || '',
        logo: null,
        tarif_denda_per_hari: pengaturan?.tarif_denda_per_hari ?? 2000,
        tarif_denda_rusak_ringan: pengaturan?.tarif_denda_rusak_ringan ?? 25000,
        tarif_denda_rusak_berat: pengaturan?.tarif_denda_rusak_berat ?? 100000,
        maks_pinjam_aktif: pengaturan?.maks_pinjam_aktif ?? 3,
        default_durasi_hari: pengaturan?.default_durasi_hari ?? 3,
        duitku_merchant_code: pengaturan?.duitku_merchant_code || 'DS38804',
        duitku_api_key: pengaturan?.duitku_api_key || '58a838733e954e29d100fcc9a4a898cd',
        duitku_sandbox_mode: Boolean(pengaturan?.duitku_sandbox_mode ?? true),
    });

    // Modal Kelas
    const [kelasModal, setKelasModal] = useState(false);
    const [editingKelas, setEditingKelas] = useState(null);
    const kelasForm = useForm({
        nama_kelas: '',
        tingkat: 'XII',
        status: 'aktif',
    });

    const handleLogoChange = (e) => {
        const file = e.target.files?.[0] || null;
        setData('logo', file);
        if (file) {
            setLogoPreview(URL.createObjectURL(file));
        }
    };

    const submitPengaturan = (e) => {
        e.preventDefault();
        router.post('/admin/pengaturan', data, {
            forceFormData: true,
        });
    };

    const handleResetLogo = () => {
        if (confirm('Hapus logo aplikasi dan kembalikan ke ikon default?')) {
            router.delete('/admin/pengaturan/logo', {
                onSuccess: () => setLogoPreview(null),
            });
        }
    };

    const openCreateKelas = () => {
        kelasForm.reset();
        kelasForm.clearErrors();
        setEditingKelas(null);
        setKelasModal(true);
    };

    const openEditKelas = (k) => {
        kelasForm.clearErrors();
        setEditingKelas(k);
        kelasForm.setData({
            nama_kelas: k.nama_kelas,
            tingkat: k.tingkat,
            status: k.status,
        });
        setKelasModal(true);
    };

    const submitKelas = (e) => {
        e.preventDefault();
        if (editingKelas) {
            kelasForm.put(`/admin/pengaturan/kelas/${editingKelas.id_kelas}`, {
                onSuccess: () => setKelasModal(false),
            });
        } else {
            kelasForm.post('/admin/pengaturan/kelas', {
                onSuccess: () => setKelasModal(false),
            });
        }
    };

    const deleteKelas = (k) => {
        if (confirm(`Hapus kelas "${k.nama_kelas}"?`)) {
            router.delete(`/admin/pengaturan/kelas/${k.id_kelas}`);
        }
    };

    return (
        <AuthenticatedLayout title="Pengaturan Sistem">
            <Head title="Pengaturan Sistem" />

            {/* Tabs Navigation */}
            <div className="bg-white rounded-2xl border border-[#E6EAE7] p-2 mb-5 flex flex-wrap gap-2">
                {[
                    { id: 'identitas', label: 'Identitas & Logo Aplikasi', icon: Building2 },
                    { id: 'kelas', label: 'Manajemen Data Kelas', icon: GraduationCap },
                    { id: 'aturan', label: 'Aturan Peminjaman & Pembayaran', icon: Sliders },
                ].map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                                active
                                    ? 'bg-[#176B45] text-white shadow-2xs'
                                    : 'text-[#6B7670] hover:bg-[#F7F8F7] hover:text-[#111814]'
                            }`}
                        >
                            <Icon className="w-4 h-4" />
                            <span>{tab.label}</span>
                        </button>
                    );
                })}
            </div>

            {activeTab === 'identitas' && (
                <form onSubmit={submitPengaturan} className="bg-white rounded-2xl border border-[#E6EAE7] p-6 shadow-2xs space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className="block text-sm font-medium text-[#111814] mb-1">Nama Aplikasi</label>
                            <input
                                type="text"
                                value={data.nama_aplikasi}
                                onChange={(e) => setData('nama_aplikasi', e.target.value)}
                                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                            />
                            {errors.nama_aplikasi && <p className="text-xs text-rose-600 mt-1">{errors.nama_aplikasi}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#111814] mb-1">Subjudul Aplikasi</label>
                            <input
                                type="text"
                                value={data.subjudul_aplikasi}
                                onChange={(e) => setData('subjudul_aplikasi', e.target.value)}
                                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                            />
                        </div>
                    </div>

                    {/* Upload Logo + Live Preview */}
                    <div className="p-4 rounded-xl bg-[#F7F8F7] border border-[#E6EAE7] flex flex-col sm:flex-row items-center gap-4">
                        {logoPreview ? (
                            <img
                                src={logoPreview}
                                alt="Logo Preview"
                                className="w-20 h-20 rounded-2xl object-contain bg-white border border-[#DCE0DD] p-1.5 shrink-0"
                            />
                        ) : (
                            <div className="w-20 h-20 rounded-2xl bg-white border border-[#DCE0DD] flex items-center justify-center text-[#8B958F] shrink-0">
                                <ImageIcon className="w-7 h-7" />
                            </div>
                        )}
                        <div className="flex-1 w-full space-y-2">
                            <label className="block text-sm font-semibold text-[#111814]">
                                Logo Aplikasi / Instansi (JPG, PNG, SVG, WebP maks. 2MB)
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/svg+xml,image/webp"
                                    onChange={handleLogoChange}
                                    className="flex-1 text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#176B45] file:text-white hover:file:bg-[#135336]"
                                />
                                {logoPreview && (
                                    <button
                                        type="button"
                                        onClick={handleResetLogo}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-medium"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        <span>Reset Logo</span>
                                    </button>
                                )}
                            </div>
                            {errors.logo && <p className="text-xs text-rose-600">{errors.logo}</p>}
                        </div>
                    </div>

                    <div className="pt-2 border-t border-[#E6EAE7] space-y-4">
                        <h3 className="text-sm font-bold text-[#111814]">Data Instansi & Kop Surat</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-[#111814] mb-1">Nama Sekolah / Instansi</label>
                                <input
                                    type="text"
                                    value={data.nama_instansi}
                                    onChange={(e) => setData('nama_instansi', e.target.value)}
                                    className="w-full px-3.5 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[#111814] mb-1">No. Telepon Instansi</label>
                                <input
                                    type="text"
                                    value={data.telp_instansi}
                                    onChange={(e) => setData('telp_instansi', e.target.value)}
                                    className="w-full px-3.5 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-[#111814] mb-1">Alamat Lengkap Instansi</label>
                            <textarea
                                rows="2"
                                value={data.alamat_instansi}
                                onChange={(e) => setData('alamat_instansi', e.target.value)}
                                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-[#111814] mb-1">Nama Kepala Laboratorium</label>
                                <input
                                    type="text"
                                    value={data.nama_kepala_lab}
                                    onChange={(e) => setData('nama_kepala_lab', e.target.value)}
                                    className="w-full px-3.5 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[#111814] mb-1">NIP Kepala Lab</label>
                                <input
                                    type="text"
                                    value={data.nip_kepala_lab}
                                    onChange={(e) => setData('nip_kepala_lab', e.target.value)}
                                    className="w-full px-3.5 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end pt-2">
                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#176B45] hover:bg-[#135336] text-white text-sm font-semibold"
                        >
                            <Save className="w-4 h-4" />
                            <span>Simpan Identitas</span>
                        </button>
                    </div>
                </form>
            )}

            {activeTab === 'kelas' && (
                <div className="bg-white rounded-2xl border border-[#E6EAE7] shadow-2xs overflow-hidden">
                    <div className="px-6 py-4 border-b border-[#E6EAE7] flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-bold text-[#111814]">Master Data Kelas</h3>
                            <p className="text-xs text-[#7D8781]">Otomatis tampil pada Registrasi Siswa, Form User, dan Filter Laporan</p>
                        </div>
                        <button
                            type="button"
                            onClick={openCreateKelas}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#176B45] hover:bg-[#135336] text-white text-xs font-semibold"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Tambah Kelas</span>
                        </button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-[#F2F5F3] text-[#176B45] text-xs uppercase">
                                <tr>
                                    <th className="px-6 py-3">Nama Kelas</th>
                                    <th className="px-6 py-3">Tingkat</th>
                                    <th className="px-6 py-3">Status</th>
                                    <th className="px-6 py-3 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EF]">
                                {kelasList.map((k) => (
                                    <tr key={k.id_kelas} className="hover:bg-[#F7F8F7]">
                                        <td className="px-6 py-3 font-semibold text-[#111814]">{k.nama_kelas}</td>
                                        <td className="px-6 py-3 text-[#4E5A53]">{k.tingkat}</td>
                                        <td className="px-6 py-3"><StatusBadge value={k.status} /></td>
                                        <td className="px-6 py-3 text-right">
                                            <div className="inline-flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditKelas(k)}
                                                    className="p-1.5 rounded-lg text-slate-600 hover:text-[#176B45] hover:bg-[#E8F3EC]"
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => deleteKelas(k)}
                                                    className="p-1.5 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === 'aturan' && (
                <form onSubmit={submitPengaturan} className="bg-white rounded-2xl border border-[#E6EAE7] p-6 shadow-2xs space-y-6 max-w-3xl">
                    <div className="space-y-4">
                        <h3 className="text-sm font-bold text-[#111814]">Tarif Denda Dinamis & Aturan Peminjaman</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-[#111814] mb-1">
                                    Denda Terlambat (Rp/hari/unit)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={data.tarif_denda_per_hari}
                                    onChange={(e) => setData('tarif_denda_per_hari', e.target.value)}
                                    className="w-full px-3.5 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#111814] mb-1">
                                    Denda Rusak Ringan (Rp/unit)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={data.tarif_denda_rusak_ringan}
                                    onChange={(e) => setData('tarif_denda_rusak_ringan', e.target.value)}
                                    className="w-full px-3.5 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#111814] mb-1">
                                    Denda Rusak Berat (Rp/unit)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={data.tarif_denda_rusak_berat}
                                    onChange={(e) => setData('tarif_denda_rusak_berat', e.target.value)}
                                    className="w-full px-3.5 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-[#111814] mb-1">
                                    Batas Maksimal Peminjaman Aktif per Siswa
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    max="20"
                                    value={data.maks_pinjam_aktif}
                                    onChange={(e) => setData('maks_pinjam_aktif', e.target.value)}
                                    className="w-full px-3.5 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#111814] mb-1">
                                    Default Lama Hari Peminjaman
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    max="30"
                                    value={data.default_durasi_hari}
                                    onChange={(e) => setData('default_durasi_hari', e.target.value)}
                                    className="w-full px-3.5 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="pt-5 border-t border-[#E6EAE7] space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h3 className="text-sm font-bold text-[#111814]">Pengaturan API Duitku Payment Gateway</h3>
                                <p className="text-xs text-[#7D8781]">Untuk pembayaran denda online via QRIS & Virtual Account</p>
                            </div>
                            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer px-3 py-1.5 rounded-full bg-[#E8F3EC] text-[#135336]">
                                <input
                                    type="checkbox"
                                    checked={data.duitku_sandbox_mode}
                                    onChange={(e) => setData('duitku_sandbox_mode', e.target.checked)}
                                    className="rounded border-[#DCE0DD] text-[#176B45] focus:ring-[#176B45]"
                                />
                                <span>{data.duitku_sandbox_mode ? 'Mode Sandbox Aktif' : 'Mode Production'}</span>
                            </label>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-[#111814] mb-1">Merchant Code</label>
                                <input
                                    type="text"
                                    value={data.duitku_merchant_code}
                                    onChange={(e) => setData('duitku_merchant_code', e.target.value)}
                                    className="w-full px-3.5 py-2 rounded-xl border border-[#DCE0DD] text-sm font-mono"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#111814] mb-1">API Key</label>
                                <div className="relative">
                                    <input
                                        type={showApiKey ? 'text' : 'password'}
                                        value={data.duitku_api_key}
                                        onChange={(e) => setData('duitku_api_key', e.target.value)}
                                        className="w-full pl-3.5 pr-10 py-2 rounded-xl border border-[#DCE0DD] text-sm font-mono"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowApiKey((v) => !v)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7670] hover:text-[#111814]"
                                    >
                                        {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-[#F7F8F7] border border-[#E6EAE7] flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div>
                                <span className="font-semibold text-[#111814]">Callback URL Duitku: </span>
                                <code className="font-mono text-[#176B45]">
                                    {typeof window !== 'undefined' ? `${window.location.origin}/api/duitku/callback` : '/api/duitku/callback'}
                                </code>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    navigator.clipboard?.writeText(`${window.location.origin}/api/duitku/callback`);
                                    setCopiedCb(true);
                                    setTimeout(() => setCopiedCb(false), 2000);
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#DCE0DD] hover:bg-[#E8F3EC] text-[#135336] font-semibold"
                            >
                                <Copy className="w-3.5 h-3.5" />
                                <span>{copiedCb ? 'Tersalin!' : 'Copy URL'}</span>
                            </button>
                        </div>
                    </div>

                    <div className="flex justify-end pt-2">
                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#176B45] hover:bg-[#135336] text-white text-sm font-semibold"
                        >
                            <Save className="w-4 h-4" />
                            <span>Simpan Aturan & Pembayaran</span>
                        </button>
                    </div>
                </form>
            )}

            <Modal
                open={kelasModal}
                onClose={() => setKelasModal(false)}
                title={editingKelas ? 'Edit Data Kelas' : 'Tambah Kelas Baru'}
                maxWidth="max-w-md"
            >
                <form onSubmit={submitKelas} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-[#111814] mb-1">Nama Kelas</label>
                        <input
                            type="text"
                            value={kelasForm.data.nama_kelas}
                            onChange={(e) => kelasForm.setData('nama_kelas', e.target.value)}
                            placeholder="Contoh: XII RPL 1"
                            className="w-full px-3 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                        />
                        {kelasForm.errors.nama_kelas && (
                            <p className="text-xs text-rose-600 mt-1">{kelasForm.errors.nama_kelas}</p>
                        )}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-[#111814] mb-1">Tingkat</label>
                            <select
                                value={kelasForm.data.tingkat}
                                onChange={(e) => kelasForm.setData('tingkat', e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-[#DCE0DD] text-sm bg-white"
                            >
                                <option value="X">X</option>
                                <option value="XI">XI</option>
                                <option value="XII">XII</option>
                                <option value="Lainnya">Lainnya</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#111814] mb-1">Status</label>
                            <select
                                value={kelasForm.data.status}
                                onChange={(e) => kelasForm.setData('status', e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-[#DCE0DD] text-sm bg-white"
                            >
                                <option value="aktif">Aktif</option>
                                <option value="nonaktif">Nonaktif</option>
                            </select>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setKelasModal(false)}
                            className="px-4 py-2 rounded-full border border-[#DCE0DD] text-sm"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={kelasForm.processing}
                            className="px-4 py-2 rounded-full bg-[#176B45] hover:bg-[#135336] text-white text-sm font-semibold"
                        >
                            Simpan
                        </button>
                    </div>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
