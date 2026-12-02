import { useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import { AlertCircle, CreditCard, QrCode } from 'lucide-react';
import Modal from './Modal';

export default function DuitkuPayModal({ open, onClose, target, endpointPrefix = '/peminjam' }) {
    const { flash } = usePage().props;
    const [method, setMethod] = useState('SP');
    const [submitting, setSubmitting] = useState(false);

    if (!open || !target) return null;

    const nominal = Number(target.denda || 0);
    const vaDisabled = nominal < 10000;

    const formatRupiah = (val) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val || 0);

    const methods = [
        { code: 'SP', name: 'QRIS (ShopeePay / GoPay / OVO / DANA)', badge: 'Instan', isVa: false },
        { code: 'BC', name: 'BCA Virtual Account', badge: 'Min. Rp10rb', isVa: true },
        { code: 'M2', name: 'Mandiri Virtual Account', badge: 'Min. Rp10rb', isVa: true },
        { code: 'I1', name: 'BNI Virtual Account', badge: 'Min. Rp10rb', isVa: true },
        { code: 'BR', name: 'BRI Virtual Account', badge: 'Min. Rp10rb', isVa: true },
    ];

    const handlePay = (e) => {
        e.preventDefault();
        setSubmitting(true);
        router.post(
            `${endpointPrefix}/denda/${target.id_pengembalian}/bayar-duitku`,
            { payment_method: method },
            {
                onFinish: () => setSubmitting(false),
            }
        );
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Bayar Denda via Duitku (#KMB-${String(target.id_pengembalian).padStart(4, '0')})`}
            maxWidth="max-w-md"
        >
            <form onSubmit={handlePay} className="space-y-4">
                {flash?.error && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{flash.error}</span>
                    </div>
                )}

                <div className="p-4 rounded-xl bg-[#F7F8F7] border border-[#E6EAE7] space-y-1 text-xs">
                    <div className="flex justify-between">
                        <span className="text-[#6B7670]">Denda Keterlambatan:</span>
                        <span className="font-semibold">{formatRupiah(target.denda_keterlambat)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-[#6B7670]">Denda Kerusakan:</span>
                        <span className="font-semibold">{formatRupiah(target.denda_kerusakan)}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#E6EAE7] text-sm">
                        <span className="font-bold text-[#111814]">Total Tagihan:</span>
                        <span className="font-bold text-[#176B45]">{formatRupiah(target.denda)}</span>
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B7670]">
                        Pilih Metode Pembayaran Duitku
                    </label>
                    {methods.map((m) => {
                        const disabled = m.isVa && vaDisabled;
                        return (
                            <label
                                key={m.code}
                                className={`flex items-center justify-between p-3 rounded-xl border transition-colors ${
                                    disabled
                                        ? 'border-[#E6EAE7] bg-slate-100 opacity-55 cursor-not-allowed'
                                        : method === m.code
                                        ? 'border-[#176B45] bg-[#E8F3EC]/60 cursor-pointer'
                                        : 'border-[#E6EAE7] hover:bg-[#F7F8F7] cursor-pointer'
                                }`}
                            >
                                <div className="flex items-center gap-2.5">
                                    <input
                                        type="radio"
                                        name="duitku_method"
                                        value={m.code}
                                        disabled={disabled}
                                        checked={method === m.code}
                                        onChange={() => !disabled && setMethod(m.code)}
                                        className="text-[#176B45] focus:ring-[#176B45]"
                                    />
                                    {m.code === 'SP' ? (
                                        <QrCode className="w-4 h-4 text-[#176B45]" />
                                    ) : (
                                        <CreditCard className="w-4 h-4 text-[#176B45]" />
                                    )}
                                    <span className="text-xs font-semibold text-[#111814]">{m.name}</span>
                                </div>
                                <span className="px-2 py-0.5 rounded-full bg-white border border-[#DCE0DD] text-[10px] font-bold text-[#176B45]">
                                    {m.badge}
                                </span>
                            </label>
                        );
                    })}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-full border border-[#DCE0DD] text-xs font-medium"
                    >
                        Batal
                    </button>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="px-5 py-2 rounded-full bg-[#176B45] hover:bg-[#135336] disabled:opacity-50 text-white text-xs font-semibold"
                    >
                        {submitting ? 'Membuat Invoice...' : 'Lanjut ke Pembayaran Duitku'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
