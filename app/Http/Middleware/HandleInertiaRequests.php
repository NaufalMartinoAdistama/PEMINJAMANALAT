<?php

namespace App\Http\Middleware;

use App\Models\Pengaturan;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'app_settings' => function () {
                try {
                    $s = Pengaturan::current();
                    return [
                        'nama_aplikasi' => $s->nama_aplikasi,
                        'subjudul_aplikasi' => $s->subjudul_aplikasi,
                        'nama_instansi' => $s->nama_instansi,
                        'alamat_instansi' => $s->alamat_instansi,
                        'telp_instansi' => $s->telp_instansi,
                        'nama_kepala_lab' => $s->nama_kepala_lab,
                        'nip_kepala_lab' => $s->nip_kepala_lab,
                        'logo_url' => $s->logo_url,
                        'tarif_denda_per_hari' => (int) $s->tarif_denda_per_hari,
                        'tarif_denda_rusak_ringan' => (int) ($s->tarif_denda_rusak_ringan ?? 25000),
                        'tarif_denda_rusak_berat' => (int) ($s->tarif_denda_rusak_berat ?? 100000),
                        'maks_pinjam_aktif' => (int) $s->maks_pinjam_aktif,
                        'default_durasi_hari' => (int) $s->default_durasi_hari,
                    ];
                } catch (\Throwable $e) {
                    return [
                        'nama_aplikasi' => 'Inventaris Lab RPL (Mode Recovery)',
                        'subjudul_aplikasi' => 'Database Kosong',
                        'nama_instansi' => 'Laboratorium RPL',
                        'alamat_instansi' => '',
                        'telp_instansi' => '',
                        'nama_kepala_lab' => '',
                        'nip_kepala_lab' => '',
                        'logo_url' => null,
                        'tarif_denda_per_hari' => 2000,
                        'tarif_denda_rusak_ringan' => 25000,
                        'tarif_denda_rusak_berat' => 100000,
                        'maks_pinjam_aktif' => 3,
                        'default_durasi_hari' => 7,
                    ];
                }
            },
            'auth' => [
                'user' => $request->user() ? [
                    'id_user' => $request->user()->id_user,
                    'nama_lengkap' => $request->user()->nama_lengkap,
                    'nis_nip' => $request->user()->nis_nip,
                    'kelas' => $request->user()->kelas,
                    'jurusan' => $request->user()->jurusan,
                    'jenis_kelamin' => $request->user()->jenis_kelamin,
                    'username' => $request->user()->username,
                    'rfid_uid' => $request->user()->rfid_uid,
                    'role' => $request->user()->role,
                    'no_telp' => $request->user()->no_telp,
                    'alamat' => $request->user()->alamat,
                    'status' => $request->user()->status,
                ] : null,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'last_peminjaman_id' => fn () => $request->session()->get('last_peminjaman_id'),
                'last_pengembalian_id' => fn () => $request->session()->get('last_pengembalian_id'),
            ],
        ];
    }
}
