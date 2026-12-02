<?php

namespace App\Services;

use App\Models\LogAktivitas;
use App\Models\PembayaranDenda;
use App\Models\Pengaturan;
use App\Models\Pengembalian;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;

class DuitkuService
{
    protected string $merchantCode;
    protected string $apiKey;
    protected bool $sandbox;

    public function __construct()
    {
        $settings = Pengaturan::current();
        $this->merchantCode = $settings->duitku_merchant_code ?: env('DUITKU_MERCHANT_CODE', 'DS38804');
        $this->apiKey = $settings->duitku_api_key ?: env('DUITKU_API_KEY', '58a838733e954e29d100fcc9a4a898cd');
        $this->sandbox = (bool) ($settings->duitku_sandbox_mode ?? env('DUITKU_SANDBOX', true));
    }

    public function isSandbox(): bool
    {
        return $this->sandbox;
    }

    protected function inquiryUrl(): string
    {
        return $this->sandbox
            ? 'https://sandbox.duitku.com/webapi/api/merchant/v2/inquiry'
            : 'https://passport.duitku.com/webapi/api/merchant/v2/inquiry';
    }

    protected function statusUrl(): string
    {
        return $this->sandbox
            ? 'https://sandbox.duitku.com/webapi/api/merchant/transactionStatus'
            : 'https://passport.duitku.com/webapi/api/merchant/transactionStatus';
    }

    public function createInvoice(Pengembalian $pengembalian, string $paymentMethod, string $returnUrl): PembayaranDenda
    {
        $pengembalian->loadMissing(['peminjaman.user', 'peminjaman.alat']);
        $user = $pengembalian->peminjaman->user;
        $alat = $pengembalian->peminjaman->alat;

        $paymentAmount = (int) round((float) $pengembalian->denda);
        if ($paymentAmount <= 0) {
            throw new \RuntimeException('Nominal denda harus lebih dari Rp0.');
        }

        $merchantOrderId = 'DNDA-' . $pengembalian->id_pengembalian . '-' . time();
        $signature = md5($this->merchantCode . $merchantOrderId . $paymentAmount . $this->apiKey);

        $email = preg_replace('/[^a-z0-9._-]/i', '', $user->username) . '@labrpl.sch.id';
        $phone = $user->no_telp ?: '081234567890';

        $payload = [
            'merchantCode' => $this->merchantCode,
            'paymentAmount' => $paymentAmount,
            'paymentMethod' => $paymentMethod,
            'merchantOrderId' => $merchantOrderId,
            'productDetails' => "Denda Lab RPL: {$alat->nama_alat} (#PMJ-{$pengembalian->id_peminjaman})",
            'additionalParam' => (string) $pengembalian->id_pengembalian,
            'merchantUserInfo' => $user->username,
            'customerVaName' => $user->nama_lengkap,
            'email' => $email,
            'phoneNumber' => $phone,
            'callbackUrl' => url('/api/duitku/callback'),
            'returnUrl' => $returnUrl,
            'signature' => $signature,
            'expiryPeriod' => 60,
        ];

        $response = Http::timeout(20)->post($this->inquiryUrl(), $payload);
        $body = $response->json();

        if (! $response->successful() || empty($body['paymentUrl'])) {
            $errMsg = $body['Message'] ?? $body['statusMessage'] ?? 'Gagal menghubungi gateway Duitku.';
            throw new \RuntimeException($errMsg);
        }

        $pembayaran = PembayaranDenda::create([
            'id_pengembalian' => $pengembalian->id_pengembalian,
            'merchant_order_id' => $merchantOrderId,
            'reference_duitku' => $body['reference'] ?? null,
            'payment_method' => $paymentMethod,
            'nominal' => $paymentAmount,
            'payment_url' => $body['paymentUrl'],
            'status' => 'PENDING',
        ]);

        $pengembalian->update([
            'status_pembayaran' => 'menunggu_pembayaran',
            'metode_pembayaran' => 'DUITKU_' . $paymentMethod,
        ]);

        return $pembayaran;
    }

    public function verifyCallbackSignature(string $merchantCode, string $amount, string $merchantOrderId, string $signature): bool
    {
        $expected = md5($merchantCode . $amount . $merchantOrderId . $this->apiKey);
        return hash_equals($expected, strtolower($signature));
    }

    public function checkTransactionStatus(string $merchantOrderId): array
    {
        $signature = md5($this->merchantCode . $merchantOrderId . $this->apiKey);

        $response = Http::timeout(15)->post($this->statusUrl(), [
            'merchantCode' => $this->merchantCode,
            'merchantOrderId' => $merchantOrderId,
            'signature' => $signature,
        ]);

        return $response->json() ?? [];
    }

    public function syncFromReturn(Request $request, ?int $onlyUserId = null): ?string
    {
        $orderId = $request->query('merchantOrderId');
        $resultCode = (string) $request->query('resultCode', '');

        $pembayaran = null;
        if ($orderId) {
            $pembayaran = PembayaranDenda::with('pengembalian.peminjaman')
                ->where('merchant_order_id', $orderId)
                ->first();
        } else {
            $q = PembayaranDenda::with('pengembalian.peminjaman')
                ->where('status', 'PENDING')
                ->latest('id_pembayaran');
            if ($onlyUserId) {
                $q->whereHas('pengembalian.peminjaman', fn ($p) => $p->where('id_user', $onlyUserId));
            }
            $pembayaran = $q->first();
        }

        if (! $pembayaran) {
            return null;
        }

        if ($pembayaran->status === 'SUCCESS') {
            return 'Pembayaran denda berhasil dikonfirmasi LUNAS!';
        }

        try {
            $res = $this->checkTransactionStatus($pembayaran->merchant_order_id);
            $isPaid = (($res['statusCode'] ?? '') === '00') || ($this->sandbox && $resultCode === '00');

            if ($isPaid) {
                $pembayaran->update(['status' => 'SUCCESS', 'raw_callback' => $res]);
                $pengembalian = $pembayaran->pengembalian;
                if ($pengembalian && $pengembalian->status_pembayaran !== 'lunas') {
                    $pengembalian->update([
                        'status_pembayaran' => 'lunas',
                        'metode_pembayaran' => 'DUITKU_' . ($pembayaran->payment_method ?: 'ONLINE'),
                        'tgl_bayar' => now(),
                    ]);

                    LogAktivitas::create([
                        'id_user' => Auth::id() ?? $pengembalian->peminjaman?->id_user,
                        'aktivitas' => 'PEMBAYARAN DENDA LUNAS',
                        'keterangan' => "Denda #KMB-{$pengembalian->id_pengembalian} sebesar Rp" . number_format((float) $pengembalian->denda, 0, ',', '.') . " lunas via DUITKU.",
                    ]);
                }

                return 'Pembayaran denda berhasil dikonfirmasi LUNAS!';
            }
        } catch (\Throwable $e) {
            if ($this->sandbox && $resultCode === '00') {
                $pembayaran->update(['status' => 'SUCCESS']);
                $pembayaran->pengembalian?->update([
                    'status_pembayaran' => 'lunas',
                    'metode_pembayaran' => 'DUITKU_' . ($pembayaran->payment_method ?: 'ONLINE'),
                    'tgl_bayar' => now(),
                ]);
                return 'Pembayaran denda berhasil dikonfirmasi LUNAS!';
            }
        }

        return null;
    }
}
