<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Kelas;
use App\Models\LogAktivitas;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('Auth/Login');
    }

    public function showRegister(): Response
    {
        $kelasList = Kelas::where('status', 'aktif')
            ->orderBy('tingkat')
            ->orderBy('nama_kelas')
            ->get(['id_kelas', 'nama_kelas', 'tingkat']);

        return Inertia::render('Auth/Register', [
            'kelasList' => $kelasList,
        ]);
    }

    public function register(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'nama_lengkap' => ['required', 'string', 'max:100'],
            'nis_nip' => ['nullable', 'string', 'max:30'],
            'kelas' => ['nullable', 'string', 'max:30'],
            'jurusan' => ['nullable', 'string', 'max:50'],
            'jenis_kelamin' => ['nullable', 'in:L,P'],
            'username' => ['required', 'string', 'max:50', 'unique:users,username'],
            'no_telp' => ['nullable', 'string', 'max:15'],
            'alamat' => ['nullable', 'string', 'max:500'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
            'rfid_uid' => ['nullable', 'string', 'max:50'],
        ], [
            'nama_lengkap.required' => 'Nama lengkap wajib diisi.',
            'username.required' => 'Username wajib diisi.',
            'username.unique' => 'Username sudah digunakan, pilih username lain.',
            'password.required' => 'Password wajib diisi.',
            'password.min' => 'Password minimal 6 karakter.',
            'password.confirmed' => 'Konfirmasi password tidak cocok.',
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

        $user = User::create([
            'nama_lengkap' => $validated['nama_lengkap'],
            'nis_nip' => $validated['nis_nip'] ?? null,
            'kelas' => $validated['kelas'] ?? null,
            'jurusan' => $validated['jurusan'] ?: 'Rekayasa Perangkat Lunak',
            'jenis_kelamin' => $validated['jenis_kelamin'] ?? null,
            'username' => $validated['username'],
            'rfid_uid' => $rfidUid,
            'password' => Hash::make($validated['password']),
            'role' => 'peminjam',
            'no_telp' => $validated['no_telp'] ?? null,
            'alamat' => $validated['alamat'] ?? null,
            'status' => 'aktif',
        ]);

        LogAktivitas::create([
            'id_user' => $user->id_user,
            'aktivitas' => 'REGISTRASI AKUN',
            'keterangan' => "Peminjam baru {$user->nama_lengkap} (@{$user->username}) mendaftarkan akun.",
        ]);

        Auth::login($user);
        $request->session()->regenerate();

        return redirect()->route('peminjam.alat')->with('success', 'Registrasi berhasil! Selamat datang di Inventaris Lab RPL.');
    }

    public function store(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'username' => ['required', 'string'],
            'password' => ['required', 'string'],
        ], [
            'username.required' => 'Username wajib diisi.',
            'password.required' => 'Password wajib diisi.',
        ]);

        $user = User::where('username', $credentials['username'])->first();

        if (! $user || ! $this->verifyPassword($credentials['password'], $user->password)) {
            return back()->withErrors([
                'username' => 'Username atau password salah.',
            ])->onlyInput('username');
        }

        if ($user->status !== 'aktif') {
            return back()->withErrors([
                'username' => 'Akun Anda berstatus nonaktif. Silakan hubungi administrator.',
            ])->onlyInput('username');
        }

        Auth::login($user, $request->boolean('remember'));
        $request->session()->regenerate();

        LogAktivitas::create([
            'id_user' => $user->id_user,
            'aktivitas' => 'LOGIN MANUAL',
            'keterangan' => "User @{$user->username} ({$user->role}) berhasil login manual.",
        ]);

        return redirect()->intended($this->redirectPathForRole($user->role));
    }

    public function loginRfid(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'rfid_uid' => ['required', 'string', 'max:50'],
        ], [
            'rfid_uid.required' => 'UID kartu RFID wajib terbaca.',
        ]);

        $uid = trim($validated['rfid_uid']);
        $user = User::where('rfid_uid', $uid)->first();

        if (! $user) {
            return back()->withErrors([
                'rfid_uid' => "Kartu RFID (UID: {$uid}) belum terdaftar pada akun manapun.",
            ]);
        }

        if ($user->status !== 'aktif') {
            return back()->withErrors([
                'rfid_uid' => 'Akun Anda berstatus nonaktif. Silakan hubungi administrator.',
            ]);
        }

        Auth::login($user);
        $request->session()->regenerate();

        LogAktivitas::create([
            'id_user' => $user->id_user,
            'aktivitas' => 'LOGIN RFID',
            'keterangan' => "User @{$user->username} ({$user->role}) berhasil login via kartu RFID (UID: {$uid}).",
        ]);

        return redirect()->intended($this->redirectPathForRole($user->role));
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }

    private function verifyPassword(string $plain, string $stored): bool
    {
        if (strlen($stored) === 64 && ctype_xdigit($stored)) {
            return hash_equals(strtolower($stored), hash('sha256', $plain));
        }

        return Hash::check($plain, $stored);
    }

    public static function redirectPathForRole(string $role): string
    {
        return match ($role) {
            'admin' => route('admin.dashboard'),
            'petugas' => route('petugas.dashboard'),
            default => route('peminjam.alat'),
        };
    }
}
