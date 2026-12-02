import { usePage } from '@inertiajs/react';
import { FileText } from 'lucide-react';
import Barcode from 'react-barcode';
import StatusBadge from './StatusBadge';

export default function BuktiPengembalianPrint({ peminjaman }) {
    const { app_settings } = usePage().props;
    if (!peminjaman || !peminjaman.pengembalian) return null;

    const peng = peminjaman.pengembalian;
    const nomorKembali = `KMB-${String(peng.id_pengembalian).padStart(4, '0')}`;
    const nomorPinjam = `PMJ-${String(peminjaman.id_peminjaman).padStart(4, '0')}`;
    const formatRupiah = (val) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

    const formatMetodePembayaran = (code) => {
        const map = {
            TUNAI: 'Tunai',
            TRANSFER: 'Transfer / QRIS Manual',
            SP: 'QRIS (Duitku)',
            DUITKU_SP: 'QRIS (Duitku)',
            BC: 'BCA Virtual Account (Duitku)',
            DUITKU_BC: 'BCA Virtual Account (Duitku)',
            M2: 'Mandiri Virtual Account (Duitku)',
            DUITKU_M2: 'Mandiri Virtual Account (Duitku)',
            I1: 'BNI Virtual Account (Duitku)',
            DUITKU_I1: 'BNI Virtual Account (Duitku)',
            BR: 'BRI Virtual Account (Duitku)',
            DUITKU_BR: 'BRI Virtual Account (Duitku)',
            DUITKU_ONLINE: 'Pembayaran Online (Duitku)',
            DUITKU_SANDBOX_SIM: 'Pembayaran Online (Duitku Sandbox)',
        };
        if (!code) return '-';
        return map[code] || code;
    };

    const adaDenda = Number(peng.denda || 0) > 0;

    return (
        <div className="bg-white border border-slate-300 rounded-xl p-6 sm:p-8 max-w-2xl mx-auto shadow-xs print:shadow-none print:border-0 print:p-0">
            <div className="flex justify-end mb-3 print:hidden">
                <a
                    href={`/bukti/pengembalian/${peminjaman.id_peminjaman}/pdf`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-2xs"
                >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                </a>
            </div>
            {/* Kop Surat */}
            <div className="border-b-2 border-slate-800 pb-4 mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3">
                    {app_settings?.logo_url && (
                        <img src={app_settings.logo_url} alt="Logo" className="w-12 h-12 object-contain shrink-0" />
                    )}
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-widest text-[#176B45]">
                            {app_settings?.nama_instansi || 'SMK PGRI 2 PONOROGO'}
                        </p>
                        <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                            BUKTI PENGEMBALIAN ALAT & KWITANSI DENDA
                        </h2>
                        <p className="text-[11px] text-slate-500">
                            {app_settings?.alamat_instansi || 'Laboratorium Rekayasa Perangkat Lunak (RPL)'}
                            {app_settings?.telp_instansi ? ` • Telp: ${app_settings.telp_instansi}` : ''}
                        </p>
                    </div>
                </div>
                <div className="text-left sm:text-right shrink-0">
                    <p className="text-[11px] text-slate-500 uppercase">No. Pengembalian</p>
                    <p className="text-base font-mono font-bold text-slate-900">#{nomorKembali}</p>
                    <p className="text-[11px] font-mono text-slate-500">Ref. Pinjam #{nomorPinjam}</p>
                </div>
            </div>

            {/* Detail Peminjam & Pengembalian */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6 text-sm">
                <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
                        Data Peminjam
                    </h3>
                    <div className="grid grid-cols-3 gap-1 text-xs">
                        <span className="text-slate-500">Nama</span>
                        <span className="col-span-2 font-semibold text-slate-900">{peminjaman.user?.nama_lengkap}</span>
                        <span className="text-slate-500">NIS / Kelas</span>
                        <span className="col-span-2 text-slate-700">
                            {peminjaman.user?.nis_nip || '-'} / {peminjaman.user?.kelas || '-'}
                        </span>
                        <span className="text-slate-500">No. Telp</span>
                        <span className="col-span-2 text-slate-700">{peminjaman.user?.no_telp || '-'}</span>
                    </div>
                </div>

                <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
                        Detail Pengembalian
                    </h3>
                    <div className="grid grid-cols-3 gap-1 text-xs">
                        <span className="text-slate-500">Jatuh Tempo</span>
                        <span className="col-span-2 font-medium text-slate-900">{peminjaman.tgl_kembali_rencana}</span>
                        <span className="text-slate-500">Tgl Kembali</span>
                        <span className="col-span-2 font-bold text-slate-900">{peng.tgl_kembali}</span>
                        <span className="text-slate-500">Kondisi</span>
                        <span className="col-span-2">
                            <StatusBadge value={peng.kondisi_kembali} />
                        </span>
                        <span className="text-slate-500">Petugas</span>
                        <span className="col-span-2 text-slate-700">{peng.petugas?.nama_lengkap || '-'}</span>
                        {adaDenda && peng.status_pembayaran === 'lunas' && (
                            <>
                                <span className="text-slate-500">Pembayaran</span>
                                <span className="col-span-2 font-bold text-emerald-700">
                                    PEMBAYARAN LUNAS ({formatMetodePembayaran(peng.metode_pembayaran)})
                                </span>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Tabel Alat Dikembalikan */}
            <div className="border border-slate-200 rounded-lg overflow-hidden mb-5">
                <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 text-slate-700 uppercase">
                        <tr>
                            <th className="px-4 py-2.5">Kode Alat</th>
                            <th className="px-4 py-2.5">Nama Alat</th>
                            <th className="px-4 py-2.5">Kategori</th>
                            <th className="px-4 py-2.5 text-center">Jumlah</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr className="border-t border-slate-200">
                            <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                                {peminjaman.alat?.kode_alat}
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-900">
                                {peminjaman.alat?.nama_alat}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                                {peminjaman.alat?.kategori?.nama_kategori || '-'}
                            </td>
                            <td className="px-4 py-3 text-center font-bold text-slate-900">
                                {peminjaman.jumlah} unit
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* Rincian Keterlambatan, Kerusakan & Status Pembayaran Denda */}
            <div className="p-4 rounded-xl border border-slate-300 bg-slate-50 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs space-y-1">
                    <p>
                        Denda Keterlambatan ({peng.hari_terlambat} hari):{' '}
                        <strong>{formatRupiah(peng.denda_keterlambat ?? peng.denda)}</strong>
                    </p>
                    <p>
                        Denda Kerusakan ({peng.kondisi_kembali}):{' '}
                        <strong>{formatRupiah(peng.denda_kerusakan ?? 0)}</strong>
                    </p>
                    <p className="text-base font-bold text-slate-900 pt-1">
                        Total Denda: {formatRupiah(peng.denda)}
                    </p>
                </div>
                <div
                    className={`px-4 py-2.5 rounded-lg border-2 font-bold text-xs uppercase tracking-wider text-center ${
                        !adaDenda
                            ? 'border-emerald-600 text-emerald-700 bg-emerald-50'
                            : peng.status_pembayaran === 'lunas'
                            ? 'border-emerald-600 text-emerald-700 bg-emerald-50'
                            : peng.status_pembayaran === 'menunggu_pembayaran'
                            ? 'border-amber-600 text-amber-700 bg-amber-50'
                            : 'border-rose-600 text-rose-700 bg-rose-50'
                    }`}
                >
                    {!adaDenda ? (
                        'TANPA DENDA'
                    ) : peng.status_pembayaran === 'lunas' ? (
                        <div className="space-y-0.5">
                            <p className="text-sm font-extrabold">PEMBAYARAN LUNAS</p>
                            <p className="text-[11px] font-semibold normal-case tracking-normal">
                                Metode: {formatMetodePembayaran(peng.metode_pembayaran)}
                            </p>
                        </div>
                    ) : peng.status_pembayaran === 'menunggu_pembayaran' ? (
                        'MENUNGGU PEMBAYARAN'
                    ) : (
                        'BELUM LUNAS'
                    )}
                </div>
            </div>

            {/* Barcode */}
            <div className="flex flex-col items-center justify-center py-3 border-y border-dashed border-slate-300 mb-6">
                <Barcode
                    value={peminjaman.alat?.barcode || peminjaman.alat?.kode_alat || nomorKembali}
                    format="CODE128"
                    width={1.5}
                    height={36}
                    fontSize={10}
                />
            </div>

            {/* Tanda Tangan */}
            <div className="grid grid-cols-2 gap-8 text-center text-xs pt-2">
                <div>
                    <p className="text-slate-600 mb-14">Peminjam,</p>
                    <p className="font-semibold text-slate-900 border-t border-slate-400 inline-block px-6 pt-1">
                        {peminjaman.user?.nama_lengkap}
                    </p>
                </div>
                <div>
                    <p className="text-slate-600 mb-14">Petugas Penerima,</p>
                    <p className="font-semibold text-slate-900 border-t border-slate-400 inline-block px-6 pt-1">
                        {peng.petugas?.nama_lengkap || '( ............................ )'}
                    </p>
                </div>
            </div>
        </div>
    );
}
