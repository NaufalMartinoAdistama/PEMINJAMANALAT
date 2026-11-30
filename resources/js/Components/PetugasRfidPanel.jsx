import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { CreditCard, Nfc, UserCheck, X } from 'lucide-react';
import Modal from './Modal';
import RfidTapBox from './RfidTapBox';

export default function PetugasRfidPanel({ peminjamList = [], onSiswaFound, onResetFilter }) {
    const [rfidQuery, setRfidQuery] = useState('');
    const [siswaProfile, setSiswaProfile] = useState(null);
    const [rfidError, setRfidError] = useState('');
    const [loading, setLoading] = useState(false);

    const [bindModal, setBindModal] = useState(false);
    const bindForm = useForm({
        id_user: peminjamList[0]?.id_user || '',
        rfid_uid: '',
    });

    const formatRupiah = (val) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

    const handleTapSearch = async (uid) => {
        setLoading(true);
        setRfidError('');
        try {
            const res = await fetch(`/petugas/cari-siswa-rfid/${encodeURIComponent(uid)}`);
            const json = await res.json();
            if (!res.ok || !json.found) {
                setSiswaProfile(null);
                setRfidError(json.message || 'Kartu RFID tidak ditemukan.');
                onResetFilter?.();
            } else {
                setSiswaProfile(json.siswa);
                onSiswaFound?.(json.siswa);
            }
        } catch {
            setRfidError('Gagal menghubungi server saat mencari kartu RFID.');
        } finally {
            setLoading(false);
        }
    };

    const clearProfile = () => {
        setSiswaProfile(null);
        setRfidQuery('');
        setRfidError('');
        onResetFilter?.();
    };

    const openBindModal = () => {
        bindForm.reset();
        bindForm.setData({
            id_user: peminjamList[0]?.id_user || '',
            rfid_uid: '',
        });
        setBindModal(true);
    };

    const submitBind = (e) => {
        e.preventDefault();
        if (!bindForm.data.id_user) return;
        bindForm.patch(`/petugas/users/${bindForm.data.id_user}/bind-rfid`, {
            onSuccess: () => setBindModal(false),
        });
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200 p-4 mb-5 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                        Pencarian Cepat Siswa via Kartu RFID (Tekan F2 untuk Fokus)
                    </p>
                    <RfidTapBox
                        mode="search"
                        value={rfidQuery}
                        onChange={setRfidQuery}
                        onTap={handleTapSearch}
                        shortcutF2={true}
                        placeholder="Tap kartu RFID siswa untuk filter & cek profil..."
                    />
                </div>

                <div className="flex items-end">
                    <button
                        type="button"
                        onClick={openBindModal}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold"
                    >
                        <CreditCard className="w-4 h-4" />
                        <span>Daftarkan Kartu RFID Cepat</span>
                    </button>
                </div>
            </div>

            {loading && <p className="text-xs text-[#176B45]">Mencari data siswa...</p>}
            {rfidError && <p className="text-xs text-rose-600 font-medium">{rfidError}</p>}

            {siswaProfile && (
                <div className="p-4 rounded-xl bg-[#E8F3EC]/70 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-[#176B45] text-white">
                            <UserCheck className="w-5 h-5" />
                        </div>
                        <div className="text-xs space-y-0.5">
                            <p className="text-sm font-bold text-slate-900">
                                {siswaProfile.nama_lengkap}{' '}
                                <span className="font-mono font-normal text-slate-500">(@{siswaProfile.username})</span>
                            </p>
                            <p className="text-slate-600">
                                NIS: <strong>{siswaProfile.nis_nip || '-'}</strong> • Kelas: <strong>{siswaProfile.kelas || '-'}</strong> • Telp: <strong>{siswaProfile.no_telp || '-'}</strong>
                            </p>
                            <div className="flex flex-wrap gap-3 pt-1">
                                <span className="px-2 py-0.5 rounded bg-white border border-blue-200 text-blue-800 font-semibold">
                                    Kuota Pinjaman Aktif: {siswaProfile.kuota_aktif} / 3
                                </span>
                                <span className="px-2 py-0.5 rounded bg-white border border-amber-200 text-amber-800 font-semibold">
                                    Total Riwayat Denda: {formatRupiah(siswaProfile.total_denda)}
                                </span>
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={clearProfile}
                        className="inline-flex items-center gap-1 self-start sm:self-center px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                        <X className="w-3.5 h-3.5" />
                        <span>Reset Filter</span>
                    </button>
                </div>
            )}

            {/* Modal Daftarkan Kartu RFID Cepat */}
            <Modal
                open={bindModal}
                onClose={() => setBindModal(false)}
                title="Daftarkan Kartu RFID Siswa"
                maxWidth="max-w-md"
            >
                <form onSubmit={submitBind} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Pilih Siswa / Peminjam</label>
                        <select
                            value={bindForm.data.id_user}
                            onChange={(e) => bindForm.setData('id_user', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                        >
                            {peminjamList.map((p) => (
                                <option key={p.id_user} value={p.id_user}>
                                    {p.nama_lengkap} (@{p.username}) {p.rfid_uid ? `[UID: ${p.rfid_uid}]` : '[Belum ada kartu]'}
                                </option>
                            ))}
                        </select>
                    </div>

                    <RfidTapBox
                        mode="register"
                        label="Tap Kartu RFID Baru"
                        value={bindForm.data.rfid_uid}
                        onChange={(val) => bindForm.setData('rfid_uid', val)}
                        onTap={(uid) => bindForm.setData('rfid_uid', uid)}
                        error={bindForm.errors.rfid_uid}
                    />

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setBindModal(false)}
                            className="px-4 py-2 rounded-lg border border-slate-300 text-sm"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={bindForm.processing || !bindForm.data.rfid_uid}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#176B45] hover:bg-[#135336] disabled:opacity-50 text-white text-sm font-medium"
                        >
                            <Nfc className="w-4 h-4" />
                            <span>{bindForm.processing ? 'Menyimpan...' : 'Aktifkan Kartu'}</span>
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
