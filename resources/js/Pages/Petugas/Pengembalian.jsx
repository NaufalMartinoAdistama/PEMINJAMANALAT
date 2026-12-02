import { useEffect, useMemo, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Banknote, CheckCircle2, CreditCard, Printer, RefreshCw, RotateCcw, Search } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import BarcodeBadge from '../../Components/BarcodeBadge';
import BarcodeScannerInput from '../../Components/BarcodeScannerInput';
import BuktiPeminjamanPrint from '../../Components/BuktiPeminjamanPrint';
import BuktiPengembalianPrint from '../../Components/BuktiPengembalianPrint';
import DuitkuPayModal from '../../Components/DuitkuPayModal';
import Modal from '../../Components/Modal';
import Pagination from '../../Components/Pagination';
import PetugasRfidPanel from '../../Components/PetugasRfidPanel';
import { parseBarcodeUnit } from '../../utils/barcodeUnit';

export default function Pengembalian({ peminjamanAktif, peminjamList, lastPengembalian, tagihanDenda = [], filters }) {
    const { app_settings, flash } = usePage().props;
    const [search, setSearch] = useState(filters?.search || '');
    const [barcodeScan, setBarcodeScan] = useState('');
    const [scanMessage, setScanMessage] = useState('');
    const [filterUserId, setFilterUserId] = useState(null);
    const [target, setTarget] = useState(null);
    const [scannedUnit, setScannedUnit] = useState(null);
    const [receiptModalOpen, setReceiptModalOpen] = useState(Boolean(lastPengembalian));
    const [pinjamReceiptTarget, setPinjamReceiptTarget] = useState(null);
    const [duitkuTarget, setDuitkuTarget] = useState(null);

    useEffect(() => {
        if (lastPengembalian) {
            setReceiptModalOpen(true);
        }
    }, [lastPengembalian]);

    const { data, setData, post, processing, errors } = useForm({
        tgl_kembali: new Date().toISOString().slice(0, 10),
        kondisi_kembali: 'baik',
        denda_kerusakan_override: '',
        metode_pembayaran: 'TUNAI',
    });

    const formatRupiah = (val) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

    const loanRows = peminjamanAktif?.data || peminjamanAktif || [];
    const displayedLoans = useMemo(() => {
        if (!filterUserId) return loanRows;
        return loanRows.filter((item) => Number(item.id_user) === Number(filterUserId));
    }, [loanRows, filterUserId]);

    const handleSearch = (e) => {
        e.preventDefault();
        router.get('/petugas/pengembalian', { search }, { preserveState: true, replace: true });
    };

    const openProses = (item, unitNo = null) => {
        setData({
            tgl_kembali: new Date().toISOString().slice(0, 10),
            kondisi_kembali: 'baik',
            denda_kerusakan_override: '',
            metode_pembayaran: 'TUNAI',
        });
        setScannedUnit(unitNo);
        setTarget(item);
    };

    const handleBarcodeQuickReturn = (code) => {
        setScanMessage('');
        const { baseCode, unitNo } = parseBarcodeUnit(code);
        const normalized = baseCode.toLowerCase();

        const matchesBase = (item) =>
            (item.alat?.barcode || '').toLowerCase() === normalized ||
            (item.alat?.kode_alat || '').toLowerCase() === normalized;

        let found = null;
        if (unitNo) {
            found = displayedLoans.find(
                (item) => matchesBase(item) && (item.catatan || '').includes(`Unit #${unitNo}`)
            );
        }
        if (!found) {
            found = displayedLoans.find(matchesBase);
        }

        if (found) {
            setBarcodeScan('');
            openProses(found, unitNo);
        } else {
            setScanMessage(`Tidak ditemukan peminjaman aktif dengan barcode/kode "${code}".`);
        }
    };

    const submitProses = (e) => {
        e.preventDefault();
        post(`/petugas/pengembalian/${target.id_peminjaman}/proses`, {
            onSuccess: () => setTarget(null),
        });
    };

    const preview = useMemo(() => {
        if (!target || !data.tgl_kembali) {
            return { hari: 0, dendaTelat: 0, dendaRusak: 0, total: 0 };
        }
        const rencana = new Date(`${target.tgl_kembali_rencana}T00:00:00`);
        const kembali = new Date(`${data.tgl_kembali}T00:00:00`);
        const diffDays = Math.floor((kembali - rencana) / (1000 * 60 * 60 * 24));
        const hari = Math.max(0, diffDays);

        const qty = Number(target.jumlah || 1);
        const tarifTelat = Number(app_settings?.tarif_denda_per_hari ?? 2000);
        const tarifRingan = Number(app_settings?.tarif_denda_rusak_ringan ?? 25000);
        const tarifBerat = Number(app_settings?.tarif_denda_rusak_berat ?? 100000);

        const dendaTelat = hari * qty * tarifTelat;

        let dendaRusak = 0;
        if (data.denda_kerusakan_override !== '' && data.denda_kerusakan_override !== null) {
            dendaRusak = Math.max(0, Number(data.denda_kerusakan_override) || 0);
        } else if (data.kondisi_kembali === 'rusak ringan') {
            dendaRusak = qty * tarifRingan;
        } else if (data.kondisi_kembali === 'rusak berat') {
            dendaRusak = qty * tarifBerat;
        }

        return {
            hari,
            dendaTelat,
            dendaRusak,
            total: dendaTelat + dendaRusak,
        };
    }, [target, data.tgl_kembali, data.kondisi_kembali, data.denda_kerusakan_override, app_settings]);

    const handleBayarTunai = (idPengembalian) => {
        if (confirm('Konfirmasi penerimaan pembayaran denda secara TUNAI?')) {
            router.post(`/petugas/denda/${idPengembalian}/bayar-tunai`);
        }
    };

    const handleCekAtauSimulasi = (idPengembalian, simulate = false) => {
        router.post(`/petugas/denda/${idPengembalian}/cek-status`, { simulate });
    };

    const unpaidDenda = tagihanDenda.filter((t) => t.status_pembayaran !== 'lunas');

    return (
        <AuthenticatedLayout title="Proses Pengembalian & Pembayaran Denda">
            <Head title="Proses Pengembalian" />

            <PetugasRfidPanel
                peminjamList={peminjamList}
                onSiswaFound={(siswa) => setFilterUserId(siswa.id_user)}
                onResetFilter={() => setFilterUserId(null)}
            />

            <>
                    <div className="bg-white rounded-2xl border border-[#E6EAE7] p-4 mb-5 space-y-4">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 mb-1.5">
                                Scan Pengembalian Cepat (Barcode Scanner USB / Kamera)
                            </p>
                            <BarcodeScannerInput
                                value={barcodeScan}
                                onChange={setBarcodeScan}
                                onScan={handleBarcodeQuickReturn}
                                scanButtonLabel="Scan Kembali Cepat"
                                placeholder="Scan barcode alat untuk langsung membuka modal pengembalian..."
                            />
                            {scanMessage && <p className="mt-1.5 text-xs text-rose-600 font-medium">{scanMessage}</p>}
                        </div>

                        <form onSubmit={handleSearch} className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
                            <div className="relative flex-1">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari nama peminjam, kode alat, atau nama alat..."
                                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm"
                                />
                            </div>
                            <button
                                type="submit"
                                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#238A5B] hover:bg-[#176B45] text-white text-sm font-medium"
                            >
                                <Search className="w-4 h-4" />
                                <span>Cari</span>
                            </button>
                        </form>
                    </div>

                    <div className="bg-white rounded-2xl border border-[#E6EAE7] shadow-xs overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-[#E8F3EC] text-[#135336] text-xs uppercase">
                                    <tr>
                                        <th className="px-5 py-3">Barcode</th>
                                        <th className="px-5 py-3">Peminjam</th>
                                        <th className="px-5 py-3">Alat</th>
                                        <th className="px-5 py-3 text-center">Jumlah</th>
                                        <th className="px-5 py-3">Tgl Pinjam</th>
                                        <th className="px-5 py-3">Jatuh Tempo</th>
                                        <th className="px-5 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {displayedLoans.length === 0 ? (
                                        <tr>
                                            <td colSpan="7" className="px-5 py-10 text-center text-slate-500">
                                                Tidak ada peminjaman aktif yang perlu dikembalikan.
                                            </td>
                                        </tr>
                                    ) : (
                                        displayedLoans.map((item) => (
                                            <tr key={item.id_peminjaman} className="hover:bg-slate-50/70">
                                                <td className="px-5 py-3">
                                                    <BarcodeBadge code={item.alat?.barcode || item.alat?.kode_alat} />
                                                </td>
                                                <td className="px-5 py-3">
                                                    <p className="font-medium text-slate-900">{item.user?.nama_lengkap}</p>
                                                    <p className="text-xs text-slate-500">@{item.user?.username}</p>
                                                </td>
                                                <td className="px-5 py-3">
                                                    <p className="font-medium text-slate-800">{item.alat?.nama_alat}</p>
                                                    <p className="text-xs text-slate-500">{item.alat?.kategori?.nama_kategori}</p>
                                                </td>
                                                <td className="px-5 py-3 text-center font-semibold">{item.jumlah}</td>
                                                <td className="px-5 py-3 text-xs text-slate-600">{item.tgl_pinjam}</td>
                                                <td className="px-5 py-3 text-xs font-medium text-slate-800">{item.tgl_kembali_rencana}</td>
                                                <td className="px-5 py-3 text-right">
                                                    <div className="inline-flex items-center gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => setPinjamReceiptTarget(item)}
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
                                                        >
                                                            <Printer className="w-3.5 h-3.5" />
                                                            <span>Bukti Pinjam</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => openProses(item)}
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white text-xs font-medium"
                                                        >
                                                            <RotateCcw className="w-3.5 h-3.5" />
                                                            <span>Proses Kembali</span>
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

                    <Pagination links={peminjamanAktif?.links} />
                </>

            {unpaidDenda.length > 0 && (
                <div className="mt-6 bg-white rounded-2xl border border-amber-200 shadow-xs overflow-hidden">
                    <div className="px-4 py-3 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                            Tagihan Denda Belum Lunas ({unpaidDenda.length})
                        </h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-[#E8F3EC] text-[#135336] uppercase">
                                <tr>
                                    <th className="px-4 py-3">ID Kembali</th>
                                    <th className="px-4 py-3">Peminjam</th>
                                    <th className="px-4 py-3">Alat</th>
                                    <th className="px-4 py-3">Rincian Denda</th>
                                    <th className="px-4 py-3">Total Denda</th>
                                    <th className="px-4 py-3">Status Pembayaran</th>
                                    <th className="px-4 py-3 text-right">Aksi Pembayaran</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EF]">
                                {unpaidDenda.map((t) => {
                                        const isLunas = t.status_pembayaran === 'lunas';
                                        return (
                                            <tr key={t.id_pengembalian} className="hover:bg-[#F7F8F7]">
                                                <td className="px-4 py-3 font-mono font-semibold text-[#176B45]">
                                                    #KMB-{String(t.id_pengembalian).padStart(4, '0')}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="font-semibold text-[#111814]">{t.peminjaman?.user?.nama_lengkap}</p>
                                                    <p className="text-[11px] text-[#7D8781]">
                                                        {t.peminjaman?.user?.kelas || '-'} • {t.peminjaman?.user?.nis_nip || '-'}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="font-medium text-[#111814]">{t.peminjaman?.alat?.nama_alat}</p>
                                                    <p className="text-[11px] text-[#7D8781]">Kondisi: {t.kondisi_kembali}</p>
                                                </td>
                                                <td className="px-4 py-3 text-[#4E5A53]">
                                                    <p>Telat ({t.hari_terlambat} hr): {formatRupiah(t.denda_keterlambat)}</p>
                                                    <p>Kerusakan: {formatRupiah(t.denda_kerusakan)}</p>
                                                </td>
                                                <td className="px-4 py-3 font-bold text-sm text-[#111814]">
                                                    {formatRupiah(t.denda)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {isLunas ? (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                                                            <CheckCircle2 className="w-3 h-3" />
                                                            LUNAS ({t.metode_pembayaran || 'OK'})
                                                        </span>
                                                    ) : t.status_pembayaran === 'menunggu_pembayaran' ? (
                                                        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                                                            MENUNGGU DUITKU
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold">
                                                            BELUM LUNAS
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    {!isLunas && (
                                                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleBayarTunai(t.id_pengembalian)}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white font-semibold"
                                                            >
                                                                <Banknote className="w-3.5 h-3.5" />
                                                                <span>Tunai</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setDuitkuTarget(t)}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                                                            >
                                                                <CreditCard className="w-3.5 h-3.5" />
                                                                <span>Duitku</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleCekAtauSimulasi(t.id_pengembalian, true)}
                                                                title="Simulasi / Tandai Lunas (Sandbox Localhost)"
                                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold"
                                                            >
                                                                <RefreshCw className="w-3.5 h-3.5" />
                                                                <span>Simulasi Lunas</span>
                                                            </button>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Modal Proses Pengembalian dengan Rincian Denda Telat + Kerusakan */}
            <Modal
                open={Boolean(target)}
                onClose={() => setTarget(null)}
                title={`Proses Pengembalian #${target?.id_peminjaman || ''}`}
                maxWidth="max-w-md"
            >
                <form onSubmit={submitProses} className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                        <p>Peminjam: <strong>{target?.user?.nama_lengkap}</strong></p>
                        <p>Alat: <strong>{target?.alat?.nama_alat}</strong> ({target?.jumlah} unit)</p>
                        {scannedUnit && (
                            <p className="text-[#176B45]">
                                Unit Dipindai: <strong className="font-mono">Unit #{scannedUnit}</strong>
                            </p>
                        )}
                        <p>Jatuh Tempo: <strong>{target?.tgl_kembali_rencana}</strong></p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Kembali</label>
                            <input
                                type="date"
                                value={data.tgl_kembali}
                                onChange={(e) => setData('tgl_kembali', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                            />
                            {errors.tgl_kembali && <p className="text-xs text-rose-600 mt-1">{errors.tgl_kembali}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Kondisi Alat Kembali</label>
                            <select
                                value={data.kondisi_kembali}
                                onChange={(e) => setData('kondisi_kembali', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                            >
                                <option value="baik">Baik (Rp0)</option>
                                <option value="rusak ringan">
                                    Rusak Ringan ({formatRupiah(app_settings?.tarif_denda_rusak_ringan ?? 25000)}/unit)
                                </option>
                                <option value="rusak berat">
                                    Rusak Berat ({formatRupiah(app_settings?.tarif_denda_rusak_berat ?? 100000)}/unit)
                                </option>
                            </select>
                        </div>
                    </div>

                    {data.kondisi_kembali !== 'baik' && (
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                                Penyesuaian Manual Denda Kerusakan (Opsional)
                            </label>
                            <input
                                type="number"
                                min="0"
                                value={data.denda_kerusakan_override}
                                onChange={(e) => setData('denda_kerusakan_override', e.target.value)}
                                placeholder="Kosongkan untuk pakai tarif standar"
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                            />
                        </div>
                    )}

                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5 text-xs text-amber-900">
                        <p className="font-bold uppercase tracking-wider text-amber-800">
                            Rincian Kalkulasi Denda
                        </p>
                        <div className="flex justify-between">
                            <span>Denda Terlambat ({preview.hari} hari):</span>
                            <strong>{formatRupiah(preview.dendaTelat)}</strong>
                        </div>
                        <div className="flex justify-between">
                            <span>Denda Kerusakan ({data.kondisi_kembali}):</span>
                            <strong>{formatRupiah(preview.dendaRusak)}</strong>
                        </div>
                        <div className="flex justify-between pt-1.5 border-t border-amber-300 text-sm font-bold">
                            <span>Total Tagihan Denda:</span>
                            <span>{formatRupiah(preview.total)}</span>
                        </div>
                    </div>

                    {preview.total > 0 && (
                        <div className="p-3.5 rounded-xl bg-[#F7F8F7] border border-[#E6EAE7] space-y-2">
                            <label className="block text-xs font-bold uppercase tracking-wider text-[#135336]">
                                Pilihan Pembayaran Denda
                            </label>
                            <select
                                value={data.metode_pembayaran}
                                onChange={(e) => setData('metode_pembayaran', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white font-medium"
                            >
                                <option value="TUNAI">Tunai — Langsung Lunas</option>
                                <option value="TRANSFER">Transfer / QRIS Manual — Langsung Lunas</option>
                                <option value="SP">QRIS (Duitku Online)</option>
                                <option value="BC" disabled={preview.total < 10000}>
                                    BCA Virtual Account (Duitku) {preview.total < 10000 ? '— Min. Rp10.000' : ''}
                                </option>
                                <option value="M2" disabled={preview.total < 10000}>
                                    Mandiri Virtual Account (Duitku) {preview.total < 10000 ? '— Min. Rp10.000' : ''}
                                </option>
                                <option value="I1" disabled={preview.total < 10000}>
                                    BNI Virtual Account (Duitku) {preview.total < 10000 ? '— Min. Rp10.000' : ''}
                                </option>
                                <option value="BR" disabled={preview.total < 10000}>
                                    BRI Virtual Account (Duitku) {preview.total < 10000 ? '— Min. Rp10.000' : ''}
                                </option>
                                <option value="BELUM_BAYAR">Bayar Nanti (Catat Belum Lunas)</option>
                            </select>
                            <p className="text-[11px] text-[#6B7670]">
                                {data.metode_pembayaran === 'TUNAI' || data.metode_pembayaran === 'TRANSFER'
                                    ? 'Status langsung tercatat PEMBAYARAN LUNAS pada bukti pengembalian.'
                                    : data.metode_pembayaran === 'BELUM_BAYAR'
                                    ? 'Tagihan dicatat sebagai Belum Lunas dan dapat dibayar nanti.'
                                    : 'Anda akan diarahkan ke halaman pembayaran Duitku setelah konfirmasi.'}
                            </p>
                        </div>
                    )}

                    {flash?.error && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                            {flash.error}
                        </div>
                    )}

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setTarget(null)}
                            className="px-4 py-2 rounded-lg border border-slate-300 text-sm"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="px-4 py-2 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white text-sm font-medium"
                        >
                            {processing ? 'Menyimpan...' : 'Konfirmasi Pengembalian'}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Modal Cetak Bukti Pengembalian Otomatis */}
            <Modal
                open={receiptModalOpen && Boolean(lastPengembalian)}
                onClose={() => setReceiptModalOpen(false)}
                title="Bukti Pengembalian Alat"
                maxWidth="max-w-3xl"
            >
                <div className="space-y-4">
                    <div className="flex justify-end gap-2 print:hidden">
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#176B45] hover:bg-[#135336] text-white text-xs font-semibold"
                        >
                            <Printer className="w-4 h-4" />
                            <span>Cetak Bukti Pengembalian</span>
                        </button>
                    </div>
                    <BuktiPengembalianPrint peminjaman={lastPengembalian} />
                </div>
            </Modal>

            {/* Modal Bukti Peminjaman (Cetak Ulang dari Tabel Pengembalian) */}
            <Modal
                open={Boolean(pinjamReceiptTarget)}
                onClose={() => setPinjamReceiptTarget(null)}
                title="Bukti Peminjaman Alat"
                maxWidth="max-w-3xl"
            >
                <div className="space-y-4">
                    <div className="flex justify-end gap-2 print:hidden">
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#176B45] hover:bg-[#135336] text-white text-xs font-semibold"
                        >
                            <Printer className="w-4 h-4" />
                            <span>Cetak Bukti Peminjaman</span>
                        </button>
                    </div>
                    <BuktiPeminjamanPrint peminjaman={pinjamReceiptTarget} />
                </div>
            </Modal>

            <DuitkuPayModal
                open={Boolean(duitkuTarget)}
                onClose={() => setDuitkuTarget(null)}
                target={duitkuTarget}
                endpointPrefix="/petugas"
            />
        </AuthenticatedLayout>
    );
}
