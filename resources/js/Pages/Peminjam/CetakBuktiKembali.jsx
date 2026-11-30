import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import BuktiPengembalianPrint from '../../Components/BuktiPengembalianPrint';

export default function CetakBuktiKembali({ peminjaman }) {
    return (
        <AuthenticatedLayout title="Cetak Bukti Pengembalian">
            <Head title={`Bukti Pengembalian #KMB-${String(peminjaman.pengembalian?.id_pengembalian || '').padStart(4, '0')}`} />

            <div className="max-w-2xl mx-auto mb-4 flex items-center justify-between print:hidden">
                <Link
                    href="/peminjam/riwayat"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E6EAE7] bg-white hover:bg-[#E8F3EC] text-[#135336] text-xs font-medium"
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

            <BuktiPengembalianPrint peminjaman={peminjaman} />
        </AuthenticatedLayout>
    );
}
