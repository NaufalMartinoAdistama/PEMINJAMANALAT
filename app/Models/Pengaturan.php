<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pengaturan extends Model
{
    protected $table = 'pengaturan';
    protected $primaryKey = 'id_pengaturan';
    public $timestamps = false;

    protected $fillable = [
        'nama_aplikasi',
        'subjudul_aplikasi',
        'nama_instansi',
        'alamat_instansi',
        'telp_instansi',
        'nama_kepala_lab',
        'nip_kepala_lab',
        'logo',
        'tarif_denda_per_hari',
        'tarif_denda_rusak_ringan',
        'tarif_denda_rusak_berat',
        'maks_pinjam_aktif',
        'default_durasi_hari',
        'duitku_merchant_code',
        'duitku_api_key',
        'duitku_sandbox_mode',
    ];

    protected $appends = ['logo_url'];

    public function getLogoUrlAttribute(): ?string
    {
        if (! $this->logo) {
            return null;
        }

        return '/storage/' . ltrim($this->logo, '/');
    }

    public static function current(): self
    {
        return static::first() ?? new static([
            'id_pengaturan' => 1,
            'nama_aplikasi' => 'SIM-LAB RPL',
            'subjudul_aplikasi' => 'Sistem Informasi Peminjaman Alat Laboratorium',
            'nama_instansi' => 'SMK PGRI 2 PONOROGO',
            'tarif_denda_per_hari' => 2000,
            'tarif_denda_rusak_ringan' => 25000,
            'tarif_denda_rusak_berat' => 100000,
            'maks_pinjam_aktif' => 3,
            'default_durasi_hari' => 3,
            'duitku_merchant_code' => env('DUITKU_MERCHANT_CODE', 'DS38804'),
            'duitku_api_key' => env('DUITKU_API_KEY', '58a838733e954e29d100fcc9a4a898cd'),
            'duitku_sandbox_mode' => env('DUITKU_SANDBOX', true),
        ]);
    }
}
