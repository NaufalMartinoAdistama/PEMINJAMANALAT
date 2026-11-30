import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, CreditCard, Nfc, Unlink } from 'lucide-react';
import { playBeep } from '../utils/audioBeep';

export default function RfidTapBox({
    mode = 'search', // 'login' | 'search' | 'register'
    value = '',
    onChange,
    onTap,
    onUnbind,
    shortcutF2 = false,
    autoFocus = false,
    label,
    placeholder = 'Tempelkan kartu RFID pada reader...',
    error = '',
    processing = false,
}) {
    const inputRef = useRef(null);
    const [justScanned, setJustScanned] = useState(false);

    useEffect(() => {
        if (autoFocus) {
            inputRef.current?.focus();
        }
    }, [autoFocus]);

    useEffect(() => {
        if (!shortcutF2) return;
        const onKeyDown = (e) => {
            if (e.key === 'F2') {
                e.preventDefault();
                inputRef.current?.focus();
                inputRef.current?.select();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [shortcutF2]);

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            // Pada mode register / search, cegah parent form ikut ter-submit otomatis
            e.preventDefault();
            e.stopPropagation();

            const uid = String(value || '').trim();
            if (uid) {
                playBeep(1600, 120);
                setJustScanned(true);
                onTap?.(uid);
            }
        }
    };

    const focusInput = () => {
        setJustScanned(false);
        inputRef.current?.focus();
        inputRef.current?.select();
    };

    if (mode === 'login') {
        return (
            <div className="space-y-4">
                <div
                    onClick={focusInput}
                    className="cursor-pointer rounded-2xl border-2 border-dashed border-[#B6DFC7] bg-[#E8F3EC]/70 hover:bg-[#E8F3EC] p-6 text-center transition-colors"
                >
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#176B45] text-white shadow-md mb-3 animate-pulse">
                        <Nfc className="w-8 h-8" />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                        Tap Kartu RFID Anda pada Reader
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                        Pastikan kursor aktif di kolom di bawah ini lalu tempelkan kartu
                    </p>
                </div>

                <div>
                    <input
                        ref={inputRef}
                        type="text"
                        value={value}
                        onChange={(e) => onChange?.(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={placeholder}
                        disabled={processing}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-mono text-center focus:outline-none focus:ring-2 focus:ring-[#176B45]"
                    />
                    {error && <p className="mt-1.5 text-xs text-rose-600 text-center">{error}</p>}
                </div>
            </div>
        );
    }

    if (mode === 'register') {
        const hasCard = Boolean(value && String(value).trim() !== '');
        return (
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-[#176B45]" />
                        <span className="text-sm font-semibold text-slate-800">
                            {label || 'Registrasi Kartu RFID (Opsional)'}
                        </span>
                    </div>

                    {hasCard ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Kartu Terdaftar (UID: {value})
                        </span>
                    ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-200 text-slate-600">
                            Belum Ada Kartu
                        </span>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <input
                        ref={inputRef}
                        type="text"
                        value={value || ''}
                        onChange={(e) => {
                            setJustScanned(false);
                            onChange?.(e.target.value);
                        }}
                        onKeyDown={handleKeyDown}
                        placeholder="Ketik UID atau klik 'Tap Kartu untuk Scan'..."
                        className="flex-1 min-w-44 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#176B45]"
                    />
                    <button
                        type="button"
                        onClick={focusInput}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white text-xs font-medium"
                    >
                        <Nfc className="w-3.5 h-3.5" />
                        <span>Tap Kartu untuk Scan</span>
                    </button>
                    {hasCard && onUnbind && (
                        <button
                            type="button"
                            onClick={onUnbind}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-medium"
                        >
                            <Unlink className="w-3.5 h-3.5" />
                            <span>Lepas Kartu</span>
                        </button>
                    )}
                </div>

                {justScanned && (
                    <p className="text-xs text-emerald-700 font-medium">
                        UID kartu berhasil ditangkap! Lanjutkan mengisi data lain lalu klik Simpan.
                    </p>
                )}
                {error && <p className="text-xs text-rose-600">{error}</p>}
            </div>
        );
    }

    // Default: 'search' mode for Petugas
    return (
        <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-52">
                <Nfc className="w-4 h-4 text-[#176B45] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                    ref={inputRef}
                    type="text"
                    value={value}
                    onChange={(e) => onChange?.(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder}
                    className="w-full pl-9 pr-14 py-2 rounded-lg border border-[#B6DFC7] bg-[#E8F3EC]/40 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#176B45]"
                />
                {shortcutF2 && (
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 font-mono text-[10px] font-semibold">
                        F2
                    </span>
                )}
            </div>
            <button
                type="button"
                onClick={() => {
                    const uid = String(value || '').trim();
                    if (uid) {
                        onTap?.(uid);
                    } else {
                        focusInput();
                    }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white text-xs font-medium"
            >
                <Nfc className="w-3.5 h-3.5" />
                <span>Cek RFID</span>
            </button>
        </div>
    );
}
