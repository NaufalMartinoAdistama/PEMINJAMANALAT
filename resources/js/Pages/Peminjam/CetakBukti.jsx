import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import BuktiPeminjamanPrint from '../../Components/BuktiPeminjamanPrint';

export default function CetakBukti({ peminjaman }) {
    return (
        <AuthenticatedLayout title="Cetak Bukti Peminjaman">
            <Head title={`Bukti Peminjaman #PMJ-${String(peminjaman.id_peminjaman).padStart(4, '0')}`} />

            <div className="max-w-2xl mx-auto mb-4 flex items-center justify-between print:hidden">
                <Link
                    href="/peminjam/riwayat"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Riwayat</span>
                </Link>

                <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#176B45] hover:bg-[#135336] text-white text-xs font-semibold shadow-xs"
                >
                    <Printer className="w-4 h-4" />
                    <span>Print / Simpan PDF</span>
                </button>
            </div>

            <BuktiPeminjamanPrint peminjaman={peminjaman} />
        </AuthenticatedLayout>
    );
}
