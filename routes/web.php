<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\BackupController;
use App\Http\Controllers\BuktiPdfController;
use App\Http\Controllers\DuitkuController;
use App\Http\Controllers\LaporanController;
use App\Http\Controllers\PeminjamController;
use App\Http\Controllers\PetugasController;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    $alatList = DB::table('v_inventaris_alat')
        ->join('alat', 'v_inventaris_alat.id_alat', '=', 'alat.id_alat')
        ->select('v_inventaris_alat.*', 'alat.id_kategori', 'alat.gambar', 'alat.keterangan')
        ->orderBy('v_inventaris_alat.nama_alat')
        ->get()
        ->map(function ($row) {
            $row->gambar_url = $row->gambar ? '/storage/' . ltrim($row->gambar, '/') : null;
            return $row;
        });

    $kategoriList = DB::table('kategori')->orderBy('nama_kategori')->get();

    return Inertia::render('Welcome', [
        'alatList' => $alatList,
        'kategoriList' => $kategoriList,
        'stats' => [
            'total_aset' => (int) $alatList->sum('total_aset'),
            'total_jenis_alat' => $alatList->count(),
            'total_kategori' => $kategoriList->count(),
        ],
    ]);
})->name('welcome');

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthenticatedSessionController::class, 'create'])->name('login');
    Route::post('/login', [AuthenticatedSessionController::class, 'store'])->name('login.store');
    Route::post('/login/rfid', [AuthenticatedSessionController::class, 'loginRfid'])->name('login.rfid');
    Route::get('/register', [AuthenticatedSessionController::class, 'showRegister'])->name('register');
    Route::post('/register', [AuthenticatedSessionController::class, 'register'])->name('register.store');
});

Route::post('/logout', [AuthenticatedSessionController::class, 'destroy'])
    ->middleware('auth')
    ->name('logout');

// ==================== ROLE: ADMIN ====================
Route::middleware(['auth', 'role:admin'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('/dashboard', [AdminController::class, 'dashboard'])->name('dashboard');

        Route::get('/users', [AdminController::class, 'users'])->name('users');
        Route::post('/users', [AdminController::class, 'storeUser'])->name('users.store');
        Route::put('/users/{id}', [AdminController::class, 'updateUser'])->name('users.update');
        Route::post('/users/{id}/reset-password', [AdminController::class, 'resetPasswordUser'])->name('users.reset-password');
        Route::patch('/users/{id}/unbind-rfid', [AdminController::class, 'unbindRfidUser'])->name('users.unbind-rfid');
        Route::delete('/users/{id}', [AdminController::class, 'destroyUser'])->name('users.destroy');

        Route::get('/kategori', [AdminController::class, 'kategori'])->name('kategori');
        Route::post('/kategori', [AdminController::class, 'storeKategori'])->name('kategori.store');
        Route::put('/kategori/{id}', [AdminController::class, 'updateKategori'])->name('kategori.update');
        Route::delete('/kategori/{id}', [AdminController::class, 'destroyKategori'])->name('kategori.destroy');

        Route::get('/alat', [AdminController::class, 'alat'])->name('alat');
        Route::post('/alat', [AdminController::class, 'storeAlat'])->name('alat.store');
        Route::post('/alat/label-pdf', [AdminController::class, 'exportLabelPdf'])->name('alat.label-pdf');
        Route::put('/alat/{id}', [AdminController::class, 'updateAlat'])->name('alat.update');
        Route::delete('/alat/{id}', [AdminController::class, 'destroyAlat'])->name('alat.destroy');

        Route::get('/transaksi', [AdminController::class, 'transaksi'])->name('transaksi');
        Route::post('/transaksi/{id}/setujui', [AdminController::class, 'setujuiTransaksi'])->name('transaksi.setujui');
        Route::post('/transaksi/{id}/tolak', [AdminController::class, 'tolakTransaksi'])->name('transaksi.tolak');
        Route::post('/transaksi/{id}/kembalikan', [AdminController::class, 'kembalikanTransaksi'])->name('transaksi.kembalikan');
        Route::get('/transaksi/export', [AdminController::class, 'exportLaporan'])->name('transaksi.export');

        Route::get('/log-aktivitas', [AdminController::class, 'logAktivitas'])->name('log-aktivitas');

        Route::get('/pengaturan', [AdminController::class, 'pengaturan'])->name('pengaturan');
        Route::post('/pengaturan', [AdminController::class, 'updatePengaturan'])->name('pengaturan.update');
        Route::delete('/pengaturan/logo', [AdminController::class, 'resetLogo'])->name('pengaturan.reset-logo');
        Route::post('/pengaturan/kelas', [AdminController::class, 'storeKelas'])->name('pengaturan.kelas.store');
        Route::put('/pengaturan/kelas/{id}', [AdminController::class, 'updateKelas'])->name('pengaturan.kelas.update');
        Route::delete('/pengaturan/kelas/{id}', [AdminController::class, 'destroyKelas'])->name('pengaturan.kelas.destroy');

        Route::get('/laporan', [LaporanController::class, 'index'])->name('laporan');
        Route::get('/laporan/export/pdf', [LaporanController::class, 'exportPdf'])->name('laporan.export.pdf');
        Route::get('/laporan/export/excel', [LaporanController::class, 'exportExcel'])->name('laporan.export.excel');

        Route::get('/backup-restore', [BackupController::class, 'index'])->name('backup.index');
        Route::get('/backup-restore/download', [BackupController::class, 'backup'])->name('backup.download');
        Route::post('/backup-restore/upload', [BackupController::class, 'restore'])->name('backup.upload');
        Route::post('/backup-restore/wipe', [BackupController::class, 'wipe'])->name('backup.wipe');
    });

