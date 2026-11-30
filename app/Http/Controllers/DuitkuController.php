<?php

namespace App\Http\Controllers;

use App\Models\LogAktivitas;
use App\Models\PembayaranDenda;
use App\Models\Pengembalian;
use App\Services\DuitkuService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class DuitkuController extends Controller
{
    public function __construct(protected DuitkuService $duitku) {}

    public function bayarPeminjam(Request $request, int $id_pengembalian)
    {
        $pengembalian = Pengembalian::with('peminjaman')->findOrFail($id_pengembalian);

        if ($pengembalian->peminjaman->id_user !== Auth::id()) {
            abort(403, 'Anda tidak berhak membayar tagihan denda milik pengguna lain.');
        }

        return $this->prosesBuatInvoice($request, $pengembalian, url('/peminjam/riwayat?payment=return'));
    }

    public function bayarPetugas(Request $request, int $id_pengembalian)
    {
        $pengembalian = Pengembalian::with('peminjaman')->findOrFail($id_pengembalian);

        return $this->prosesBuatInvoice($request, $pengembalian, url('/petugas/pengembalian?payment=return'));
    }

    private function prosesBuatInvoice(Request $request, Pengembalian $pengembalian, string $returnUrl)
    {
        $validated = $request->validate([
            'payment_method' => ['required', 'string', 'in:SP,BC,M2,I1,BR'],
        ], [
            'payment_method.required' => 'Pilih metode pembayaran terlebih dahulu.',
        ]);

        if ($pengembalian->status_pembayaran === 'lunas') {
            return back()->with('error', 'Tagihan denda ini sudah berstatus LUNAS.');
        }

        try {
            $pembayaran = $this->duitku->createInvoice($pengembalian, $validated['payment_method'], $returnUrl);

            return Inertia::location($pembayaran->payment_url);
        } catch (\Throwable $e) {
            return back()->with('error', 'Duitku Error: ' . $e->getMessage());
        }
    }

    public function callback(Request $request)
    {
        $merchantCode = (string) $request->input('merchantCode', '');
        $amount = (string) $request->input('amount', '');
        $merchantOrderId = (string) $request->input('merchantOrderId', '');
        $paymentCode = (string) $request->input('paymentCode', 'DUITKU');
        $resultCode = (string) $request->input('resultCode', '');
        $signature = (string) $request->input('signature', '');

        if (! $merchantCode || ! $amount || ! $merchantOrderId || ! $signature) {
            return response()->json(['message' => 'Bad Parameter'], 400);
        }

        if (! $this->duitku->verifyCallbackSignature($merchantCode, $amount, $merchantOrderId, $signature)) {
            return response()->json(['message' => 'Invalid Signature'], 401);
        }

        $pembayaran = PembayaranDenda::where('merchant_order_id', $merchantOrderId)->first();
        if (! $pembayaran) {
            return response()->json(['message' => 'Order not found'], 404);
        }

        $pengembalian = $pembayaran->pengembalian;

        if ($resultCode === '00') {
            $pembayaran->update([
                'status' => 'SUCCESS',
                'raw_callback' => $request->all(),
            ]);

            if ($pengembalian) {
                $pengembalian->update([
                    'status_pembayaran' => 'lunas',
                    'metode_pembayaran' => 'DUITKU_' . $paymentCode,
                    'tgl_bayar' => now(),
                ]);

                LogAktivitas::create([
                    'id_user' => $pengembalian->peminjaman?->id_user,
                    'aktivitas' => 'PEMBAYARAN DENDA LUNAS',
                    'keterangan' => "Denda #KMB-{$pengembalian->id_pengembalian} sebesar Rp" . number_format((float) $pengembalian->denda, 0, ',', '.') . " lunas via DUITKU_{$paymentCode}.",
                ]);
            }
        } else {
            $pembayaran->update([
                'status' => 'FAILED',
                'raw_callback' => $request->all(),
            ]);

            if ($pengembalian && $pengembalian->status_pembayaran !== 'lunas') {
                $pengembalian->update([
                    'status_pembayaran' => 'belum_bayar',
                ]);
            }
        }

        return response()->json(['message' => 'OK'], 200);
    }

    public function cekStatusAtauSimulasi(Request $request, int $id_pengembalian)
    {
        $pengembalian = Pengembalian::with(['peminjaman', 'pembayaranTerakhir'])->findOrFail($id_pengembalian);
        $pembayaran = $pengembalian->pembayaranTerakhir;

        if ($request->boolean('simulate')) {
            if (! $this->duitku->isSandbox()) {
                return back()->with('error', 'Simulasi hanya tersedia pada Mode Sandbox.');
            }

            if ($pembayaran) {
                $pembayaran->update(['status' => 'SUCCESS']);
            }

            $pengembalian->update([
                'status_pembayaran' => 'lunas',
                'metode_pembayaran' => 'DUITKU_SANDBOX_SIM',
                'tgl_bayar' => now(),
            ]);

            LogAktivitas::create([
                'id_user' => Auth::id(),
                'aktivitas' => 'PEMBAYARAN DENDA LUNAS',
                'keterangan' => "Simulasi Sandbox: Denda #KMB-{$pengembalian->id_pengembalian} ditandai LUNAS.",
            ]);

            return back()->with('success', 'Simulasi Sandbox: Pembayaran denda berhasil ditandai LUNAS.');
        }

        if (! $pembayaran) {
            return back()->with('error', 'Belum ada transaksi Duitku yang tercatat untuk tagihan ini.');
        }

        try {
            $res = $this->duitku->checkTransactionStatus($pembayaran->merchant_order_id);
            if (($res['statusCode'] ?? '') === '00') {
                $pembayaran->update(['status' => 'SUCCESS', 'raw_callback' => $res]);
                $pengembalian->update([
                    'status_pembayaran' => 'lunas',
                    'metode_pembayaran' => 'DUITKU_' . ($pembayaran->payment_method ?: 'ONLINE'),
                    'tgl_bayar' => now(),
                ]);

                return back()->with('success', 'Status Duitku terkonfirmasi: LUNAS.');
            }

            return back()->with('error', 'Status Duitku saat ini: ' . ($res['statusMessage'] ?? 'Belum dibayar / Pending'));
        } catch (\Throwable $e) {
            return back()->with('error', 'Gagal memeriksa status ke Duitku: ' . $e->getMessage());
        }
    }
}
