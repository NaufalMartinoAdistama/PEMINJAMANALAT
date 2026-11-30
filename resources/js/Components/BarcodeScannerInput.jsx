import { useEffect, useId, useRef, useState } from 'react';
import { Camera, CheckCircle2, ScanBarcode, X } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { playBeep } from '../utils/audioBeep';

export default function BarcodeScannerInput({
    value = '',
    onChange,
    onScan,
    placeholder = 'Scan atau ketik kode barcode...',
    preventFormSubmit = false,
    autoFocus = false,
    scanButtonLabel = 'Mode Scan Barcode',
    className = '',
}) {
    const inputRef = useRef(null);
    const scannerRef = useRef(null);
    const readerId = useId().replace(/:/g, '_');

    const [cameraOpen, setCameraOpen] = useState(false);
    const [cameraError, setCameraError] = useState('');
    const [scannedBadge, setScannedBadge] = useState(false);

    useEffect(() => {
        if (autoFocus) {
            inputRef.current?.focus();
        }
    }, [autoFocus]);

    useEffect(() => {
        if (!cameraOpen) return;

        let isMounted = true;
        const html5QrCode = new Html5Qrcode(`qr-reader-${readerId}`);
        scannerRef.current = html5QrCode;

        html5QrCode
            .start(
                { facingMode: 'environment' },
                { fps: 10, qrbox: { width: 250, height: 120 } },
                (decodedText) => {
                    if (!isMounted) return;
                    playBeep(1400, 130);
                    setScannedBadge(true);
                    onChange?.(decodedText);
                    onScan?.(decodedText);
                    setCameraOpen(false);
                },
                () => {}
            )
            .catch(() => {
                if (isMounted) {
                    setCameraError('Kamera tidak tersedia atau izin kamera ditolak.');
                }
            });

        return () => {
            isMounted = false;
            if (scannerRef.current?.isScanning) {
                scannerRef.current.stop().catch(() => {});
            }
        };
    }, [cameraOpen, readerId]);

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            if (preventFormSubmit) {
                e.preventDefault();
                e.stopPropagation();
            }
            const trimmed = String(value || '').trim();
            if (trimmed) {
                playBeep(1400, 120);
                setScannedBadge(true);
                onScan?.(trimmed);
            }
        }
    };

    const focusScanner = () => {
        setScannedBadge(false);
        inputRef.current?.focus();
        inputRef.current?.select();
    };

    return (
        <div className={className}>
            <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-48">
                    <ScanBarcode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={value}
                        onChange={(e) => {
                            setScannedBadge(false);
                            onChange?.(e.target.value);
                        }}
                        onKeyDown={handleKeyDown}
                        placeholder={placeholder}
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                <button
                    type="button"
                    onClick={focusScanner}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium border border-slate-300 transition-colors"
                >
                    <ScanBarcode className="w-3.5 h-3.5" />
                    <span>{scanButtonLabel}</span>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        setCameraError('');
                        setCameraOpen((v) => !v);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-medium border border-indigo-200 transition-colors"
                >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{cameraOpen ? 'Tutup Kamera' : 'Scan Kamera'}</span>
                </button>
            </div>

            {scannedBadge && (
                <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Barcode Terbaca</span>
                </div>
            )}

            {cameraOpen && (
                <div className="mt-3 p-3 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-700">Arahkan Barcode ke Kamera</span>
                        <button
                            type="button"
                            onClick={() => setCameraOpen(false)}
                            className="p-1 rounded text-slate-400 hover:text-slate-600"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                    {cameraError ? (
                        <p className="text-xs text-rose-600 py-4 text-center">{cameraError}</p>
                    ) : (
                        <div id={`qr-reader-${readerId}`} className="w-full max-w-sm mx-auto overflow-hidden rounded-lg" />
                    )}
                </div>
            )}
        </div>
    );
}