// ==================== ROLE: PETUGAS ====================
Route::middleware(['auth', 'role:petugas'])
    ->prefix('petugas')
    ->name('petugas.')
    ->group(function () {
        Route::get('/dashboard', [PetugasController::class, 'dashboard'])->name('dashboard');
        Route::get('/peminjaman-baru', [PetugasController::class, 'peminjamanManual'])->name('peminjaman-manual');
        Route::post('/peminjaman-baru', [PetugasController::class, 'storePeminjamanManual'])->name('peminjaman-manual.store');
        Route::get('/validasi', [PetugasController::class, 'validasi'])->name('validasi');
        Route::post('/validasi/{id}/setujui', [PetugasController::class, 'setujui'])->name('validasi.setujui');
        Route::post('/validasi/{id}/tolak', [PetugasController::class, 'tolak'])->name('validasi.tolak');
        Route::get('/pengembalian', [PetugasController::class, 'pengembalian'])->name('pengembalian');
        Route::post('/pengembalian/{id}/proses', [PetugasController::class, 'prosesPengembalian'])->name('pengembalian.proses');
        Route::get('/riwayat', [PetugasController::class, 'riwayat'])->name('riwayat');
        Route::get('/alat', [PetugasController::class, 'alat'])->name('alat');
        Route::get('/cari-siswa-rfid/{rfid_uid}', [PetugasController::class, 'cariSiswaRfid'])->name('cari-siswa-rfid');
        Route::patch('/users/{id}/bind-rfid', [PetugasController::class, 'bindRfid'])->name('users.bind-rfid');

        Route::get('/laporan', [LaporanController::class, 'index'])->name('laporan');
        Route::get('/laporan/export/pdf', [LaporanController::class, 'exportPdf'])->name('laporan.export.pdf');
        Route::get('/laporan/export/excel', [LaporanController::class, 'exportExcel'])->name('laporan.export.excel');

        Route::post('/denda/{id_pengembalian}/bayar-tunai', [PetugasController::class, 'bayarTunai'])->name('denda.tunai');
        Route::post('/denda/{id_pengembalian}/bayar-duitku', [DuitkuController::class, 'bayarPetugas'])->name('denda.duitku');
        Route::post('/denda/{id_pengembalian}/cek-status', [DuitkuController::class, 'cekStatusAtauSimulasi'])->name('denda.cek');
    });

// ==================== ROLE: PEMINJAM ====================
Route::middleware(['auth', 'role:peminjam'])
    ->prefix('peminjam')
    ->name('peminjam.')
    ->group(function () {
        Route::get('/alat', [PeminjamController::class, 'alat'])->name('alat');
        Route::post('/ajukan', [PeminjamController::class, 'ajukan'])->name('ajukan');
        Route::get('/riwayat', [PeminjamController::class, 'riwayat'])->name('riwayat');
        Route::get('/cetak-bukti/{id_peminjaman}', [PeminjamController::class, 'cetakBukti'])->name('cetak-bukti');
        Route::get('/cetak-pengembalian/{id_peminjaman}', [PeminjamController::class, 'cetakBuktiKembali'])->name('cetak-pengembalian');
        Route::post('/denda/{id_pengembalian}/bayar-duitku', [DuitkuController::class, 'bayarPeminjam'])->name('denda.bayar');
        Route::post('/denda/{id_pengembalian}/cek-status', [DuitkuController::class, 'cekStatusAtauSimulasi'])->name('denda.cek');
    });

// ==================== PDF BUKTI (AUTH) ====================
Route::middleware('auth')->group(function () {
    Route::get('/bukti/peminjaman/{id}/pdf', [BuktiPdfController::class, 'peminjaman'])->name('bukti.peminjaman.pdf');
    Route::get('/bukti/pengembalian/{id}/pdf', [BuktiPdfController::class, 'pengembalian'])->name('bukti.pengembalian.pdf');
});

// ==================== WEBHOOK DUITKU (CSRF EXEMPT) ====================
Route::post('/api/duitku/callback', [DuitkuController::class, 'callback'])->name('duitku.callback');
