<?php

namespace App\Http\Controllers;

use App\Exports\LaporanPeminjamanExport;
use App\Models\Kategori;
use App\Models\Kelas;
use App\Models\Pengaturan;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;
use Maatwebsite\Excel\Facades\Excel;

class LaporanController extends Controller
{
    private function buildQuery(Request $request)
    {
        $today = Carbon::today()->toDateString();

        $query = DB::table('peminjaman')
            ->join('users', 'peminjaman.id_user', '=', 'users.id_user')
            ->join('alat', 'peminjaman.id_alat', '=', 'alat.id_alat')
            ->join('kategori', 'alat.id_kategori', '=', 'kategori.id_kategori')
            ->leftJoin('pengembalian', 'peminjaman.id_peminjaman', '=', 'pengembalian.id_peminjaman')
            ->select(
                'peminjaman.id_peminjaman',
                'users.nis_nip',
                'users.nama_lengkap as peminjam',
                'users.kelas',
                'alat.kode_alat',
                'alat.nama_alat',
                'kategori.nama_kategori',
                'peminjaman.jumlah',
                'peminjaman.tgl_pinjam',
                'peminjaman.tgl_kembali_rencana',
                'pengembalian.tgl_kembali',
                DB::raw("COALESCE(pengembalian.hari_terlambat, IF(peminjaman.status = 'disetujui' AND peminjaman.tgl_kembali_rencana < '{$today}', DATEDIFF('{$today}', peminjaman.tgl_kembali_rencana), 0)) as hari_terlambat"),
                DB::raw('COALESCE(pengembalian.denda_keterlambat, 0) as denda_keterlambat'),
                DB::raw('COALESCE(pengembalian.denda_kerusakan, 0) as denda_kerusakan'),
                DB::raw('COALESCE(pengembalian.denda, 0) as denda'),
                DB::raw("COALESCE(pengembalian.status_pembayaran, 'tidak_ada_denda') as status_pembayaran"),
                'peminjaman.status'
            );

        $jenis = $request->input('jenis', 'semua');
        if ($jenis === 'aktif') {
            $query->where('peminjaman.status', 'disetujui');
        } elseif ($jenis === 'dikembalikan') {
            $query->where('peminjaman.status', 'dikembalikan');
        }

        if ($jenis === 'terlambat' || $request->boolean('terlambat')) {
            $query->where(function ($q) use ($today) {
                $q->where('pengembalian.hari_terlambat', '>', 0)
                    ->orWhere(function ($q2) use ($today) {
                        $q2->where('peminjaman.status', 'disetujui')
                            ->whereDate('peminjaman.tgl_kembali_rencana', '<', $today);
                    });
            });
        }

        if ($request->filled('nama')) {
            $query->where('users.nama_lengkap', 'like', '%' . trim((string) $request->nama) . '%');
        }

        if ($request->filled('nis')) {
            $query->where('users.nis_nip', 'like', '%' . trim((string) $request->nis) . '%');
        }

        if ($request->filled('tgl_mulai')) {
            $query->whereDate('peminjaman.tgl_pinjam', '>=', $request->tgl_mulai);
        }

        if ($request->filled('tgl_akhir')) {
            $query->whereDate('peminjaman.tgl_pinjam', '<=', $request->tgl_akhir);
        }

        if ($request->filled('kelas')) {
            $query->where('users.kelas', $request->kelas);
        }

        if ($request->filled('kategori')) {
            $query->where('alat.id_kategori', $request->kategori);
        }

        return $query;
    }

    public function index(Request $request): Response
    {
        if (
            ! Schema::hasTable('peminjaman')
            || ! Schema::hasTable('users')
            || ! Schema::hasTable('alat')
            || ! Schema::hasTable('kategori')
            || ! Schema::hasTable('pengembalian')
        ) {
            return Inertia::render('Laporan/Index', [
                'laporan' => new LengthAwarePaginator([], 0, 10, 1, [
                    'path' => $request->url(),
                    'query' => $request->query(),
                ]),
                'totalDenda' => 0,
                'kelasList' => [],
                'kategoriList' => [],
                'filters' => $request->only(['jenis', 'tgl_mulai', 'tgl_akhir', 'kelas', 'kategori', 'nama', 'nis', 'terlambat']),
                'rolePrefix' => Auth::user()->role === 'admin' ? 'admin' : 'petugas',
            ]);
        }

        $baseQuery = $this->buildQuery($request);
        $totalDenda = (float) (clone $baseQuery)->get()->sum('denda');
        $laporan = $baseQuery->orderByDesc('peminjaman.id_peminjaman')->paginate(10)->withQueryString();

        $kelasList = Kelas::where('status', 'aktif')
            ->orderBy('tingkat')
            ->orderBy('nama_kelas')
            ->get(['id_kelas', 'nama_kelas']);

        $kategoriList = Kategori::orderBy('nama_kategori')->get(['id_kategori', 'nama_kategori']);

        return Inertia::render('Laporan/Index', [
            'laporan' => $laporan,
            'totalDenda' => $totalDenda,
            'kelasList' => $kelasList,
            'kategoriList' => $kategoriList,
            'filters' => $request->only(['jenis', 'tgl_mulai', 'tgl_akhir', 'kelas', 'kategori']),
            'rolePrefix' => Auth::user()->role === 'admin' ? 'admin' : 'petugas',
        ]);
    }

    public function exportPdf(Request $request)
    {
        $rows = $this->buildQuery($request)->orderByDesc('peminjaman.id_peminjaman')->get();
        $totalDenda = (float) $rows->sum('denda');
        $settings = Pengaturan::current();

        $logoBase64 = null;
        if ($settings->logo) {
            $fullPath = storage_path('app/public/' . ltrim($settings->logo, '/'));
            if (file_exists($fullPath)) {
                $ext = pathinfo($fullPath, PATHINFO_EXTENSION);
                $logoBase64 = 'data:image/' . $ext . ';base64,' . base64_encode(file_get_contents($fullPath));
            }
        }

        $pdf = Pdf::loadView('pdf.laporan_peminjaman', [
            'rows' => $rows,
            'totalDenda' => $totalDenda,
            'settings' => $settings,
            'logoBase64' => $logoBase64,
            'filters' => $request->only(['jenis', 'tgl_mulai', 'tgl_akhir', 'kelas', 'kategori']),
        ])->setPaper('a4', 'landscape');

        return $pdf->download('Laporan_Peminjaman_Alat.pdf');
    }

    public function exportExcel(Request $request)
    {
        $rows = $this->buildQuery($request)->orderByDesc('peminjaman.id_peminjaman')->get();
        $totalDenda = (float) $rows->sum('denda');
        $settings = Pengaturan::current();

        return Excel::download(
            new LaporanPeminjamanExport($rows, $totalDenda, $settings),
            'Laporan_Peminjaman_Alat.xlsx'
        );
    }
}
