<?php

namespace App\Services;

use App\Models\PembayaranDenda;
use App\Models\Pengaturan;
use App\Models\Pengembalian;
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
}
