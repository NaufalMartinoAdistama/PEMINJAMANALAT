import { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Cpu, Eye, EyeOff, KeyRound, Lock, LogIn, Nfc, User } from 'lucide-react';
import RfidTapBox from '../../Components/RfidTapBox';

export default function Login() {
    const { app_settings } = usePage().props;
    const [mode, setMode] = useState('rfid');
    const [rfidUid, setRfidUid] = useState('');
    const [rfidProcessing, setRfidProcessing] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        username: '',
        password: '',
        remember: false,
    });

    const handleManualSubmit = (e) => {
        e.preventDefault();
        post('/login');
    };

    const handleRfidTap = (uid) => {
        setRfidProcessing(true);
        router.post(
            '/login/rfid',
            { rfid_uid: uid },
            {
                onFinish: () => {
                    setRfidProcessing(false);
                    setRfidUid('');
                },
            }
        );
    };

    const fillDemo = (username, password) => {
        setMode('manual');
        setData({ username, password, remember: false });
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#0B2E1E] via-[#135336] to-[#238A5B] flex items-center justify-center p-4">
            <Head title="Login" />

            <div className="w-full max-w-md space-y-3">
                <div className="flex justify-start">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-medium backdrop-blur-xs transition-colors"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Kembali ke Halaman Utama</span>
                    </Link>
                </div>
                <div className="bg-white rounded-3xl shadow-2xl border border-white/25 overflow-hidden">
                    <div className="px-8 pt-8 pb-6 bg-[#135336] text-white text-center">
                        {app_settings?.logo_url ? (
                            <img
                                src={app_settings.logo_url}
                                alt="Logo"
                                className="w-14 h-14 rounded-2xl object-contain bg-white p-1.5 shadow-md mx-auto mb-4"
                            />
                        ) : (
                            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-white text-[#135336] shadow-md mb-4">
                                <Cpu className="w-6 h-6" />
                            </div>
                        )}
                        <h1 className="text-xl font-bold tracking-tight">
                            {app_settings?.nama_aplikasi || 'SIM-LAB RPL'}
                        </h1>
                        <p className="mt-1 text-xs text-white/80">
                            {app_settings?.nama_instansi || 'Laboratorium RPL'} • Login RFID atau Username
                        </p>
                    </div>

                    {/* Dual-Mode Tabs */}
                    <div className="grid grid-cols-2 border-b border-[#E6EAE7] bg-[#F7F8F7]">
                        <button
                            type="button"
                            onClick={() => setMode('rfid')}
                            className={`flex items-center justify-center gap-2 py-3.5 text-xs font-semibold border-b-2 transition-colors ${
                                mode === 'rfid'
                                    ? 'border-[#176B45] text-[#135336] bg-white'
                                    : 'border-transparent text-[#6B7670] hover:text-[#135336]'
                            }`}
                        >
                            <Nfc className="w-4 h-4" />
                            <span>Kartu RFID</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode('manual')}
                            className={`flex items-center justify-center gap-2 py-3.5 text-xs font-semibold border-b-2 transition-colors ${
                                mode === 'manual'
                                    ? 'border-[#176B45] text-[#135336] bg-white'
                                    : 'border-transparent text-[#6B7670] hover:text-[#135336]'
                            }`}
                        >
                            <KeyRound className="w-4 h-4" />
                            <span>Username & Password</span>
                        </button>
                    </div>

                    {mode === 'rfid' ? (
                        <div className="p-8 space-y-4">
                            <RfidTapBox
                                mode="login"
                                value={rfidUid}
                                onChange={setRfidUid}
                                onTap={handleRfidTap}
                                autoFocus={true}
                                processing={rfidProcessing}
                                error={errors.rfid_uid}
                            />
                            <button
                                type="button"
                                disabled={rfidProcessing || !rfidUid.trim()}
                                onClick={() => handleRfidTap(rfidUid.trim())}
                                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#176B45] hover:bg-[#135336] disabled:opacity-50 text-white font-medium text-sm shadow-sm transition-colors"
                            >
                                <Nfc className="w-4 h-4" />
                                <span>{rfidProcessing ? 'Memverifikasi Kartu...' : 'Masuk dengan Kartu RFID'}</span>
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleManualSubmit} className="p-8 space-y-5">
                            <div>
                                <label className="block text-sm font-medium text-[#111814] mb-1.5">
                                    Username
                                </label>
                                <div className="relative">
                                    <User className="w-4 h-4 text-[#7D8781] absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="text"
                                        value={data.username}
                                        onChange={(e) => setData('username', e.target.value)}
                                        placeholder="Masukkan username"
                                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DCE0DD] text-sm focus:outline-none focus:ring-2 focus:ring-[#176B45]"
                                        autoFocus
                                    />
                                </div>
                                {errors.username && (
                                    <p className="mt-1.5 text-xs text-rose-600">{errors.username}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#111814] mb-1.5">
                                    Password
                                </label>
                                <div className="relative">
                                    <Lock className="w-4 h-4 text-[#7D8781] absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        placeholder="Masukkan password"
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
                                {errors.password && (
                                    <p className="mt-1.5 text-xs text-rose-600">{errors.password}</p>
                                )}
                            </div>

                            <label className="flex items-center gap-2 text-xs text-[#6B7670] cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(e) => setData('remember', e.target.checked)}
                                    className="rounded border-[#DCE0DD] text-[#176B45] focus:ring-[#176B45]"
                                />
                                <span>Ingat sesi login saya</span>
                            </label>

                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#176B45] hover:bg-[#135336] disabled:opacity-60 text-white font-medium text-sm shadow-sm transition-colors"
                            >
                                <LogIn className="w-4 h-4" />
                                <span>{processing ? 'Memproses...' : 'Masuk ke Sistem'}</span>
                            </button>
                        </form>
                    )}

                    <div className="px-8 pb-6 pt-3 border-t border-[#E6EAE7] bg-[#F7F8F7] space-y-3">
                        <p className="text-center text-xs text-[#6B7670]">
                            Belum punya akun?{' '}
                            <Link href="/register" className="font-semibold text-[#176B45] hover:underline">
                                Daftar di sini
                            </Link>
                        </p>

                        <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7D8781] mb-2">
                                Akun Uji Coba Manual
                            </p>
                            <div className="grid grid-cols-3 gap-2">
                                <button
                                    type="button"
                                    onClick={() => fillDemo('admin', 'admin123')}
                                    className="px-2.5 py-1.5 rounded-full border border-[#DCE0DD] bg-white hover:bg-[#E8F3EC] text-xs font-medium text-[#135336]"
                                >
                                    Admin
                                </button>
                                <button
                                    type="button"
                                    onClick={() => fillDemo('petugas1', 'petugas123')}
                                    className="px-2.5 py-1.5 rounded-full border border-[#DCE0DD] bg-white hover:bg-[#E8F3EC] text-xs font-medium text-[#135336]"
                                >
                                    Petugas
                                </button>
                                <button
                                    type="button"
                                    onClick={() => fillDemo('siswa1', 'siswa123')}
                                    className="px-2.5 py-1.5 rounded-full border border-[#DCE0DD] bg-white hover:bg-[#E8F3EC] text-xs font-medium text-[#135336]"
                                >
                                    Peminjam
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
