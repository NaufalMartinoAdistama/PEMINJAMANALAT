<?php

namespace App\Http\Controllers;

use App\Models\Peminjaman;
use App\Models\Pengaturan;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\Auth;

class BuktiPdfController extends Controller
{
    private function resolveLogoBase64(Pengaturan $settings): ?string
    {
        if (! $settings->logo) {
            return null;
        }

        $fullPath = storage_path('app/public/' . ltrim($settings->logo, '/'));
        if (! file_exists($fullPath)) {
            return null;
        }

        $ext = pathinfo($fullPath, PATHINFO_EXTENSION);

        return 'data:image/' . $ext . ';base64,' . base64_encode(file_get_contents($fullPath));
    }

    private function formatMetodePembayaran(?string $code): string
    {
        return match ($code) {
            'TUNAI' => 'Tunai',
            'TRANSFER' => 'Transfer / QRIS Manual',
            'SP', 'DUITKU_SP' => 'QRIS (Duitku)',
            'BC', 'DUITKU_BC' => 'BCA Virtual Account (Duitku)',
            'M2', 'DUITKU_M2' => 'Mandiri Virtual Account (Duitku)',
            'I1', 'DUITKU_I1' => 'BNI Virtual Account (Duitku)',
            'BR', 'DUITKU_BR' => 'BRI Virtual Account (Duitku)',
            'DUITKU_ONLINE' => 'Pembayaran Online (Duitku)',
            'DUITKU_SANDBOX_SIM' => 'Pembayaran Online (Duitku Sandbox)',
            default => $code ?: '-',
        };
    }

    public function peminjaman(int $id)
    {
        $peminjaman = Peminjaman::with([
            'user:id_user,nama_lengkap,nis_nip,kelas,jurusan,username,no_telp,alamat',
            'alat.kategori',
            'petugas:id_user,nama_lengkap',
            'pengembalian',
        ])->findOrFail($id);

        if (Auth::user()?->role === 'peminjam' && $peminjaman->id_user !== Auth::id()) {
            abort(403, 'Anda tidak berhak mengunduh bukti peminjaman milik pengguna lain.');
        }

        if (! in_array($peminjaman->status, ['disetujui', 'dikembalikan'], true)) {
            abort(403, 'Bukti peminjaman hanya tersedia setelah pengajuan disetujui petugas.');
        }

        $settings = Pengaturan::current();
        $nomorPinjam = 'PMJ-' . str_pad((string) $peminjaman->id_peminjaman, 4, '0', STR_PAD_LEFT);
        $metodeLabel = $this->formatMetodePembayaran($peminjaman->pengembalian?->metode_pembayaran);

        $pdf = Pdf::loadView('pdf.bukti_peminjaman', [
            'peminjaman' => $peminjaman,
            'nomorPinjam' => $nomorPinjam,
            'metodeLabel' => $metodeLabel,
            'settings' => $settings,
            'logoBase64' => $this->resolveLogoBase64($settings),
        ])->setPaper('a4', 'portrait');

        return $pdf->download("Bukti_Peminjaman_{$nomorPinjam}.pdf");
    }

    public function pengembalian(int $id)
    {
        $peminjaman = Peminjaman::with([
            'user:id_user,nama_lengkap,nis_nip,kelas,jurusan,username,no_telp,alamat',
            'alat.kategori',
            'petugas:id_user,nama_lengkap',
            'pengembalian.petugas:id_user,nama_lengkap',
        ])->findOrFail($id);

        if (Auth::user()?->role === 'peminjam' && $peminjaman->id_user !== Auth::id()) {
            abort(403, 'Anda tidak berhak mengunduh bukti pengembalian milik pengguna lain.');
        }

        if (! $peminjaman->pengembalian) {
            abort(404, 'Data pengembalian belum tersedia.');
        }

        $peng = $peminjaman->pengembalian;
        $settings = Pengaturan::current();
        $nomorKembali = 'KMB-' . str_pad((string) $peng->id_pengembalian, 4, '0', STR_PAD_LEFT);
        $nomorPinjam = 'PMJ-' . str_pad((string) $peminjaman->id_peminjaman, 4, '0', STR_PAD_LEFT);

        $pdf = Pdf::loadView('pdf.bukti_pengembalian', [
            'peminjaman' => $peminjaman,
            'peng' => $peng,
            'nomorKembali' => $nomorKembali,
            'nomorPinjam' => $nomorPinjam,
            'metodeLabel' => $this->formatMetodePembayaran($peng->metode_pembayaran),
            'settings' => $settings,
            'logoBase64' => $this->resolveLogoBase64($settings),
        ])->setPaper('a4', 'portrait');

        return $pdf->download("Bukti_Pengembalian_{$nomorKembali}.pdf");
    }
}
