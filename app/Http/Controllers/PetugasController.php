<?php

namespace App\Http\Controllers;

use App\Models\Kategori;
use App\Models\LogAktivitas;
use App\Models\PembayaranDenda;
use App\Models\Peminjaman;
use App\Models\Pengaturan;
use App\Models\Pengembalian;
use App\Models\User;
use App\Services\DuitkuService;
use App\Support\DbErrorHelper;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class PetugasController extends Controller
{
    public function dashboard(): Response
    {
        $antreanMenunggu = Peminjaman::with(['user:id_user,nama_lengkap,username', 'alat:id_alat,kode_alat,nama_alat,stok'])
            ->where('status', 'menunggu')
            ->orderBy('tgl_pengajuan')
            ->get();

        $today = Carbon::today()->toDateString();

        $jatuhTempo = Peminjaman::with(['user:id_user,nama_lengkap,username,no_telp', 'alat:id_alat,kode_alat,barcode,nama_alat'])
            ->where('status', 'disetujui')
            ->whereDate('tgl_kembali_rencana', '<', $today)
            ->orderBy('tgl_kembali_rencana')
            ->get()
            ->map(function ($item) use ($today) {
                $rencana = Carbon::parse($item->tgl_kembali_rencana);
                $hariTerlambat = max(0, $rencana->diffInDays(Carbon::parse($today), false));
                $item->hari_terlambat = $hariTerlambat;
                $item->estimasi_denda = $hariTerlambat * 2000 * $item->jumlah;

                return $item;
            });

        $stokMenipis = DB::table('v_inventaris_alat')
            ->where('stok_tersedia', '<=', 2)
            ->orderBy('stok_tersedia')
            ->get();

        $grafikHarian = collect(range(6, 0))->map(function ($i) {
            $d = Carbon::today()->subDays($i);
            $dateStr = $d->toDateString();
            return [
                'tanggal' => $d->format('d/m'),
                'peminjaman' => Peminjaman::whereDate('tgl_pinjam', $dateStr)->count(),
                'pengembalian' => Pengembalian::whereDate('tgl_kembali', $dateStr)->count(),
            ];
        })->values();

        return Inertia::render('Petugas/Dashboard', [
            'stats' => [
                'jumlah_antrean' => $antreanMenunggu->count(),
                'jumlah_terlambat' => $jatuhTempo->count(),
                'jumlah_dipinjam_aktif' => Peminjaman::where('status', 'disetujui')->count(),
                'jumlah_stok_menipis' => $stokMenipis->count(),
            ],
            'grafikHarian' => $grafikHarian,
            'antreanMenunggu' => $antreanMenunggu->take(5)->values(),
            'jatuhTempo' => $jatuhTempo,
            'stokMenipis' => $stokMenipis,
        ]);
    }

    public function validasi(): Response
    {
        $pengajuan = Peminjaman::with([
            'user:id_user,nama_lengkap,username,rfid_uid,no_telp',
            'alat.kategori',
        ])
            ->where('status', 'menunggu')
            ->orderBy('tgl_pengajuan')
            ->paginate(10)
            ->withQueryString();

        $peminjamList = User::where('role', 'peminjam')
            ->where('status', 'aktif')
            ->orderBy('nama_lengkap')
            ->get(['id_user', 'nama_lengkap', 'username', 'rfid_uid']);

        $lastPeminjaman = session('last_peminjaman_id')
            ? Peminjaman::with([
                'user:id_user,nama_lengkap,nis_nip,kelas,username,no_telp,alamat',
                'alat.kategori',
                'petugas:id_user,nama_lengkap',
            ])->find(session('last_peminjaman_id'))
            : null;

        return Inertia::render('Petugas/Validasi', [
            'pengajuan' => $pengajuan,
            'peminjamList' => $peminjamList,
            'lastPeminjaman' => $lastPeminjaman,
        ]);
    }

    public function setujui(int $id): RedirectResponse
    {
        try {
            $result = DB::select('CALL sp_setujui_peminjaman(?, ?)', [$id, Auth::id()]);
            $pesan = $result[0]->pesan ?? 'Proses selesai.';

            if (str_starts_with($pesan, 'GAGAL:')) {
                return back()->with('error', $pesan);
            }

            return back()
                ->with('success', $pesan)
                ->with('last_peminjaman_id', $id);
        } catch (QueryException $e) {
            return back()->with('error', DbErrorHelper::extractMessage($e));
        }
    }

    public function tolak(Request $request, int $id): RedirectResponse
    {
        $validated = $request->validate([
            'catatan' => ['required', 'string', 'max:255'],
        ], [
            'catatan.required' => 'Alasan penolakan wajib diisi.',
        ]);

        try {
            DB::statement('CALL sp_tolak_peminjaman(?, ?, ?)', [
                $id,
                Auth::id(),
                $validated['catatan'],
            ]);

            return back()->with('success', 'Pengajuan peminjaman berhasil ditolak.');
        } catch (QueryException $e) {
            return back()->with('error', DbErrorHelper::extractMessage($e));
        }
    }

    public function peminjamanManual(): Response
    {
        $settings = Pengaturan::current();

        $peminjamList = User::where('role', 'peminjam')
            ->where('status', 'aktif')
            ->orderBy('nama_lengkap')
            ->get(['id_user', 'nama_lengkap', 'nis_nip', 'kelas', 'jurusan', 'username', 'rfid_uid', 'no_telp'])
            ->map(function ($u) {
                $row = DB::selectOne('SELECT fn_pinjam_aktif(?) AS aktif', [$u->id_user]);
                $u->kuota_aktif = (int) ($row->aktif ?? 0);
                return $u;
            });

        $alatList = DB::table('v_inventaris_alat')
            ->join('alat', 'v_inventaris_alat.id_alat', '=', 'alat.id_alat')
            ->where('v_inventaris_alat.stok_tersedia', '>', 0)
            ->select('v_inventaris_alat.*', 'alat.gambar')
            ->orderBy('v_inventaris_alat.nama_alat')
            ->get()
            ->map(function ($row) {
                $row->gambar_url = $row->gambar ? '/storage/' . ltrim($row->gambar, '/') : null;
                return $row;
            });

        $lastPeminjaman = session('last_peminjaman_id')
            ? Peminjaman::with(['user:id_user,nama_lengkap,nis_nip,kelas,jurusan,username,no_telp,alamat', 'alat.kategori', 'petugas:id_user,nama_lengkap'])
                ->find(session('last_peminjaman_id'))
            : null;

        return Inertia::render('Petugas/PeminjamanManual', [
            'peminjamList' => $peminjamList,
            'alatList' => $alatList,
            'lastPeminjaman' => $lastPeminjaman,
            'maksKuota' => (int) $settings->maks_pinjam_aktif,
            'defaultDurasi' => (int) $settings->default_durasi_hari,
        ]);
    }

    public function storePeminjamanManual(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'id_user' => ['required', 'integer', 'exists:users,id_user'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.id_alat' => ['required', 'integer', 'exists:alat,id_alat'],
            'items.*.jumlah' => ['required', 'integer', 'min:1'],
            'tgl_pinjam' => ['required', 'date'],
            'tgl_kembali_rencana' => ['required', 'date', 'after_or_equal:tgl_pinjam'],
            'catatan' => ['nullable', 'string', 'max:255'],
        ], [
            'id_user.required' => 'Siswa/peminjam wajib dipilih.',
            'items.required' => 'Pilih minimal 1 alat yang akan dipinjam.',
            'tgl_kembali_rencana.after_or_equal' => 'Tanggal kembali harus sama atau setelah tanggal pinjam.',
        ]);

        try {
            $lastId = null;

            DB::transaction(function () use ($validated, &$lastId) {
                foreach ($validated['items'] as $item) {
                    DB::statement('CALL sp_ajukan_peminjaman(?, ?, ?, ?, ?)', [
                        $validated['id_user'],
                        $item['id_alat'],
                        $item['jumlah'],
                        $validated['tgl_pinjam'],
                        $validated['tgl_kembali_rencana'],
                    ]);

                    $baru = Peminjaman::where('id_user', $validated['id_user'])
                        ->orderByDesc('id_peminjaman')
                        ->first();

                    if (! $baru) {
                        throw new \RuntimeException('Gagal membuat transaksi peminjaman.');
                    }

                    $res = DB::select('CALL sp_setujui_peminjaman(?, ?)', [$baru->id_peminjaman, Auth::id()]);
                    $pesan = $res[0]->pesan ?? '';
                    if (str_starts_with($pesan, 'GAGAL:')) {
                        throw new \RuntimeException($pesan);
                    }

                    if (! empty($validated['catatan'])) {
                        $baru->update(['catatan' => $validated['catatan']]);
                    }

                    $lastId = $baru->id_peminjaman;
                }
            });

            return back()
                ->with('success', 'Peminjaman manual berhasil diproses dan langsung disetujui.')
                ->with('last_peminjaman_id', $lastId);
        } catch (QueryException $e) {
            return back()->with('error', DbErrorHelper::extractMessage($e));
        } catch (\RuntimeException $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function pengembalian(Request $request): Response|RedirectResponse
    {
        if ($request->query('payment') === 'return' || $request->filled('merchantOrderId')) {
            $msg = (new DuitkuService())->syncFromReturn($request);
            $lastId = null;

            if ($request->filled('merchantOrderId')) {
                $pembayaran = PembayaranDenda::where('merchant_order_id', $request->input('merchantOrderId'))
                    ->with('pengembalian')
                    ->first();
                $lastId = $pembayaran?->pengembalian?->id_peminjaman;
            }

            $redirect = redirect()->route('petugas.pengembalian')->with(
                'success',
                $msg ?: 'Anda telah kembali dari halaman pembayaran Duitku.'
            );

            if ($lastId) {
                $redirect->with('last_pengembalian_id', $lastId);
            }

            return $redirect;
        }

        $query = Peminjaman::with([
            'user:id_user,nama_lengkap,nis_nip,kelas,username,rfid_uid,no_telp,alamat',
            'alat.kategori',
            'petugas:id_user,nama_lengkap',
        ])->where('status', 'disetujui');

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->whereHas('user', fn ($u) => $u->where('nama_lengkap', 'like', "%{$s}%")
                    ->orWhere('username', 'like', "%{$s}%")
                    ->orWhere('rfid_uid', $s))
                    ->orWhereHas('alat', fn ($a) => $a->where('kode_alat', 'like', "%{$s}%")
                        ->orWhere('barcode', 'like', "%{$s}%")
                        ->orWhere('nama_alat', 'like', "%{$s}%"));
            });
        }

        $peminjamanAktif = $query->orderBy('tgl_kembali_rencana')->paginate(10)->withQueryString();

        $peminjamList = User::where('role', 'peminjam')
            ->where('status', 'aktif')
            ->orderBy('nama_lengkap')
            ->get(['id_user', 'nama_lengkap', 'username', 'rfid_uid']);

        $lastPengembalian = session('last_pengembalian_id')
            ? Peminjaman::with(['user:id_user,nama_lengkap,nis_nip,kelas,username,no_telp,alamat', 'alat.kategori', 'petugas:id_user,nama_lengkap', 'pengembalian.petugas:id_user,nama_lengkap'])
                ->find(session('last_pengembalian_id'))
            : null;

        $tagihanDenda = Pengembalian::with([
            'peminjaman.user:id_user,nama_lengkap,nis_nip,kelas,username,no_telp',
            'peminjaman.alat:id_alat,kode_alat,nama_alat',
            'pembayaranTerakhir',
        ])
            ->where('denda', '>', 0)
            ->orderByDesc('id_pengembalian')
            ->limit(25)
            ->get();

        return Inertia::render('Petugas/Pengembalian', [
            'peminjamanAktif' => $peminjamanAktif,
            'peminjamList' => $peminjamList,
            'lastPengembalian' => $lastPengembalian,
            'tagihanDenda' => $tagihanDenda,
            'filters' => $request->only(['search']),
        ]);
    }

    public function cariSiswaRfid(string $rfid_uid): JsonResponse
    {
        $uid = trim($rfid_uid);
        $user = User::where('rfid_uid', $uid)->first();

        if (! $user) {
            return response()->json([
                'found' => false,
                'message' => "Kartu RFID (UID: {$uid}) belum terdaftar pada akun manapun.",
            ], 404);
        }

        $kuotaRow = DB::selectOne('SELECT fn_pinjam_aktif(?) AS aktif', [$user->id_user]);
        $totalDenda = DB::table('pengembalian')
            ->join('peminjaman', 'pengembalian.id_peminjaman', '=', 'peminjaman.id_peminjaman')
            ->where('peminjaman.id_user', $user->id_user)
            ->sum('pengembalian.denda');

        return response()->json([
            'found' => true,
            'siswa' => [
                'id_user' => $user->id_user,
                'nama_lengkap' => $user->nama_lengkap,
                'nis_nip' => $user->nis_nip,
                'kelas' => $user->kelas,
                'jurusan' => $user->jurusan,
                'jenis_kelamin' => $user->jenis_kelamin,
                'username' => $user->username,
                'role' => $user->role,
                'no_telp' => $user->no_telp,
                'alamat' => $user->alamat,
                'rfid_uid' => $user->rfid_uid,
                'status' => $user->status,
                'kuota_aktif' => (int) ($kuotaRow->aktif ?? 0),
                'total_denda' => (float) $totalDenda,
            ],
        ]);
    }

    public function bindRfid(Request $request, int $id): RedirectResponse
    {
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'rfid_uid' => ['required', 'string', 'max:50'],
        ], [
            'rfid_uid.required' => 'UID kartu RFID wajib diisi/di-tap.',
        ]);

        $uid = trim($validated['rfid_uid']);
        $existingOwner = User::where('rfid_uid', $uid)
            ->where('id_user', '!=', $user->id_user)
            ->first();

        if ($existingOwner) {
            return back()->with('error', "Kartu RFID ini sudah terdaftar pada akun: {$existingOwner->nama_lengkap} (@{$existingOwner->username}).");
        }

        $user->update(['rfid_uid' => $uid]);

        LogAktivitas::create([
            'id_user' => Auth::id(),
            'aktivitas' => 'BIND KARTU RFID',
            'keterangan' => "Petugas menautkan kartu RFID (UID: {$uid}) ke akun {$user->nama_lengkap} (@{$user->username}).",
        ]);

        return back()->with('success', "Kartu RFID berhasil ditautkan ke {$user->nama_lengkap} (@{$user->username}).");
    }

    public function prosesPengembalian(Request $request, int $id): HttpResponse|RedirectResponse
    {
        $validated = $request->validate([
            'tgl_kembali' => ['required', 'date'],
            'kondisi_kembali' => ['required', Rule::in(['baik', 'rusak ringan', 'rusak berat'])],
            'denda_kerusakan_override' => ['nullable', 'numeric', 'min:0'],
            'metode_pembayaran' => ['nullable', 'string', Rule::in(['TUNAI', 'TRANSFER', 'SP', 'BC', 'M2', 'I1', 'BR', 'BELUM_BAYAR'])],
        ]);

        try {
            $result = DB::select('CALL sp_proses_pengembalian(?, ?, ?, ?)', [
                $id,
                Auth::id(),
                $validated['tgl_kembali'],
                $validated['kondisi_kembali'],
            ]);

            if (isset($result[0]->pesan) && str_starts_with($result[0]->pesan, 'GAGAL:')) {
                return back()->with('error', $result[0]->pesan);
            }

            $settings = Pengaturan::current();
            $peminjaman = Peminjaman::findOrFail($id);
            $pengembalian = Pengembalian::where('id_peminjaman', $id)->firstOrFail();

            $hari = (int) $pengembalian->hari_terlambat;
            $dendaTerlambat = $hari * (int) $peminjaman->jumlah * (int) $settings->tarif_denda_per_hari;

            $dendaKerusakan = 0;
            if (isset($validated['denda_kerusakan_override']) && $validated['denda_kerusakan_override'] !== null && $validated['denda_kerusakan_override'] !== '') {
                $dendaKerusakan = (float) $validated['denda_kerusakan_override'];
            } elseif ($validated['kondisi_kembali'] === 'rusak ringan') {
                $dendaKerusakan = (int) $peminjaman->jumlah * (int) ($settings->tarif_denda_rusak_ringan ?? 25000);
            } elseif ($validated['kondisi_kembali'] === 'rusak berat') {
                $dendaKerusakan = (int) $peminjaman->jumlah * (int) ($settings->tarif_denda_rusak_berat ?? 100000);
            }

            $totalDenda = $dendaTerlambat + $dendaKerusakan;
            $metodeDipilih = $validated['metode_pembayaran'] ?? 'BELUM_BAYAR';
            $dendaFmt = number_format($totalDenda, 0, ',', '.');

            if ($totalDenda <= 0) {
                $pengembalian->update([
                    'denda_keterlambat' => 0,
                    'denda_kerusakan' => 0,
                    'denda' => 0,
                    'status_pembayaran' => 'tidak_ada_denda',
                    'metode_pembayaran' => null,
                ]);

                return back()
                    ->with('success', 'Pengembalian berhasil diproses. Tidak ada denda.')
                    ->with('last_pengembalian_id', $id);
            }

            if (in_array($metodeDipilih, ['TUNAI', 'TRANSFER'], true)) {
                $pengembalian->update([
                    'denda_keterlambat' => $dendaTerlambat,
                    'denda_kerusakan' => $dendaKerusakan,
                    'denda' => $totalDenda,
                    'status_pembayaran' => 'lunas',
                    'metode_pembayaran' => $metodeDipilih,
                    'tgl_bayar' => now(),
                ]);

                LogAktivitas::create([
                    'id_user' => Auth::id(),
                    'aktivitas' => 'PEMBAYARAN DENDA ' . $metodeDipilih,
                    'keterangan' => "Petugas memproses pengembalian & menerima pembayaran denda ({$metodeDipilih}) #KMB-{$pengembalian->id_pengembalian} sebesar Rp{$dendaFmt}.",
                ]);

                return back()
                    ->with('success', "Pengembalian berhasil & Pembayaran Denda ({$metodeDipilih}) sebesar Rp{$dendaFmt} tercatat LUNAS.")
                    ->with('last_pengembalian_id', $id);
            }

            $pengembalian->update([
                'denda_keterlambat' => $dendaTerlambat,
                'denda_kerusakan' => $dendaKerusakan,
                'denda' => $totalDenda,
                'status_pembayaran' => 'belum_bayar',
            ]);

            if (in_array($metodeDipilih, ['SP', 'BC', 'M2', 'I1', 'BR'], true)) {
                try {
                    $pembayaran = (new DuitkuService())->createInvoice(
                        $pengembalian,
                        $metodeDipilih,
                        url('/petugas/pengembalian?payment=return')
                    );

                    return Inertia::location($pembayaran->payment_url);
                } catch (\Throwable $e) {
                    return back()
                        ->with('error', 'Pengembalian tersimpan, namun gagal membuat invoice Duitku: ' . $e->getMessage())
                        ->with('last_pengembalian_id', $id);
                }
            }

            return back()
                ->with('success', "Pengembalian berhasil diproses. Terlambat: {$hari} hari, Total Denda: Rp{$dendaFmt} (Belum Lunas).")
                ->with('last_pengembalian_id', $id);
        } catch (QueryException $e) {
            return back()->with('error', DbErrorHelper::extractMessage($e));
        }
    }

    public function bayarTunai(int $id_pengembalian): RedirectResponse
    {
        $pengembalian = Pengembalian::with('peminjaman')->findOrFail($id_pengembalian);

        if ($pengembalian->status_pembayaran === 'lunas') {
            return back()->with('error', 'Tagihan denda ini sudah berstatus lunas.');
        }

        $pengembalian->update([
            'status_pembayaran' => 'lunas',
            'metode_pembayaran' => 'TUNAI',
            'tgl_bayar' => now(),
        ]);

        LogAktivitas::create([
            'id_user' => Auth::id(),
            'aktivitas' => 'PEMBAYARAN DENDA TUNAI',
            'keterangan' => "Petugas menerima pembayaran tunai denda #KMB-{$pengembalian->id_pengembalian} sebesar Rp" . number_format((float) $pengembalian->denda, 0, ',', '.'),
        ]);

        return back()->with('success', 'Pembayaran denda tunai berhasil dicatat sebagai LUNAS.');
    }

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

        if ($request->filled('kondisi')) {
            $query->where('v_inventaris_alat.kondisi', $request->kondisi);
        }

        $alatPaginated = $query->orderBy('v_inventaris_alat.nama_alat')->paginate(10)->withQueryString();
        $alatPaginated->getCollection()->transform(function ($row) {
            $row->gambar_url = $row->gambar ? asset('storage/' . ltrim($row->gambar, '/')) : null;
            return $row;
        });

        return Inertia::render('Petugas/Alat', [
            'alat' => $alatPaginated,
            'kategoriList' => Kategori::orderBy('nama_kategori')->get(),
            'filters' => $request->only(['search', 'kategori', 'kondisi']),
        ]);
    }

    public function riwayat(Request $request): Response
    {
        $query = Peminjaman::with([
            'user:id_user,nama_lengkap,nis_nip,kelas,username,no_telp,alamat',
            'alat.kategori',
            'petugas:id_user,nama_lengkap',
            'pengembalian.petugas:id_user,nama_lengkap',
        ]);

        if ($request->filled('search')) {
            $s = trim((string) $request->search);
            $query->where(function ($q) use ($s) {
                $q->whereHas('user', fn ($u) => $u->where('nama_lengkap', 'like', "%{$s}%")
                    ->orWhere('username', 'like', "%{$s}%")
                    ->orWhere('nis_nip', 'like', "%{$s}%"))
                    ->orWhereHas('alat', fn ($a) => $a->where('nama_alat', 'like', "%{$s}%")
                        ->orWhere('kode_alat', 'like', "%{$s}%")
                        ->orWhere('barcode', 'like', "%{$s}%"));
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $riwayat = $query->orderByDesc('id_peminjaman')->paginate(10)->withQueryString();

        return Inertia::render('Petugas/Riwayat', [
            'riwayat' => $riwayat,
            'filters' => $request->only(['search', 'status']),
        ]);
    }
}
