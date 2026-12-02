<?php

namespace App\Http\Controllers;

use App\Models\Alat;
use App\Models\Kategori;
use App\Models\Kelas;
use App\Models\LogAktivitas;
use App\Models\Peminjaman;
use App\Models\Pengaturan;
use App\Models\Pengembalian;
use App\Models\User;
use App\Support\DbErrorHelper;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminController extends Controller
{
    private function emptyPaginator(Request $request, int $perPage = 10): LengthAwarePaginator
    {
        return new LengthAwarePaginator([], 0, $perPage, 1, [
            'path' => $request->url(),
            'query' => $request->query(),
        ]);
    }

    public function dashboard(): Response
    {
        if (
            ! Schema::hasView('v_inventaris_alat')
            || ! Schema::hasTable('peminjaman')
            || ! Schema::hasTable('pengembalian')
            || ! Schema::hasTable('users')
            || ! Schema::hasTable('log_aktivitas')
        ) {
            return Inertia::render('Admin/Dashboard', [
                'stats' => [
                    'total_jenis_alat' => 0,
                    'total_aset' => 0,
                    'stok_tersedia' => 0,
                    'sedang_dipinjam' => 0,
                    'transaksi_bulan_ini' => 0,
                    'transaksi_bulan_lalu' => 0,
                    'peminjaman_aktif' => 0,
                    'menunggu_validasi' => 0,
                    'terlambat_count' => 0,
                    'total_denda' => 0,
                    'users_per_role' => [
                        'admin' => 0,
                        'petugas' => 0,
                        'peminjam' => 0,
                    ],
                ],
                'trenBulanan' => [],
                'topAlat' => [],
                'perKelas' => [],
                'kondisiAlat' => [],
                'logTerbaru' => [],
                'jatuhTempo' => [],
            ]);
        }

        $inventaris = DB::table('v_inventaris_alat')->get();
        $today = Carbon::today()->toDateString();
        $bulanIni = Carbon::now()->format('Y-m');
        $bulanLalu = Carbon::now()->subMonth()->format('Y-m');

        $transaksiBulanIni = Peminjaman::whereRaw("DATE_FORMAT(tgl_pengajuan, '%Y-%m') = ?", [$bulanIni])->count();
        $transaksiBulanLalu = Peminjaman::whereRaw("DATE_FORMAT(tgl_pengajuan, '%Y-%m') = ?", [$bulanLalu])->count();

        $terlambatList = Peminjaman::with(['user:id_user,nama_lengkap,kelas,no_telp', 'alat:id_alat,kode_alat,nama_alat'])
            ->where('status', 'disetujui')
            ->whereDate('tgl_kembali_rencana', '<', $today)
            ->orderBy('tgl_kembali_rencana')
            ->get();

        $stats = [
            'total_jenis_alat' => $inventaris->count(),
            'total_aset' => (int) $inventaris->sum('total_aset'),
            'stok_tersedia' => (int) $inventaris->sum('stok_tersedia'),
            'sedang_dipinjam' => (int) $inventaris->sum('sedang_dipinjam'),
            'transaksi_bulan_ini' => $transaksiBulanIni,
            'transaksi_bulan_lalu' => $transaksiBulanLalu,
            'peminjaman_aktif' => Peminjaman::where('status', 'disetujui')->count(),
            'menunggu_validasi' => Peminjaman::where('status', 'menunggu')->count(),
            'terlambat_count' => $terlambatList->count(),
            'total_denda' => (float) Pengembalian::sum('denda'),
            'users_per_role' => [
                'admin' => User::where('role', 'admin')->count(),
                'petugas' => User::where('role', 'petugas')->count(),
                'peminjam' => User::where('role', 'peminjam')->count(),
            ],
        ];

        // 1. Tren Peminjaman & Pengembalian (12 bulan terakhir)
        $pinjamBulanan = Peminjaman::select(
            DB::raw("DATE_FORMAT(tgl_pinjam, '%Y-%m') as bulan"),
            DB::raw('COUNT(*) as total')
        )->groupBy('bulan')->pluck('total', 'bulan');

        $kembaliBulanan = Pengembalian::select(
            DB::raw("DATE_FORMAT(tgl_kembali, '%Y-%m') as bulan"),
            DB::raw('COUNT(*) as total')
        )->groupBy('bulan')->pluck('total', 'bulan');

        $trenBulanan = collect(range(11, 0))->map(function ($i) use ($pinjamBulanan, $kembaliBulanan) {
            $m = Carbon::now()->subMonths($i);
            $key = $m->format('Y-m');
            return [
                'bulan' => $m->translatedFormat('M Y'),
                'peminjaman' => (int) ($pinjamBulanan[$key] ?? 0),
                'pengembalian' => (int) ($kembaliBulanan[$key] ?? 0),
            ];
        })->values();

        // 2. Top 5 Alat Paling Sering Dipinjam
        $topAlat = DB::table('peminjaman')
            ->join('alat', 'peminjaman.id_alat', '=', 'alat.id_alat')
            ->select('alat.nama_alat', DB::raw('COUNT(*) as frekuensi'), DB::raw('SUM(peminjaman.jumlah) as total_unit'))
            ->groupBy('alat.id_alat', 'alat.nama_alat')
            ->orderByDesc('frekuensi')
            ->limit(5)
            ->get();

        // 3. Statistik Peminjaman per Kelas
        $perKelas = DB::table('peminjaman')
            ->join('users', 'peminjaman.id_user', '=', 'users.id_user')
            ->select(DB::raw("COALESCE(NULLIF(users.kelas, ''), 'Umum/Lainnya') as kelas"), DB::raw('COUNT(*) as total'))
            ->groupBy('kelas')
            ->orderByDesc('total')
            ->limit(8)
            ->get();

        // 4. Proporsi Kondisi Alat
        $kondisiRaw = Alat::select('kondisi', DB::raw('COUNT(*) as total'))
            ->groupBy('kondisi')
            ->pluck('total', 'kondisi');
        $kondisiAlat = [
            ['name' => 'Baik', 'value' => (int) ($kondisiRaw['baik'] ?? 0)],
            ['name' => 'Rusak Ringan', 'value' => (int) ($kondisiRaw['rusak ringan'] ?? 0)],
            ['name' => 'Rusak Berat', 'value' => (int) ($kondisiRaw['rusak berat'] ?? 0)],
        ];

        $logTerbaru = LogAktivitas::with('user:id_user,nama_lengkap,username,role')
            ->orderByDesc('id_log')
            ->limit(8)
            ->get();

        return Inertia::render('Admin/Dashboard', [
            'stats' => $stats,
            'trenBulanan' => $trenBulanan,
            'topAlat' => $topAlat,
            'perKelas' => $perKelas,
            'kondisiAlat' => $kondisiAlat,
            'logTerbaru' => $logTerbaru,
            'jatuhTempo' => $terlambatList->take(6)->values(),
        ]);
    }

    // ==================== KELOLA USERS ====================
    public function users(Request $request): Response
    {
        if (! Schema::hasTable('users')) {
            return Inertia::render('Admin/Users', [
                'users' => $this->emptyPaginator($request),
                'kelasList' => [],
                'filters' => $request->only(['search', 'role', 'status']),
            ]);
        }

        $query = User::query();

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('nama_lengkap', 'like', "%{$s}%")
                    ->orWhere('username', 'like', "%{$s}%")
                    ->orWhere('nis_nip', 'like', "%{$s}%")
                    ->orWhere('kelas', 'like', "%{$s}%")
                    ->orWhere('rfid_uid', 'like', "%{$s}%");
            });
        }

        if ($request->filled('role')) {
            $query->where('role', $request->role);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $users = $query->orderByDesc('id_user')->paginate(10)->withQueryString();
        $kelasList = Schema::hasTable('kelas')
            ? Kelas::where('status', 'aktif')
                ->orderBy('tingkat')
                ->orderBy('nama_kelas')
                ->get(['id_kelas', 'nama_kelas', 'tingkat'])
            : collect();

        return Inertia::render('Admin/Users', [
            'users' => $users,
            'kelasList' => $kelasList,
            'filters' => $request->only(['search', 'role', 'status']),
        ]);
    }

    public function storeUser(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'nama_lengkap' => ['required', 'string', 'max:100'],
            'nis_nip' => ['nullable', 'string', 'max:30'],
            'kelas' => ['nullable', 'string', 'max:30'],
            'jurusan' => ['nullable', 'string', 'max:50'],
            'jenis_kelamin' => ['nullable', Rule::in(['L', 'P'])],
            'username' => ['required', 'string', 'max:50', 'unique:users,username'],
            'rfid_uid' => ['nullable', 'string', 'max:50'],
            'password' => ['required', 'string', 'min:6'],
            'role' => ['required', Rule::in(['admin', 'petugas', 'peminjam'])],
            'no_telp' => ['nullable', 'string', 'max:15'],
            'alamat' => ['nullable', 'string', 'max:500'],
            'status' => ['required', Rule::in(['aktif', 'nonaktif'])],
        ]);

        $rfidUid = isset($validated['rfid_uid']) && trim($validated['rfid_uid']) !== ''
            ? trim($validated['rfid_uid'])
            : null;

        if ($rfidUid !== null) {
            $existingOwner = User::where('rfid_uid', $rfidUid)->first();
            if ($existingOwner) {
                return back()->withErrors([
                    'rfid_uid' => "Kartu RFID ini sudah terdaftar pada akun: {$existingOwner->nama_lengkap} (@{$existingOwner->username}).",
                ])->withInput();
            }
        }

        User::create([
            'nama_lengkap' => $validated['nama_lengkap'],
            'nis_nip' => $validated['nis_nip'] ?? null,
            'kelas' => $validated['kelas'] ?? null,
            'jurusan' => $validated['jurusan'] ?: 'Rekayasa Perangkat Lunak',
            'jenis_kelamin' => $validated['jenis_kelamin'] ?: null,
            'username' => $validated['username'],
            'rfid_uid' => $rfidUid,
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
            'no_telp' => $validated['no_telp'] ?? null,
            'alamat' => $validated['alamat'] ?? null,
            'status' => $validated['status'],
        ]);

        return back()->with('success', 'User baru berhasil ditambahkan.');
    }

    public function updateUser(Request $request, int $id): RedirectResponse
    {
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'nama_lengkap' => ['required', 'string', 'max:100'],
            'nis_nip' => ['nullable', 'string', 'max:30'],
            'kelas' => ['nullable', 'string', 'max:30'],
            'jurusan' => ['nullable', 'string', 'max:50'],
            'jenis_kelamin' => ['nullable', Rule::in(['L', 'P'])],
            'username' => ['required', 'string', 'max:50', Rule::unique('users', 'username')->ignore($user->id_user, 'id_user')],
            'rfid_uid' => ['nullable', 'string', 'max:50'],
            'role' => ['required', Rule::in(['admin', 'petugas', 'peminjam'])],
            'no_telp' => ['nullable', 'string', 'max:15'],
            'alamat' => ['nullable', 'string', 'max:500'],
            'status' => ['required', Rule::in(['aktif', 'nonaktif'])],
        ]);

        $rfidUid = isset($validated['rfid_uid']) && trim($validated['rfid_uid']) !== ''
            ? trim($validated['rfid_uid'])
            : null;

        if ($rfidUid !== null) {
            $existingOwner = User::where('rfid_uid', $rfidUid)
                ->where('id_user', '!=', $user->id_user)
                ->first();
            if ($existingOwner) {
                return back()->withErrors([
                    'rfid_uid' => "Kartu RFID ini sudah terdaftar pada akun: {$existingOwner->nama_lengkap} (@{$existingOwner->username}).",
                ])->withInput();
            }
        }

        $validated['rfid_uid'] = $rfidUid;
        $validated['jenis_kelamin'] = $validated['jenis_kelamin'] ?: null;
        $user->update($validated);

        return back()->with('success', 'Data user berhasil diperbarui.');
    }

    public function unbindRfidUser(int $id): RedirectResponse
    {
        $user = User::findOrFail($id);
        $user->update(['rfid_uid' => null]);

        return back()->with('success', "Kartu RFID pada akun @{$user->username} berhasil dilepas.");
    }

    public function resetPasswordUser(Request $request, int $id): RedirectResponse
    {
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'password' => ['required', 'string', 'min:6'],
        ]);

        $user->update([
            'password' => Hash::make($validated['password']),
        ]);

        return back()->with('success', "Password user {$user->username} berhasil direset.");
    }

    public function destroyUser(int $id): RedirectResponse
    {
        $user = User::findOrFail($id);

        if ($user->id_user === Auth::id()) {
            return back()->with('error', 'Tidak dapat menghapus akun Anda sendiri yang sedang aktif.');
        }

        try {
            $user->delete();
            return back()->with('success', 'User berhasil dihapus.');
        } catch (QueryException $e) {
            return back()->with('error', 'User tidak dapat dihapus karena masih memiliki data transaksi terkait.');
        }
    }

    // ==================== KELOLA KATEGORI ====================
    public function kategori(Request $request): Response
    {
        if (! Schema::hasTable('kategori') || ! Schema::hasTable('alat')) {
            return Inertia::render('Admin/Kategori', [
                'kategori' => $this->emptyPaginator($request),
                'filters' => $request->only(['search']),
            ]);
        }

        $query = Kategori::withCount('alat');

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where('nama_kategori', 'like', "%{$s}%");
        }

        $kategori = $query->orderBy('nama_kategori')->paginate(10)->withQueryString();

        return Inertia::render('Admin/Kategori', [
            'kategori' => $kategori,
            'filters' => $request->only(['search']),
        ]);
    }

    public function storeKategori(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'nama_kategori' => ['required', 'string', 'max:50', 'unique:kategori,nama_kategori'],
            'deskripsi' => ['nullable', 'string', 'max:255'],
        ]);

        Kategori::create($validated);

        return back()->with('success', 'Kategori berhasil ditambahkan.');
    }

    public function updateKategori(Request $request, int $id): RedirectResponse
    {
        $kat = Kategori::findOrFail($id);

        $validated = $request->validate([
            'nama_kategori' => ['required', 'string', 'max:50', Rule::unique('kategori', 'nama_kategori')->ignore($kat->id_kategori, 'id_kategori')],
            'deskripsi' => ['nullable', 'string', 'max:255'],
        ]);

        $kat->update($validated);

        return back()->with('success', 'Kategori berhasil diperbarui.');
    }

    public function destroyKategori(int $id): RedirectResponse
    {
        $kat = Kategori::findOrFail($id);

        try {
            $kat->delete();
            return back()->with('success', 'Kategori berhasil dihapus.');
        } catch (QueryException $e) {
            return back()->with('error', 'Kategori tidak dapat dihapus karena masih digunakan oleh data alat.');
        }
    }

    // ==================== KELOLA ALAT & BARCODE ====================
    public function alat(Request $request): Response
    {
        if (! Schema::hasTable('alat') || ! Schema::hasView('v_inventaris_alat')) {
            return Inertia::render('Admin/Alat', [
                'alat' => $this->emptyPaginator($request),
                'kategoriList' => [],
                'allAlatForPrint' => [],
                'filters' => $request->only(['search', 'kategori', 'kondisi']),
            ]);
        }

        $query = DB::table('v_inventaris_alat')
            ->join('alat', 'v_inventaris_alat.id_alat', '=', 'alat.id_alat')
            ->select(
                'v_inventaris_alat.*',
                'alat.id_kategori',
                'alat.gambar',
                'alat.keterangan'
            );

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

        $alat = $query->orderByDesc('v_inventaris_alat.id_alat')->paginate(10)->withQueryString();
        $alat->getCollection()->transform(function ($row) {
            $row->gambar_url = $row->gambar ? '/storage/' . ltrim($row->gambar, '/') : null;
            return $row;
        });

        $kategoriList = Schema::hasTable('kategori')
            ? Kategori::orderBy('nama_kategori')->get()
            : collect();
        $allAlatForPrint = DB::table('v_inventaris_alat')
            ->select('id_alat', 'kode_alat', 'barcode', 'nama_alat', 'stok_tersedia', 'total_aset')
            ->orderBy('nama_alat')
            ->get();

        return Inertia::render('Admin/Alat', [
            'alat' => $alat,
            'kategoriList' => $kategoriList,
            'allAlatForPrint' => $allAlatForPrint,
            'filters' => $request->only(['search', 'kategori', 'kondisi']),
        ]);
    }

    public function storeAlat(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'id_kategori' => ['required', 'exists:kategori,id_kategori'],
            'kode_alat' => ['required', 'string', 'max:20', 'unique:alat,kode_alat'],
            'barcode' => ['nullable', 'string', 'max:30', 'unique:alat,barcode'],
            'nama_alat' => ['required', 'string', 'max:100'],
            'gambar' => ['nullable', 'image', 'mimes:jpeg,jpg,png,webp', 'max:2048'],
            'stok' => ['required', 'integer', 'min:0'],
            'kondisi' => ['required', Rule::in(['baik', 'rusak ringan', 'rusak berat'])],
            'keterangan' => ['nullable', 'string', 'max:255'],
        ], [
            'kode_alat.unique' => 'Kode alat sudah digunakan oleh alat lain.',
            'barcode.unique' => 'Kode barcode tersebut sudah terdaftar pada alat lain.',
            'gambar.image' => 'File harus berupa gambar (JPG, PNG, WebP).',
            'gambar.max' => 'Ukuran gambar maksimal 2 MB.',
        ]);

        $gambarPath = $request->hasFile('gambar')
            ? $request->file('gambar')->store('alat', 'public')
            : null;

        try {
            // Jika barcode kosong, trigger trg_alat_bi_barcode akan mengisinya otomatis sama dengan kode_alat
            Alat::create([
                'id_kategori' => $validated['id_kategori'],
                'kode_alat' => $validated['kode_alat'],
                'barcode' => $validated['barcode'] ?: null,
                'nama_alat' => $validated['nama_alat'],
                'gambar' => $gambarPath,
                'stok' => $validated['stok'],
                'kondisi' => $validated['kondisi'],
                'keterangan' => $validated['keterangan'] ?? null,
            ]);

            return back()->with('success', 'Data alat berhasil ditambahkan.');
        } catch (QueryException $e) {
            if ($gambarPath) {
                Storage::disk('public')->delete($gambarPath);
            }
            return back()->with('error', DbErrorHelper::extractMessage($e));
        }
    }

    public function updateAlat(Request $request, int $id): RedirectResponse
    {
        $alat = Alat::findOrFail($id);

        $validated = $request->validate([
            'id_kategori' => ['required', 'exists:kategori,id_kategori'],
            'kode_alat' => ['required', 'string', 'max:20', Rule::unique('alat', 'kode_alat')->ignore($alat->id_alat, 'id_alat')],
            'barcode' => ['nullable', 'string', 'max:30', Rule::unique('alat', 'barcode')->ignore($alat->id_alat, 'id_alat')],
            'nama_alat' => ['required', 'string', 'max:100'],
            'gambar' => ['nullable', 'image', 'mimes:jpeg,jpg,png,webp', 'max:2048'],
            'stok' => ['required', 'integer', 'min:0'],
            'kondisi' => ['required', Rule::in(['baik', 'rusak ringan', 'rusak berat'])],
            'keterangan' => ['nullable', 'string', 'max:255'],
        ], [
            'kode_alat.unique' => 'Kode alat sudah digunakan oleh alat lain.',
            'barcode.unique' => 'Kode barcode tersebut sudah terdaftar pada alat lain.',
            'gambar.image' => 'File harus berupa gambar (JPG, PNG, WebP).',
            'gambar.max' => 'Ukuran gambar maksimal 2 MB.',
        ]);

        $gambarPath = $alat->gambar;
        if ($request->hasFile('gambar')) {
            if ($alat->gambar) {
                Storage::disk('public')->delete($alat->gambar);
            }
            $gambarPath = $request->file('gambar')->store('alat', 'public');
        }

        try {
            $alat->update([
                'id_kategori' => $validated['id_kategori'],
                'kode_alat' => $validated['kode_alat'],
                'barcode' => $validated['barcode'] ?: $validated['kode_alat'],
                'nama_alat' => $validated['nama_alat'],
                'gambar' => $gambarPath,
                'stok' => $validated['stok'],
                'kondisi' => $validated['kondisi'],
                'keterangan' => $validated['keterangan'] ?? null,
            ]);

            return back()->with('success', 'Data alat berhasil diperbarui.');
        } catch (QueryException $e) {
            return back()->with('error', DbErrorHelper::extractMessage($e));
        }
    }

    public function destroyAlat(int $id): RedirectResponse
    {
        $alat = Alat::findOrFail($id);
        $oldGambar = $alat->gambar;

        try {
            $alat->delete();
            if ($oldGambar) {
                Storage::disk('public')->delete($oldGambar);
            }
            return back()->with('success', 'Data alat berhasil dihapus.');
        } catch (QueryException $e) {
            return back()->with('error', 'Alat tidak dapat dihapus karena masih memiliki riwayat peminjaman.');
        }
    }

    public function exportLabelPdf(Request $request)
    {
        $validated = $request->validate([
            'labels' => ['required', 'array', 'min:1'],
            'labels.*.nama_alat' => ['required', 'string'],
            'labels.*.uniqueId' => ['required', 'string'],
            'labels.*.scanCode' => ['required', 'string'],
            'labels.*.barcode_img' => ['nullable', 'string'],
            'panel_color' => ['nullable', 'string', 'max:20'],
            'show_barcode' => ['nullable', 'boolean'],
        ]);

        $settings = Pengaturan::current();
        $logoBase64 = null;
        if ($settings->logo) {
            $fullPath = storage_path('app/public/' . ltrim($settings->logo, '/'));
            if (file_exists($fullPath)) {
                $ext = pathinfo($fullPath, PATHINFO_EXTENSION);
                $logoBase64 = 'data:image/' . $ext . ';base64,' . base64_encode(file_get_contents($fullPath));
            }
        }

        $pdf = Pdf::loadView('pdf.label_barcode', [
            'labels' => $validated['labels'],
            'panelColor' => $validated['panel_color'] ?? '#DC2626',
            'showBarcode' => (bool) ($validated['show_barcode'] ?? true),
            'settings' => $settings,
            'logoBase64' => $logoBase64,
        ])->setPaper('a4', 'portrait');

        return $pdf->download('Label_Barcode_Aset.pdf');
    }

    // ==================== KELOLA TRANSAKSI & LAPORAN ====================
    public function transaksi(Request $request): Response
    {
        if (
            ! Schema::hasTable('peminjaman')
            || ! Schema::hasView('v_laporan_peminjaman')
            || ! Schema::hasTable('alat')
            || ! Schema::hasTable('pengembalian')
        ) {
            return Inertia::render('Admin/Transaksi', [
                'transaksi' => $this->emptyPaginator($request),
                'receiptMap' => [],
                'filters' => $request->only(['search', 'status']),
            ]);
        }

        $query = DB::table('v_laporan_peminjaman')
            ->join('peminjaman', 'v_laporan_peminjaman.id_peminjaman', '=', 'peminjaman.id_peminjaman')
            ->join('alat', 'peminjaman.id_alat', '=', 'alat.id_alat')
            ->leftJoin('pengembalian', 'peminjaman.id_peminjaman', '=', 'pengembalian.id_peminjaman')
            ->select(
                'v_laporan_peminjaman.*',
                'alat.kode_alat',
                'alat.barcode',
                'peminjaman.catatan',
                'pengembalian.hari_terlambat',
                'pengembalian.kondisi_kembali'
            );

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('v_laporan_peminjaman.peminjam', 'like', "%{$s}%")
                    ->orWhere('v_laporan_peminjaman.nama_alat', 'like', "%{$s}%")
                    ->orWhere('alat.kode_alat', 'like', "%{$s}%");
            });
        }

        if ($request->filled('status')) {
            $query->where('v_laporan_peminjaman.status', $request->status);
        }

        $transaksi = $query->orderByDesc('v_laporan_peminjaman.id_peminjaman')->paginate(10)->withQueryString();

        $receiptMap = Peminjaman::with([
            'user:id_user,nama_lengkap,nis_nip,kelas,username,no_telp,alamat',
            'alat.kategori',
            'petugas:id_user,nama_lengkap',
            'pengembalian.petugas:id_user,nama_lengkap',
        ])
            ->whereIn('id_peminjaman', $transaksi->pluck('id_peminjaman'))
            ->get()
            ->keyBy('id_peminjaman');

        return Inertia::render('Admin/Transaksi', [
            'transaksi' => $transaksi,
            'receiptMap' => $receiptMap,
            'filters' => $request->only(['search', 'status']),
        ]);
    }

    public function setujuiTransaksi(int $id): RedirectResponse
    {
        try {
            $result = DB::select('CALL sp_setujui_peminjaman(?, ?)', [$id, Auth::id()]);
            $pesan = $result[0]->pesan ?? 'Proses selesai.';

            if (str_starts_with($pesan, 'GAGAL:')) {
                return back()->with('error', $pesan);
            }

            return back()->with('success', $pesan);
        } catch (QueryException $e) {
            return back()->with('error', DbErrorHelper::extractMessage($e));
        }
    }

    public function tolakTransaksi(Request $request, int $id): RedirectResponse
    {
        $validated = $request->validate([
            'catatan' => ['required', 'string', 'max:255'],
        ]);

        try {
            DB::statement('CALL sp_tolak_peminjaman(?, ?, ?)', [$id, Auth::id(), $validated['catatan']]);
            return back()->with('success', 'Pengajuan peminjaman berhasil ditolak.');
        } catch (QueryException $e) {
            return back()->with('error', DbErrorHelper::extractMessage($e));
        }
    }

    public function kembalikanTransaksi(Request $request, int $id): RedirectResponse
    {
        $validated = $request->validate([
            'tgl_kembali' => ['required', 'date'],
            'kondisi_kembali' => ['required', Rule::in(['baik', 'rusak ringan', 'rusak berat'])],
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

            $denda = number_format((float) ($result[0]->denda ?? 0), 0, ',', '.');
            $hari = (int) ($result[0]->hari_terlambat ?? 0);

            return back()->with('success', "Pengembalian berhasil diproses. Terlambat: {$hari} hari, Denda: Rp{$denda}.");
        } catch (QueryException $e) {
            return back()->with('error', DbErrorHelper::extractMessage($e));
        }
    }

    public function exportLaporan(Request $request): StreamedResponse
    {
        $query = DB::table('v_laporan_peminjaman');
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        $rows = $query->orderByDesc('id_peminjaman')->get();

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="laporan-peminjaman-alat-rpl.csv"',
        ];

        return response()->stream(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fprintf($out, chr(0xEF) . chr(0xBB) . chr(0xBF));
            fputcsv($out, ['ID', 'Peminjam', 'Nama Alat', 'Kategori', 'Jumlah', 'Tgl Pinjam', 'Tgl Kembali Rencana', 'Tgl Kembali', 'Denda (Rp)', 'Status']);
            foreach ($rows as $row) {
                fputcsv($out, [
                    $row->id_peminjaman,
                    $row->peminjam,
                    $row->nama_alat,
                    $row->nama_kategori,
                    $row->jumlah,
                    $row->tgl_pinjam,
                    $row->tgl_kembali_rencana,
                    $row->tgl_kembali ?? '-',
                    $row->denda ?? 0,
                    $row->status,
                ]);
            }
            fclose($out);
        }, 200, $headers);
    }

    // ==================== LOG AKTIVITAS ====================
    public function logAktivitas(Request $request): Response
    {
        if (! Schema::hasTable('log_aktivitas') || ! Schema::hasTable('users')) {
            return Inertia::render('Admin/LogAktivitas', [
                'logs' => $this->emptyPaginator($request),
                'aktivitasList' => [],
                'filters' => $request->only(['search', 'aktivitas']),
            ]);
        }

        $query = LogAktivitas::with('user:id_user,nama_lengkap,username,role');

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('aktivitas', 'like', "%{$s}%")
                    ->orWhere('keterangan', 'like', "%{$s}%");
            });
        }

        if ($request->filled('aktivitas')) {
            $query->where('aktivitas', $request->aktivitas);
        }

        $logs = $query->orderByDesc('id_log')->paginate(10)->withQueryString();
        $aktivitasList = LogAktivitas::select('aktivitas')->distinct()->orderBy('aktivitas')->pluck('aktivitas');

        return Inertia::render('Admin/LogAktivitas', [
            'logs' => $logs,
            'aktivitasList' => $aktivitasList,
            'filters' => $request->only(['search', 'aktivitas']),
        ]);
    }

    // ==================== PENGATURAN SISTEM & MASTER KELAS ====================
    public function pengaturan(): Response
    {
        if (! Schema::hasTable('pengaturan')) {
            return Inertia::render('Admin/Pengaturan', [
                'pengaturan' => [
                    'nama_aplikasi' => 'Inventaris Lab RPL (Mode Recovery)',
                    'subjudul_aplikasi' => 'Database Kosong',
                    'nama_instansi' => 'Laboratorium RPL',
                    'alamat_instansi' => '',
                    'telp_instansi' => '',
                    'nama_kepala_lab' => '',
                    'nip_kepala_lab' => '',
                    'tarif_denda_per_hari' => 2000,
                    'tarif_denda_rusak_ringan' => 25000,
                    'tarif_denda_rusak_berat' => 100000,
                    'maks_pinjam_aktif' => 3,
                    'default_durasi_hari' => 7,
                ],
                'kelasList' => [],
            ]);
        }

        $pengaturan = Pengaturan::current();
        $kelasList = Schema::hasTable('kelas')
            ? Kelas::orderBy('tingkat')->orderBy('nama_kelas')->get()
            : collect();

        return Inertia::render('Admin/Pengaturan', [
            'pengaturan' => $pengaturan,
            'kelasList' => $kelasList,
        ]);
    }

    public function updatePengaturan(Request $request): RedirectResponse
    {
        $pengaturan = Pengaturan::firstOrCreate(['id_pengaturan' => 1]);

        $validated = $request->validate([
            'nama_aplikasi' => ['required', 'string', 'max:100'],
            'subjudul_aplikasi' => ['nullable', 'string', 'max:150'],
            'nama_instansi' => ['required', 'string', 'max:150'],
            'alamat_instansi' => ['nullable', 'string', 'max:500'],
            'telp_instansi' => ['nullable', 'string', 'max:30'],
            'nama_kepala_lab' => ['nullable', 'string', 'max:100'],
            'nip_kepala_lab' => ['nullable', 'string', 'max:50'],
            'logo' => ['nullable', 'image', 'mimes:jpeg,jpg,png,svg,webp', 'max:2048'],
            'tarif_denda_per_hari' => ['required', 'integer', 'min:0'],
            'tarif_denda_rusak_ringan' => ['required', 'integer', 'min:0'],
            'tarif_denda_rusak_berat' => ['required', 'integer', 'min:0'],
            'maks_pinjam_aktif' => ['required', 'integer', 'min:1', 'max:20'],
            'default_durasi_hari' => ['required', 'integer', 'min:1', 'max:30'],
            'duitku_merchant_code' => ['nullable', 'string', 'max:50'],
            'duitku_api_key' => ['nullable', 'string', 'max:100'],
            'duitku_sandbox_mode' => ['nullable', 'boolean'],
        ]);

        $logoPath = $pengaturan->logo;
        if ($request->hasFile('logo')) {
            if ($pengaturan->logo) {
                Storage::disk('public')->delete($pengaturan->logo);
            }
            $logoPath = $request->file('logo')->store('logo', 'public');
        }

        $pengaturan->update([
            'nama_aplikasi' => $validated['nama_aplikasi'],
            'subjudul_aplikasi' => $validated['subjudul_aplikasi'] ?? null,
            'nama_instansi' => $validated['nama_instansi'],
            'alamat_instansi' => $validated['alamat_instansi'] ?? null,
            'telp_instansi' => $validated['telp_instansi'] ?? null,
            'nama_kepala_lab' => $validated['nama_kepala_lab'] ?? null,
            'nip_kepala_lab' => $validated['nip_kepala_lab'] ?? null,
            'logo' => $logoPath,
            'tarif_denda_per_hari' => $validated['tarif_denda_per_hari'],
            'tarif_denda_rusak_ringan' => $validated['tarif_denda_rusak_ringan'],
            'tarif_denda_rusak_berat' => $validated['tarif_denda_rusak_berat'],
            'maks_pinjam_aktif' => $validated['maks_pinjam_aktif'],
            'default_durasi_hari' => $validated['default_durasi_hari'],
            'duitku_merchant_code' => $validated['duitku_merchant_code'] ?: 'DS38804',
            'duitku_api_key' => $validated['duitku_api_key'] ?: $pengaturan->duitku_api_key,
            'duitku_sandbox_mode' => $request->boolean('duitku_sandbox_mode'),
        ]);

        LogAktivitas::create([
            'id_user' => Auth::id(),
            'aktivitas' => 'UPDATE PENGATURAN SISTEM',
            'keterangan' => "Admin memperbarui pengaturan aplikasi ({$pengaturan->nama_aplikasi} - {$pengaturan->nama_instansi}).",
        ]);

        return back()->with('success', 'Pengaturan sistem berhasil disimpan.');
    }

    public function resetLogo(): RedirectResponse
    {
        $pengaturan = Pengaturan::first();
        if ($pengaturan && $pengaturan->logo) {
            Storage::disk('public')->delete($pengaturan->logo);
            $pengaturan->update(['logo' => null]);
        }

        return back()->with('success', 'Logo aplikasi berhasil direset ke default.');
    }

    public function storeKelas(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'nama_kelas' => ['required', 'string', 'max:30', 'unique:kelas,nama_kelas'],
            'tingkat' => ['required', Rule::in(['X', 'XI', 'XII', 'Lainnya'])],
            'status' => ['required', Rule::in(['aktif', 'nonaktif'])],
        ]);

        Kelas::create($validated);

        return back()->with('success', "Kelas {$validated['nama_kelas']} berhasil ditambahkan.");
    }

    public function updateKelas(Request $request, int $id): RedirectResponse
    {
        $kelas = Kelas::findOrFail($id);

        $validated = $request->validate([
            'nama_kelas' => ['required', 'string', 'max:30', Rule::unique('kelas', 'nama_kelas')->ignore($kelas->id_kelas, 'id_kelas')],
            'tingkat' => ['required', Rule::in(['X', 'XI', 'XII', 'Lainnya'])],
            'status' => ['required', Rule::in(['aktif', 'nonaktif'])],
        ]);

        $kelas->update($validated);

        return back()->with('success', "Kelas {$kelas->nama_kelas} berhasil diperbarui.");
    }

    public function destroyKelas(int $id): RedirectResponse
    {
        $kelas = Kelas::findOrFail($id);
        $kelas->delete();

        return back()->with('success', "Kelas {$kelas->nama_kelas} berhasil dihapus.");
    }
}
