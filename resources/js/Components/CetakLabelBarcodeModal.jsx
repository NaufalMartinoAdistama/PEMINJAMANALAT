import { useEffect, useRef, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { Cpu, FileText, Loader2, Printer, X } from 'lucide-react';
import Barcode from 'react-barcode';

export default function CetakLabelBarcodeModal({ open, onClose, alatList = [], initialAlat = null }) {
    const { app_settings } = usePage().props;
    const previewGridRef = useRef(null);

    const [selectedMap, setSelectedMap] = useState({});
    const [prefixId, setPrefixId] = useState('SMKPKPD1/2026/');
    const [autoNumbering, setAutoNumbering] = useState(true);
    const [showBarcode, setShowBarcode] = useState(true);
    const [panelColor, setPanelColor] = useState('#DC2626');
    const [downloadingPdf, setDownloadingPdf] = useState(false);

    useEffect(() => {
        if (!open) return;
        if (initialAlat) {
            setSelectedMap({
                [initialAlat.id_alat]: Math.max(1, Number(initialAlat.stok_tersedia ?? initialAlat.total_aset ?? 1)),
            });
        } else {
            const defaults = {};
            alatList.slice(0, 2).forEach((a) => {
                defaults[a.id_alat] = Math.max(1, Number(a.stok_tersedia ?? a.total_aset ?? 1));
            });
            setSelectedMap(defaults);
        }
    }, [open, initialAlat]);

    if (!open) return null;

    const toggleItem = (item) => {
        setSelectedMap((prev) => {
            const next = { ...prev };
            if (next[item.id_alat]) {
                delete next[item.id_alat];
            } else {
                next[item.id_alat] = Math.max(1, Number(item.stok_tersedia ?? item.total_aset ?? 1));
            }
            return next;
        });
    };

    const setQty = (id, qty) => {
        const val = Math.max(1, Math.min(100, Number(qty) || 1));
        setSelectedMap((prev) => ({ ...prev, [id]: val }));
    };

    const labelsToPrint = [];
    alatList.forEach((item) => {
        const count = selectedMap[item.id_alat] || 0;
        for (let i = 0; i < count; i++) {
            const unitNo = String(i + 1).padStart(2, '0');
            const uniqueId = autoNumbering
                ? `${prefixId}${item.kode_alat}/${unitNo}`
                : `${prefixId}${item.kode_alat}`;

            const baseCode = item.barcode || item.kode_alat;
            const scanCode = autoNumbering ? `${baseCode}-${unitNo}` : baseCode;

            labelsToPrint.push({
                ...item,
                copyIndex: i + 1,
                uniqueId,
                scanCode,
            });
        }
    });

    const svgToPngDataUri = (svgEl) =>
        new Promise((resolve) => {
            if (!svgEl) return resolve(null);
            const xml = new XMLSerializer().serializeToString(svgEl);
            const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(svgBlob);
            const img = new Image();
            img.onload = () => {
                const scale = 2;
                const canvas = document.createElement('canvas');
                canvas.width = (img.width || 160) * scale;
                canvas.height = (img.height || 40) * scale;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                URL.revokeObjectURL(url);
                resolve(canvas.toDataURL('image/png'));
            };
            img.onerror = () => {
                URL.revokeObjectURL(url);
                resolve(null);
            };
            img.src = url;
        });

    const handleDownloadPdf = async () => {
        if (labelsToPrint.length === 0 || downloadingPdf) return;
        setDownloadingPdf(true);

        try {
            const svgs = previewGridRef.current
                ? Array.from(previewGridRef.current.querySelectorAll('[data-barcode-wrap="1"] svg'))
                : [];

            const payloadLabels = await Promise.all(
                labelsToPrint.map(async (item, idx) => ({
                    nama_alat: item.nama_alat,
                    uniqueId: item.uniqueId,
                    scanCode: item.scanCode,
                    barcode_img: showBarcode ? await svgToPngDataUri(svgs[idx]) : null,
                }))
            );

            const response = await window.axios.post(
                '/admin/alat/label-pdf',
                {
                    labels: payloadLabels,
                    panel_color: panelColor,
                    show_barcode: showBarcode,
                },
                { responseType: 'blob' }
            );

            const blobUrl = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = 'Label_Barcode_Aset.pdf';
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(blobUrl);
        } catch (err) {
            alert('Gagal mengunduh PDF label barcode. Silakan coba lagi.');
        } finally {
            setDownloadingPdf(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-[#0B2217]/60 backdrop-blur-xs flex items-center justify-center p-4 print:static print:bg-white print:p-0 print:block">
            <style>{`
                @media print {
                    * {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    @page {
                        size: A4 portrait;
                        margin: 10mm;
                    }
                }
            `}</style>

            <div className="bg-white rounded-2xl max-w-5xl w-full p-6 shadow-2xl border border-[#E6EAE7] print:shadow-none print:border-0 print:max-w-none print:p-0">
                {/* Header Modal */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#E6EAE7] print:hidden">
                    <div>
                        <h3 className="text-base font-bold text-[#111814]">
                            Cetak Label Inventaris & Barcode Aset
                        </h3>
                        <p className="text-xs text-[#7D8781]">
                            Desain stiker 3 zona (Panel Logo | Nama Alat | ID Unik & Barcode Code-128) siap potong A4
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 rounded-lg border border-[#DCE0DD] text-[#6B7670] hover:bg-[#F7F8F7]"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Konfigurasi Cetak */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4 print:hidden">
                    {/* Daftar Pilihan Alat & Jumlah Salinan */}
                    <div className="lg:col-span-7 p-3.5 rounded-xl bg-[#F7F8F7] border border-[#E6EAE7] max-h-44 overflow-y-auto">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7670] mb-2">
                            Pilih Alat & Jumlah Salinan Stiker
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {alatList.map((item) => {
                                const checked = Boolean(selectedMap[item.id_alat]);
                                const svgToPngDataUri = (svgEl) =>
        new Promise((resolve) => {
            if (!svgEl) return resolve(null);
            const xml = new XMLSerializer().serializeToString(svgEl);
            const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(svgBlob);
            const img = new Image();
            img.onload = () => {
                const scale = 2;
                const canvas = document.createElement('canvas');
                canvas.width = (img.width || 160) * scale;
                canvas.height = (img.height || 40) * scale;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                URL.revokeObjectURL(url);
                resolve(canvas.toDataURL('image/png'));
            };
            img.onerror = () => {
                URL.revokeObjectURL(url);
                resolve(null);
            };
            img.src = url;
        });

    const handleDownloadPdf = async () => {
        if (labelsToPrint.length === 0 || downloadingPdf) return;
        setDownloadingPdf(true);

        try {
            const svgs = previewGridRef.current
                ? Array.from(previewGridRef.current.querySelectorAll('[data-barcode-wrap="1"] svg'))
                : [];

            const payloadLabels = await Promise.all(
                labelsToPrint.map(async (item, idx) => ({
                    nama_alat: item.nama_alat,
                    uniqueId: item.uniqueId,
                    scanCode: item.scanCode,
                    barcode_img: showBarcode ? await svgToPngDataUri(svgs[idx]) : null,
                }))
            );

            const response = await window.axios.post(
                '/admin/alat/label-pdf',
                {
                    labels: payloadLabels,
                    panel_color: panelColor,
                    show_barcode: showBarcode,
                },
                { responseType: 'blob' }
            );

            const blobUrl = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = 'Label_Barcode_Aset.pdf';
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(blobUrl);
        } catch (err) {
            alert('Gagal mengunduh PDF label barcode. Silakan coba lagi.');
        } finally {
            setDownloadingPdf(false);
        }
    };

    return (
                                    <div
                                        key={item.id_alat}
                                        className={`flex items-center justify-between gap-2 p-2 rounded-xl border bg-white ${
                                            checked ? 'border-[#176B45]' : 'border-[#E6EAE7]'
                                        }`}
                                    >
                                        <label className="flex items-center gap-2 cursor-pointer min-w-0 flex-1">
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => toggleItem(item)}
                                                className="rounded border-[#DCE0DD] text-[#176B45] focus:ring-[#176B45]"
                                            />
                                            <div className="min-w-0">
                                                <p className="text-xs font-semibold text-[#111814] truncate">{item.nama_alat}</p>
                                                <p className="text-[10px] font-mono text-[#7D8781]">{item.kode_alat}</p>
                                            </div>
                                        </label>
                                        {checked && (
                                            <div className="flex items-center gap-1 shrink-0">
                                                <span className="text-[10px] text-[#7D8781]">Jml:</span>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    max="100"
                                                    value={selectedMap[item.id_alat]}
                                                    onChange={(e) => setQty(item.id_alat, e.target.value)}
                                                    className="w-12 px-1.5 py-1 rounded-lg border border-[#DCE0DD] text-xs text-center font-semibold"
                                                />
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Opsi Format ID Unik, Barcode, & Warna Panel */}
                    <div className="lg:col-span-5 p-3.5 rounded-xl bg-[#F7F8F7] border border-[#E6EAE7] space-y-3 text-xs">
                        <div>
                            <label className="block text-[11px] font-semibold text-[#4E5A53] mb-1">
                                Prefix Format ID Unik
                            </label>
                            <input
                                type="text"
                                value={prefixId}
                                onChange={(e) => setPrefixId(e.target.value)}
                                className="w-full px-3 py-1.5 rounded-lg border border-[#DCE0DD] bg-white font-mono text-xs"
                            />
                        </div>

                        <label className="flex items-center gap-2 cursor-pointer text-[#111814]">
                            <input
                                type="checkbox"
                                checked={autoNumbering}
                                onChange={(e) => setAutoNumbering(e.target.checked)}
                                className="rounded border-[#DCE0DD] text-[#176B45] focus:ring-[#176B45]"
                            />
                            <span>Generate Nomor Urut Unit Otomatis (01, 02, ...)</span>
                        </label>

                        <label className="flex items-center gap-2 cursor-pointer text-[#111814]">
                            <input
                                type="checkbox"
                                checked={showBarcode}
                                onChange={(e) => setShowBarcode(e.target.checked)}
                                className="rounded border-[#DCE0DD] text-[#176B45] focus:ring-[#176B45]"
                            />
                            <span>Tampilkan Visual Batang Barcode (Code-128)</span>
                        </label>

                        <div className="flex items-center justify-between pt-1">
                            <span className="text-[11px] font-semibold text-[#4E5A53]">Warna Panel Logo:</span>
                            <div className="flex items-center gap-1.5">
                                {['#DC2626', '#176B45', '#1D4ED8'].map((clr) => (
                                    <button
                                        key={clr}
                                        type="button"
                                        onClick={() => setPanelColor(clr)}
                                        className={`w-5 h-5 rounded-full border-2 ${
                                            panelColor === clr ? 'border-slate-900 scale-110' : 'border-white'
                                        }`}
                                        style={{ backgroundColor: clr }}
                                    />
                                ))}
                                <input
                                    type="color"
                                    value={panelColor}
                                    onChange={(e) => setPanelColor(e.target.value)}
                                    className="w-6 h-6 rounded cursor-pointer border-0 p-0"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Action Bar */}
                <div className="flex items-center justify-between mb-3 print:hidden">
                    <span className="text-xs font-medium text-[#6B7670]">
                        Live Preview Stiker Aset ({labelsToPrint.length} label • Grid A4 2 Kolom)
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            disabled={labelsToPrint.length === 0 || downloadingPdf}
                            onClick={handleDownloadPdf}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold shadow-2xs"
                        >
                            {downloadingPdf ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <FileText className="w-4 h-4" />
                            )}
                            <span>{downloadingPdf ? 'Membuat PDF...' : 'Download PDF'}</span>
                        </button>
                        <button
                            type="button"
                            disabled={labelsToPrint.length === 0}
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#176B45] hover:bg-[#135336] disabled:opacity-50 text-white text-xs font-semibold shadow-2xs"
                        >
                            <Printer className="w-4 h-4" />
                            <span>Print {labelsToPrint.length} Label Aset</span>
                        </button>
                    </div>
                </div>

                {/* Grid 2 Kolom Stiker 3 Zona */}
                <div
                    ref={previewGridRef}
                    className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-3 max-h-[45vh] overflow-y-auto print:max-h-none print:overflow-visible"
                >
                    {labelsToPrint.map((item, idx) => (
                        <div
                            key={`${item.id_alat}-${idx}`}
                            className="flex w-full h-[106px] border border-slate-800 rounded-sm overflow-hidden bg-white break-inside-avoid"
                            style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
                        >
                            {/* ZONA KIRI: Panel Logo Instansi (Merah Solid) */}
                            <div
                                className="w-[24%] h-full flex flex-col items-center justify-center p-2 shrink-0"
                                style={{
                                    backgroundColor: panelColor,
                                    WebkitPrintColorAdjust: 'exact',
                                    printColorAdjust: 'exact',
                                }}
                            >
                                {app_settings?.logo_url ? (
                                    <img
                                        src={app_settings.logo_url}
                                        alt={app_settings?.nama_instansi || 'Logo Instansi'}
                                        className="max-w-full max-h-16 object-contain"
                                    />
                                ) : (
                                    <div className="flex flex-col items-center text-white text-center">
                                        <Cpu className="w-7 h-7" />
                                        <span className="text-[8px] font-bold uppercase mt-0.5 leading-tight">
                                            {app_settings?.nama_aplikasi || 'LAB RPL'}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* ZONA KANAN (76%) */}
                            <div className="w-[76%] h-full flex flex-col">
                                {/* ZONA KANAN ATAS: Nama Alat (Hitam / Dark Slate) */}
                                <div
                                    className="h-[52%] px-3 flex items-center justify-center text-center bg-[#111827] text-white"
                                    style={{
                                        backgroundColor: '#111827',
                                        WebkitPrintColorAdjust: 'exact',
                                        printColorAdjust: 'exact',
                                    }}
                                >
                                    <p className="text-xs sm:text-sm font-extrabold uppercase tracking-wide line-clamp-2 leading-tight">
                                        {item.nama_alat}
                                    </p>
                                </div>

                                {/* ZONA KANAN BAWAH: ID Unik + Kode Barcode (Putih) */}
                                <div className="h-[48%] px-2.5 bg-white border-t border-slate-300 flex items-center justify-between gap-2">
                                    <div className="min-w-0 flex-1">
                                        <p className="font-mono text-[10px] font-bold text-slate-900 truncate">
                                            {item.uniqueId}
                                        </p>
                                        <p className="font-mono text-[9px] text-slate-600 truncate">
                                            BARCODE: {item.scanCode}
                                        </p>
                                    </div>

                                    {showBarcode && (
                                        <div className="shrink-0 flex items-center" data-barcode-wrap="1">
                                            <Barcode
                                                value={item.scanCode}
                                                format="CODE128"
                                                width={0.95}
                                                height={24}
                                                displayValue={false}
                                                margin={0}
                                                background="transparent"
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
