import { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, Plus, Printer, Trash2, UserCheck } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import BarcodeScannerInput from '../../Components/BarcodeScannerInput';
import BuktiPeminjamanPrint from '../../Components/BuktiPeminjamanPrint';
import Modal from '../../Components/Modal';
import RfidTapBox from '../../Components/RfidTapBox';
import { parseBarcodeUnit } from '../../utils/barcodeUnit';

export default function PeminjamanManual({ peminjamList, alatList, lastPeminjaman }) {
    const today = new Date().toISOString().slice(0, 10);
    const twoDaysLater = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);

    const [selectedUserId, setSelectedUserId] = useState('');
    const [rfidInput, setRfidInput] = useState('');
    const [rfidMsg, setRfidMsg] = useState('');

    const [selectedAlatId, setSelectedAlatId] = useState(alatList[0]?.id_alat || '');
    const [barcodeScan, setBarcodeScan] = useState('');
    const [scanMsg, setScanMsg] = useState('');

    const [cart, setCart] = useState([]);
    const [tglPinjam, setTglPinjam] = useState(today);
    const [tglKembali, setTglKembali] = useState(twoDaysLater);
    const [catatan, setCatatan] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [printModalOpen, setPrintModalOpen] = useState(Boolean(lastPeminjaman));

    useEffect(() => {
        if (lastPeminjaman) {
            setPrintModalOpen(true);
        }
    }, [lastPeminjaman]);

    const selectedUser = peminjamList.find((u) => Number(u.id_user) === Number(selectedUserId));
    const kuotaPenuh = selectedUser && selectedUser.kuota_aktif >= 3;

    const handleRfidTap = (uid) => {
        setRfidMsg('');
        const found = peminjamList.find((u) => (u.rfid_uid || '').toLowerCase() === uid.trim().toLowerCase());
        if (found) {
            setSelectedUserId(String(found.id_user));
            setRfidInput('');
            setRfidMsg(`Kartu terbaca: ${found.nama_lengkap} (@${found.username})`);
        } else {
            setRfidMsg(`Kartu RFID (UID: ${uid}) tidak ditemukan pada daftar peminjam aktif.`);
        }
    };

    const addAlatToCart = (alat, unitNo = null) => {
        if (!alat) return;
        setScanMsg('');
        setCart((prev) => {
            const exists = prev.find((i) => Number(i.id_alat) === Number(alat.id_alat));
            if (exists) {
                if (exists.jumlah < alat.stok_tersedia) {
                    const nextUnits = unitNo && !(exists.units || []).includes(unitNo)
                        ? [...(exists.units || []), unitNo]
                        : (exists.units || []);
                    return prev.map((i) =>
                        Number(i.id_alat) === Number(alat.id_alat)
                            ? { ...i, jumlah: i.jumlah + 1, units: nextUnits }
                            : i
                    );
                }
                return prev;
            }
            return [...prev, { ...alat, jumlah: 1, units: unitNo ? [unitNo] : [] }];
        });
    };

    const handleBarcodeScan = (code) => {
        const { baseCode, unitNo } = parseBarcodeUnit(code);
        const norm = baseCode.toLowerCase();
        const found = alatList.find(
            (a) => (a.barcode || '').toLowerCase() === norm || (a.kode_alat || '').toLowerCase() === norm
        );
        if (found) {
            addAlatToCart(found, unitNo);
            setBarcodeScan('');
            if (unitNo) {
                setScanMsg(`Dipindai: ${found.nama_alat} (Unit #${unitNo})`);
            }
        } else {
            setScanMsg(`Alat dengan barcode/kode "${code}" tidak ditemukan atau stok habis.`);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!selectedUserId || cart.length === 0 || kuotaPenuh) return;

        const unitNotes = cart
            .filter((c) => (c.units || []).length > 0)
            .map((c) => `${c.kode_alat} (${c.units.map((u) => `Unit #${u}`).join(', ')})`)
            .join('; ');
        const finalCatatan = unitNotes
            ? (catatan ? `${catatan} | [${unitNotes}]` : `[${unitNotes}]`)
            : catatan;

        setSubmitting(true);
        router.post(
            '/petugas/peminjaman-baru',
            {
                id_user: selectedUserId,
                items: cart.map((c) => ({ id_alat: c.id_alat, jumlah: c.jumlah })),
                tgl_pinjam: tglPinjam,
                tgl_kembali_rencana: tglKembali,
                catatan: finalCatatan,
            },
            {
                onSuccess: () => {
                    setCart([]);
                    setCatatan('');
                },
                onFinish: () => setSubmitting(false),
            }
        );
    };

    return (
        <AuthenticatedLayout title="Peminjaman Manual (Meja Layanan)">
            <Head title="Peminjaman Manual" />

            <form onSubmit={handleSubmit} className="space-y-5 print:hidden">
                {/* Langkah 1: Pilih Peminjam (Dropdown atau Tap RFID) */}
                <div className="bg-white rounded-2xl border border-[#E6EAE7] p-5 shadow-xs space-y-4">
                    <h2 className="text-sm font-bold text-[#111814]">
                        1. Pilih Peminjam (Dropdown Nama atau Tap Kartu RFID)
                    </h2>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-[#6B7670] mb-1">
                                Pilih Siswa / Peminjam
                            </label>
                            <select
                                value={selectedUserId}
                                onChange={(e) => setSelectedUserId(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-[#DCE0DD] text-sm bg-white"
                            >
                                <option value="">-- Pilih Siswa --</option>
                                {peminjamList.map((u) => (
                                    <option key={u.id_user} value={u.id_user}>
                                        {u.nama_lengkap} (@{u.username}) — Kuota {u.kuota_aktif}/3
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-[#6B7670] mb-1">
                                Atau Tap Kartu RFID Siswa (Tekan F2)
                            </label>
                            <RfidTapBox
                                mode="search"
                                value={rfidInput}
                                onChange={setRfidInput}
                                onTap={handleRfidTap}
                                shortcutF2={true}
                                placeholder="Tap kartu RFID siswa..."
                            />
                            {rfidMsg && <p className="text-xs text-[#135336] font-medium mt-1">{rfidMsg}</p>}
                        </div>
                    </div>

                    {selectedUser && (
                        <div
                            className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                                kuotaPenuh
                                    ? 'bg-[#FDECEB] border-[#F5CBC7] text-[#962D22]'
                                    : 'bg-[#E8F3EC] border-[#D5DDF5] text-[#111814]'
                            }`}
                        >
                            <div className="flex items-center gap-2.5">
                                {kuotaPenuh ? (
                                    <AlertCircle className="w-5 h-5 text-[#D14334] shrink-0" />
                                ) : (
                                    <UserCheck className="w-5 h-5 text-[#176B45] shrink-0" />
                                )}
                                <div>
                                    <p className="font-bold">
                                        {selectedUser.nama_lengkap} (@{selectedUser.username})
                                    </p>
                                    <p>
                                        Kuota Pinjaman Aktif: <strong>{selectedUser.kuota_aktif} / 3</strong>
                                        {kuotaPenuh && ' — Kuota penuh! Kembalikan alat terlebih dahulu.'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Langkah 2: Pilih Alat / Keranjang Alat */}
                <div className="bg-white rounded-2xl border border-[#E6EAE7] p-5 shadow-xs space-y-4">
                    <h2 className="text-sm font-bold text-[#111814]">
                        2. Pilih Alat Laboratorium (Dropdown atau Scan Barcode)
                    </h2>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-[#6B7670] mb-1">Pilih dari Daftar Alat</label>
                            <div className="flex gap-2">
                                <select
                                    value={selectedAlatId}
                                    onChange={(e) => setSelectedAlatId(e.target.value)}
                                    className="flex-1 px-3 py-2 rounded-xl border border-[#DCE0DD] text-sm bg-white"
                                >
                                    {alatList.map((a) => (
                                        <option key={a.id_alat} value={a.id_alat}>
                                            [{a.kode_alat}] {a.nama_alat} (Stok: {a.stok_tersedia})
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    onClick={() =>
                                        addAlatToCart(alatList.find((a) => Number(a.id_alat) === Number(selectedAlatId)))
                                    }
                                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#176B45] hover:bg-[#135336] text-white text-xs font-semibold"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span>Tambah</span>
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-[#6B7670] mb-1">
                                Atau Scan Barcode Fisik Alat
                            </label>
                            <BarcodeScannerInput
                                value={barcodeScan}
                                onChange={setBarcodeScan}
                                onScan={handleBarcodeScan}
                                preventFormSubmit={true}
                                scanButtonLabel="Scan Alat"
                                placeholder="Scan barcode alat untuk menambah ke daftar..."
                            />
                            {scanMsg && <p className="text-xs text-rose-600 mt-1">{scanMsg}</p>}
                        </div>
                    </div>

                    {/* Keranjang Alat */}
                    <div className="border border-[#E6EAE7] rounded-xl overflow-hidden">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-[#E8F3EC] text-[#135336] uppercase">
                                <tr>
                                    <th className="px-4 py-2.5">Kode</th>
                                    <th className="px-4 py-2.5">Nama Alat</th>
                                    <th className="px-4 py-2.5 text-center">Stok</th>
                                    <th className="px-4 py-2.5 text-center">Jumlah Pinjam</th>
                                    <th className="px-4 py-2.5 text-right">Hapus</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF1FA]">
                                {cart.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="px-4 py-6 text-center text-[#7D8781]">
                                            Belum ada alat dipilih. Pilih atau scan barcode alat di atas.
                                        </td>
                                    </tr>
                                ) : (
                                    cart.map((item) => (
                                        <tr key={item.id_alat}>
                                            <td className="px-4 py-2.5 font-mono font-semibold text-[#135336]">
                                                {item.kode_alat}
                                            </td>
                                            <td className="px-4 py-2.5 font-medium text-[#111814]">
                                                <span>{item.nama_alat}</span>
                                                {(item.units || []).length > 0 && (
                                                    <div className="flex flex-wrap gap-1 mt-1">
                                                        {item.units.map((u) => (
                                                            <span
                                                                key={u}
                                                                className="px-1.5 py-0.5 rounded bg-[#E8F3EC] text-[#135336] font-mono text-[10px] font-bold"
                                                            >
                                                                Unit #{u}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-2.5 text-center text-[#7D8781]">{item.stok_tersedia}</td>
                                            <td className="px-4 py-2.5 text-center">
                                                <input
                                                    type="number"
                                                    min="1"
                                                    max={item.stok_tersedia}
                                                    value={item.jumlah}
                                                    onChange={(e) => {
                                                        const val = Math.max(
                                                            1,
                                                            Math.min(item.stok_tersedia, Number(e.target.value) || 1)
                                                        );
                                                        setCart((prev) =>
                                                            prev.map((c) =>
                                                                c.id_alat === item.id_alat ? { ...c, jumlah: val } : c
                                                            )
                                                        );
                                                    }}
                                                    className="w-16 px-2 py-1 rounded-lg border border-[#DCE0DD] text-center font-semibold"
                                                />
                                            </td>
                                            <td className="px-4 py-2.5 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setCart((prev) => prev.filter((c) => c.id_alat !== item.id_alat))
                                                    }
                                                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Langkah 3: Waktu & Simpan */}
                <div className="bg-white rounded-2xl border border-[#E6EAE7] p-5 shadow-xs space-y-4">
                    <h2 className="text-sm font-bold text-[#111814]">3. Detail Waktu & Konfirmasi</h2>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-[#6B7670] mb-1">Tanggal Pinjam</label>
                            <input
                                type="date"
                                value={tglPinjam}
                                onChange={(e) => setTglPinjam(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-[#6B7670] mb-1">Rencana Kembali</label>
                            <input
                                type="date"
                                min={tglPinjam}
                                value={tglKembali}
                                onChange={(e) => setTglKembali(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-[#6B7670] mb-1">Catatan (Opsional)</label>
                            <input
                                type="text"
                                value={catatan}
                                onChange={(e) => setCatatan(e.target.value)}
                                placeholder="Misal: Praktikum Pemrograman Web"
                                className="w-full px-3 py-2 rounded-xl border border-[#DCE0DD] text-sm"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={submitting || !selectedUserId || cart.length === 0 || kuotaPenuh}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#176B45] hover:bg-[#135336] disabled:opacity-50 text-white text-sm font-semibold shadow-xs"
                        >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{submitting ? 'Memproses...' : 'Proses & Setujui Langsung'}</span>
                        </button>
                    </div>
                </div>
            </form>

            {/* Modal Cetak Bukti Peminjaman */}
            <Modal
                open={printModalOpen && Boolean(lastPeminjaman)}
                onClose={() => setPrintModalOpen(false)}
                title="Bukti Peminjaman Berhasil Dibuat"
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
                    <BuktiPeminjamanPrint peminjaman={lastPeminjaman} />
                </div>
            </Modal>
        </AuthenticatedLayout>
    );
}
