<?php

namespace App\Http\Controllers;

use App\Models\Kategori;
use App\Models\Peminjaman;
use App\Models\Pengaturan;
use App\Services\DuitkuService;
use App\Support\DbErrorHelper;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PeminjamController extends Controller
{
    public function alat(Request $request): Response
    {
        $query = DB::table('v_inventaris_alat')
            ->join('alat', 'v_inventaris_alat.id_alat', '=', 'alat.id_alat')
            ->select('v_inventaris_alat.*', 'alat.id_kategori', 'alat.gambar', 'alat.keterangan');

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('v_inventaris_alat.nama_alat', 'like', "%{$s}%")
                    ->orWhere('v_inventaris_alat.kode_alat', 'like', "%{$s}%")
                    ->orWhere('v_inventaris_alat.barcode', 'like', "%{$s}%");
            });
        }

        if ($request->filled('kategori')) {
            $query->where('alat.id_kategori', $request->kategori);
        }

        $alatPaginated = $query->orderBy('v_inventaris_alat.nama_alat')->paginate(10)->withQueryString();
        $alatPaginated->getCollection()->transform(function ($row) {
            $row->gambar_url = $row->gambar ? '/storage/' . ltrim($row->gambar, '/') : null;
            return $row;
        });

        $kuotaRow = DB::selectOne('SELECT fn_pinjam_aktif(?) AS aktif', [Auth::id()]);
        $kuotaAktif = (int) ($kuotaRow->aktif ?? 0);
        $settings = Pengaturan::current();

        $totalRiwayat = Peminjaman::where('id_user', Auth::id())->count();
        $totalDenda = DB::table('pengembalian')
            ->join('peminjaman', 'pengembalian.id_peminjaman', '=', 'peminjaman.id_peminjaman')
            ->where('peminjaman.id_user', Auth::id())
            ->sum('pengembalian.denda');

        $sedangBerjalan = Peminjaman::with('alat:id_alat,nama_alat,kode_alat')
            ->where('id_user', Auth::id())
            ->where('status', 'disetujui')
            ->orderBy('tgl_kembali_rencana')
            ->get()
            ->map(function ($p) {
                $sisaHari = Carbon::today()->diffInDays(Carbon::parse($p->tgl_kembali_rencana), false);
                $p->sisa_hari = $sisaHari;
                return $p;
            });

        $lastPeminjaman = session('last_peminjaman_id')
            ? Peminjaman::with(['user:id_user,nama_lengkap,nis_nip,kelas,jurusan,username,no_telp,alamat', 'alat.kategori', 'petugas:id_user,nama_lengkap'])
                ->find(session('last_peminjaman_id'))
            : null;

        return Inertia::render('Peminjam/Alat', [
            'alat' => $alatPaginated,
            'kategoriList' => Kategori::orderBy('nama_kategori')->get(),
            'kuotaAktif' => $kuotaAktif,
            'maksKuota' => (int) $settings->maks_pinjam_aktif,
            'defaultDurasi' => (int) $settings->default_durasi_hari,
            'statsPribadi' => [
                'total_riwayat' => $totalRiwayat,
                'total_denda' => (float) $totalDenda,
                'sedang_berjalan' => $sedangBerjalan,
            ],
            'lastPeminjaman' => $lastPeminjaman,
            'filters' => $request->only(['search', 'kategori']),
        ]);
    }

    public function ajukan(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'id_alat' => ['required', 'integer', 'exists:alat,id_alat'],
            'jumlah' => ['required', 'integer', 'min:1'],
            'tgl_pinjam' => ['required', 'date'],
            'tgl_kembali_rencana' => ['required', 'date', 'after_or_equal:tgl_pinjam'],
        ], [
            'tgl_kembali_rencana.after_or_equal' => 'Tanggal kembali rencana harus sama atau setelah tanggal pinjam.',
        ]);

        try {
            DB::statement('CALL sp_ajukan_peminjaman(?, ?, ?, ?, ?)', [
                Auth::id(),
                $validated['id_alat'],
                $validated['jumlah'],
                $validated['tgl_pinjam'],
                $validated['tgl_kembali_rencana'],
            ]);

            return back()->with('success', 'Pengajuan peminjaman berhasil dikirim dan menunggu persetujuan petugas.');
        } catch (QueryException $e) {
            return back()->with('error', DbErrorHelper::extractMessage($e));
        }
    }

    public function riwayat(Request $request): Response|RedirectResponse
    {
        if ($request->query('payment') === 'return' || $request->filled('merchantOrderId')) {
            $msg = (new DuitkuService())->syncFromReturn($request, Auth::id());
            return redirect()->route('peminjam.riwayat')->with(
                'success',
                $msg ?: 'Anda telah kembali dari halaman pembayaran Duitku.'
            );
        }

        $riwayat = Peminjaman::with(['alat.kategori', 'pengembalian.petugas:id_user,nama_lengkap', 'pengembalian.pembayaranTerakhir', 'petugas:id_user,nama_lengkap'])
            ->where('id_user', Auth::id())
            ->orderByDesc('id_peminjaman')
            ->paginate(10)
            ->withQueryString();

        $kuotaRow = DB::selectOne('SELECT fn_pinjam_aktif(?) AS aktif', [Auth::id()]);

        return Inertia::render('Peminjam/Riwayat', [
            'riwayat' => $riwayat,
            'kuotaAktif' => (int) ($kuotaRow->aktif ?? 0),
            'maksKuota' => 3,
        ]);
    }

    public function cetakBukti(int $id_peminjaman): Response
    {
        $peminjaman = Peminjaman::with([
            'user:id_user,nama_lengkap,nis_nip,kelas,jurusan,username,no_telp,alamat,rfid_uid',
            'alat.kategori',
            'petugas:id_user,nama_lengkap',
            'pengembalian.petugas:id_user,nama_lengkap',
        ])->findOrFail($id_peminjaman);

        if ($peminjaman->id_user !== Auth::id()) {
            abort(403, 'Anda tidak berhak mencetak bukti peminjaman milik pengguna lain.');
        }

        if (! in_array($peminjaman->status, ['disetujui', 'dikembalikan'], true)) {
            abort(403, 'Bukti peminjaman hanya tersedia setelah pengajuan disetujui petugas.');
        }

        return Inertia::render('Peminjam/CetakBukti', [
            'peminjaman' => $peminjaman,
        ]);
    }

    public function cetakBuktiKembali(int $id_peminjaman): Response
    {
        $peminjaman = Peminjaman::with([
            'user:id_user,nama_lengkap,nis_nip,kelas,jurusan,username,no_telp,alamat,rfid_uid',
            'alat.kategori',
            'petugas:id_user,nama_lengkap',
            'pengembalian.petugas:id_user,nama_lengkap',
        ])->findOrFail($id_peminjaman);

        if ($peminjaman->id_user !== Auth::id()) {
            abort(403, 'Anda tidak berhak mencetak bukti pengembalian milik pengguna lain.');
        }

        if (! $peminjaman->pengembalian) {
            abort(404, 'Data pengembalian belum tersedia.');
        }

        return Inertia::render('Peminjam/CetakBuktiKembali', [
            'peminjaman' => $peminjaman,
        ]);
    }
}
