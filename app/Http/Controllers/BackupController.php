<?php

namespace App\Http\Controllers;

use App\Models\LogAktivitas;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class BackupController extends Controller
{
    private function resolveBinary(string $name): string
    {
        $candidates = [
            "C:\\xampp4\\mysql\\bin\\{$name}.exe",
            "C:\\xampp\\mysql\\bin\\{$name}.exe",
            "C:\\xampp8\\mysql\\bin\\{$name}.exe",
        ];

        foreach ($candidates as $path) {
            if (file_exists($path)) {
                return '"' . $path . '"';
            }
        }

        return $name;
    }

    public function index(): Response
    {
        $database = config('database.connections.mysql.database', 'db_peminjaman_alat');

        $rawTables = DB::select('SHOW FULL TABLES');
        $tableNames = [];
        $viewCount = 0;

        foreach ($rawTables as $row) {
            $arr = array_values((array) $row);
            $name = $arr[0] ?? '';
            $type = $arr[1] ?? 'BASE TABLE';

            if ($type === 'VIEW') {
                $viewCount++;
            } elseif ($name !== '') {
                $tableNames[] = $name;
            }
        }

        $riwayatBackup = [];
        if (Schema::hasTable('log_aktivitas') && Schema::hasTable('users')) {
            $riwayatBackup = LogAktivitas::with('user:id_user,nama_lengkap,username')
                ->whereIn('aktivitas', ['BACKUP DATABASE', 'RESTORE DATABASE', 'WIPE DATABASE'])
                ->orderByDesc('id_log')
                ->limit(15)
                ->get();
        }

        return Inertia::render('Admin/BackupRestore', [
            'dbInfo' => [
                'database' => $database,
                'table_count' => count($tableNames),
                'view_count' => $viewCount,
                'tables' => $tableNames,
            ],
            'riwayatBackup' => $riwayatBackup,
        ]);
    }

    public function backup(): BinaryFileResponse|RedirectResponse
    {
        $conn = config('database.connections.mysql');
        $host = $conn['host'] ?? '127.0.0.1';
        $port = $conn['port'] ?? '3306';
        $user = $conn['username'] ?? 'root';
        $password = $conn['password'] ?? '';
        $database = $conn['database'] ?? 'db_peminjaman_alat';

        $filename = 'backup-db_peminjaman_alat-' . date('Y-m-d_H-i-s') . '.sql';
        $storagePath = storage_path('app/public/' . $filename);

        $binary = $this->resolveBinary('mysqldump');

        $command = sprintf(
            '%s --routines --triggers --add-drop-table --single-transaction -h %s -P %s -u %s %s %s > %s',
            $binary,
            escapeshellarg($host),
            escapeshellarg((string) $port),
            escapeshellarg($user),
            $password !== '' ? '-p' . escapeshellarg($password) : '',
            escapeshellarg($database),
            escapeshellarg($storagePath)
        );

        exec($command, $output, $returnVar);

        if ($returnVar !== 0 || ! File::exists($storagePath) || File::size($storagePath) === 0) {
            if (File::exists($storagePath)) {
                File::delete($storagePath);
            }

            return back()->with(
                'error',
                'Gagal membuat backup database. Pastikan mysqldump (C:\\xampp\\mysql\\bin) terdaftar di Environment Variables Path Windows.'
            );
        }

        if (Schema::hasTable('log_aktivitas')) {
            LogAktivitas::create([
                'id_user' => Auth::id(),
                'aktivitas' => 'BACKUP DATABASE',
                'keterangan' => "Admin mengunduh backup database ({$filename}).",
            ]);
        }

        return response()->download($storagePath)->deleteFileAfterSend(true);
    }

    public function wipe(): RedirectResponse
    {
        $admin = Auth::user();
        if ($admin) {
            session([
                'wipe_recovery_admin' => $admin->only([
                    'id_user',
                    'nama_lengkap',
                    'username',
                    'role',
                    'status',
                ]),
            ]);
        }

        $database = config('database.connections.mysql.database', 'db_peminjaman_alat');

        try {
            DB::statement('SET FOREIGN_KEY_CHECKS = 0');

            $views = DB::select("SHOW FULL TABLES WHERE Table_type = 'VIEW'");
            foreach ($views as $view) {
                $name = array_values((array) $view)[0] ?? null;
                if ($name) {
                    DB::statement("DROP VIEW IF EXISTS `{$name}`");
                }
            }

            $tables = DB::select("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'");
            foreach ($tables as $table) {
                $name = array_values((array) $table)[0] ?? null;
                if ($name) {
                    DB::statement("DROP TABLE IF EXISTS `{$name}`");
                }
            }

            $procedures = DB::select('SHOW PROCEDURE STATUS WHERE Db = ?', [$database]);
            foreach ($procedures as $proc) {
                $name = $proc->Name ?? null;
                if ($name) {
                    DB::statement("DROP PROCEDURE IF EXISTS `{$name}`");
                }
            }

            $functions = DB::select('SHOW FUNCTION STATUS WHERE Db = ?', [$database]);
            foreach ($functions as $func) {
                $name = $func->Name ?? null;
                if ($name) {
                    DB::statement("DROP FUNCTION IF EXISTS `{$name}`");
                }
            }

            DB::statement('SET FOREIGN_KEY_CHECKS = 1');
        } catch (\Throwable $e) {
            try {
                DB::statement('SET FOREIGN_KEY_CHECKS = 1');
            } catch (\Throwable) {
            }

            return back()->with('error', 'Gagal mengosongkan database: ' . $e->getMessage());
        }

        return back()->with(
            'success',
            'Seluruh tabel, view, trigger, function, dan stored procedure berhasil dihapus. Database kini kosong (0 tabel) dan sesi Admin tetap aktif untuk proses Restore.'
        );
    }

    public function restore(Request $request): RedirectResponse
    {
        $request->validate([
            'file_sql' => ['required', 'file', 'mimes:sql,txt', 'max:51200'],
        ], [
            'file_sql.required' => 'Pilih file .sql terlebih dahulu.',
            'file_sql.mimes' => 'Format file harus .sql atau .txt.',
            'file_sql.max' => 'Ukuran file maksimal 50 MB.',
        ]);

        $conn = config('database.connections.mysql');
        $host = $conn['host'] ?? '127.0.0.1';
        $port = $conn['port'] ?? '3306';
        $user = $conn['username'] ?? 'root';
        $password = $conn['password'] ?? '';
        $database = $conn['database'] ?? 'db_peminjaman_alat';

        $uploadedFile = $request->file('file_sql');
        $originalName = $uploadedFile->getClientOriginalName();
        $tempPath = $uploadedFile->storeAs('temp_restore', 'restore_' . time() . '.sql', 'local');
        $fullPath = storage_path('app/private/' . $tempPath);

        if (! file_exists($fullPath)) {
            $fullPath = storage_path('app/' . $tempPath);
        }

        $binary = $this->resolveBinary('mysql');

        $command = sprintf(
            '%s -h %s -P %s -u %s %s %s < %s 2>&1',
            $binary,
            escapeshellarg($host),
            escapeshellarg((string) $port),
            escapeshellarg($user),
            $password !== '' ? '-p' . escapeshellarg($password) : '',
            escapeshellarg($database),
            escapeshellarg($fullPath)
        );

        exec($command, $output, $returnVar);

        if (file_exists($fullPath)) {
            @unlink($fullPath);
        }

        if ($returnVar !== 0) {
            $detail = implode(' ', array_slice($output, 0, 3));
            return back()->with(
                'error',
                "Gagal melakukan restore database. Pastikan mysql CLI tersedia di Path. {$detail}"
            );
        }

        if (Schema::hasTable('users')) {
            session()->forget('wipe_recovery_admin');
        }

        if (Schema::hasTable('log_aktivitas') && Schema::hasTable('users')) {
            LogAktivitas::create([
                'id_user' => Auth::id(),
                'aktivitas' => 'RESTORE DATABASE',
                'keterangan' => "Admin memulihkan database dari file ({$originalName}).",
            ]);
        }

        return back()->with('success', 'Database db_peminjaman_alat berhasil dipulihkan!');
    }
}
