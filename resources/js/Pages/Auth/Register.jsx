import { useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { Cpu, Eye, EyeOff, Lock, Phone, User, UserPlus } from 'lucide-react';
import RfidTapBox from '../../Components/RfidTapBox';

export default function Register({ kelasList = [] }) {
    const { app_settings } = usePage().props;
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const { data, setData, post, processing, errors } = useForm({
        nama_lengkap: '',
        nis_nip: '',
        kelas: kelasList[0]?.nama_kelas || '',
        jurusan: 'Rekayasa Perangkat Lunak',
        jenis_kelamin: 'L',
        username: '',
        no_telp: '',
        alamat: '',
        password: '',
        password_confirmation: '',
        rfid_uid: '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/register');
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#0B2E1E] via-[#135336] to-[#238A5B] flex items-center justify-center p-4 py-8">
            <Head title="Registrasi Akun Peminjam" />

            <div className="w-full max-w-2xl">
                <div className="bg-white rounded-3xl shadow-2xl border border-white/25 overflow-hidden">
                    <div className="px-8 pt-7 pb-5 bg-[#135336] text-white text-center">
                        {app_settings?.logo_url ? (
                            <img
                                src={app_settings.logo_url}
                                alt="Logo"
                                className="w-12 h-12 rounded-2xl object-contain bg-white p-1 shadow-md mx-auto mb-3"
                            />
                        ) : (
                            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-white text-[#135336] shadow-md mb-3">
                                <Cpu className="w-6 h-6" />
                            </div>
                        )}
                        <h1 className="text-xl font-bold tracking-tight">
                            Daftar Akun Peminjam — {app_settings?.nama_aplikasi || 'SIM-LAB RPL'}
                        </h1>
                        <p className="mt-1 text-xs text-white/80">
                            {app_settings?.nama_instansi || 'Laboratorium RPL'} • Lengkapi biodata siswa untuk mulai meminjam
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-[#111814] mb-1">
                                    Nama Lengkap <span className="text-rose-500">*</span>
                                </label>
                                <div className="relative">
                                    <User className="w-4 h-4 text-[#7D8781] absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="text"
                                        value={data.nama_lengkap}
                                        onChange={(e) => setData('nama_lengkap', e.target.value)}
                                        placeholder="Contoh: Siti Aminah"
                                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DCE0DD] text-sm focus:outline-none focus:ring-2 focus:ring-[#176B45]"
                                        autoFocus
                                    />
                                </div>
                                {errors.nama_lengkap && <p className="mt-1 text-xs text-rose-600">{errors.nama_lengkap}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#111814] mb-1">NIS / NIP</label>
                                <input
                                    type="text"
                                    value={data.nis_nip}
                                    onChange={(e) => setData('nis_nip', e.target.value)}
                                    placeholder="Nomor Induk Siswa"
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE0DD] text-sm focus:outline-none focus:ring-2 focus:ring-[#176B45]"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-[#111814] mb-1">Kelas</label>
                                <select
                                    value={data.kelas}
                                    onChange={(e) => setData('kelas', e.target.value)}
                                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE0DD] text-sm bg-white"
                                >
                                    <option value="">-- Pilih Kelas --</option>
                                    {kelasList.map((k) => (
                                        <option key={k.id_kelas} value={k.nama_kelas}>
                                            {k.nama_kelas}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[#111814] mb-1">Jurusan</label>
                                <input
                                    type="text"
                                    value={data.jurusan}
                                    onChange={(e) => setData('jurusan', e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE0DD] text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[#111814] mb-1">Jenis Kelamin</label>
                                <select
                                    value={data.jenis_kelamin}
                                    onChange={(e) => setData('jenis_kelamin', e.target.value)}
                                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE0DD] text-sm bg-white"
                                >
                                    <option value="L">Laki-laki (L)</option>
                                    <option value="P">Perempuan (P)</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-[#111814] mb-1">
                                    Username <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={data.username}
                                    onChange={(e) => setData('username', e.target.value)}
                                    placeholder="Username unik"
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE0DD] text-sm focus:outline-none focus:ring-2 focus:ring-[#176B45]"
                                />
                                {errors.username && <p className="mt-1 text-xs text-rose-600">{errors.username}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#111814] mb-1">No. Telepon</label>
                                <div className="relative">
                                    <Phone className="w-4 h-4 text-[#7D8781] absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="text"
                                        value={data.no_telp}
                                        onChange={(e) => setData('no_telp', e.target.value)}
                                        placeholder="08xxxxxxxxxx"
                                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DCE0DD] text-sm focus:outline-none focus:ring-2 focus:ring-[#176B45]"
                                    />
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-[#111814] mb-1">Alamat</label>
                            <textarea
                                rows="2"
                                value={data.alamat}
                                onChange={(e) => setData('alamat', e.target.value)}
                                placeholder="Alamat lengkap siswa"
                                className="w-full px-3.5 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-[#111814] mb-1">
                                    Password <span className="text-rose-500">*</span>
                                </label>
                                <div className="relative">
                                    <Lock className="w-4 h-4 text-[#7D8781] absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        placeholder="Min. 6 karakter"
                                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#DCE0DD] text-sm focus:outline-none focus:ring-2 focus:ring-[#176B45]"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((v) => !v)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7D8781] hover:text-[#111814]"
                                        tabIndex={-1}
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                                {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#111814] mb-1">
                                    Konfirmasi Password <span className="text-rose-500">*</span>
                                </label>
                                <div className="relative">
                                    <Lock className="w-4 h-4 text-[#7D8781] absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                        type={showConfirm ? 'text' : 'password'}
                                        value={data.password_confirmation}
                                        onChange={(e) => setData('password_confirmation', e.target.value)}
                                        placeholder="Ulangi password"
                                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#DCE0DD] text-sm focus:outline-none focus:ring-2 focus:ring-[#176B45]"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirm((v) => !v)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7D8781] hover:text-[#111814]"
                                        tabIndex={-1}
                                    >
                                        {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <RfidTapBox
                            mode="register"
                            label="Tautkan Kartu RFID (Opsional)"
                            value={data.rfid_uid}
                            onChange={(val) => setData('rfid_uid', val)}
                            onTap={(uid) => setData('rfid_uid', uid)}
                            onUnbind={() => setData('rfid_uid', '')}
                            error={errors.rfid_uid}
                        />

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#176B45] hover:bg-[#135336] disabled:opacity-60 text-white font-medium text-sm shadow-sm transition-colors"
                        >
                            <UserPlus className="w-4 h-4" />
                            <span>{processing ? 'Mendaftarkan...' : 'Daftar Sekarang'}</span>
                        </button>

                        <p className="text-center text-xs text-[#6B7670] pt-1">
                            Sudah punya akun?{' '}
                            <Link href="/login" className="font-semibold text-[#176B45] hover:underline">
                                Masuk di sini
                            </Link>
                        </p>
                    </form>
                </div>
            </div>
        </div>
    );
}
