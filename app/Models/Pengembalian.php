<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pengembalian extends Model
{
    protected $table = 'pengembalian';
    protected $primaryKey = 'id_pengembalian';
    public $timestamps = false;

    protected $fillable = [
        'id_peminjaman',
        'id_petugas',
        'tgl_kembali',
        'kondisi_kembali',
        'hari_terlambat',
        'denda_keterlambat',
        'denda_kerusakan',
        'denda',
        'status_pembayaran',
        'metode_pembayaran',
        'tgl_bayar',
        'catatan',
    ];

    protected function casts(): array
    {
        return [
            'tgl_kembali' => 'date:Y-m-d',
            'tgl_bayar' => 'datetime',
            'denda_keterlambat' => 'decimal:2',
            'denda_kerusakan' => 'decimal:2',
            'denda' => 'decimal:2',
        ];
    }

    public function peminjaman()
    {
        return $this->belongsTo(Peminjaman::class, 'id_peminjaman', 'id_peminjaman');
    }

    public function petugas()
    {
        return $this->belongsTo(User::class, 'id_petugas', 'id_user');
    }

    public function pembayaranDenda()
    {
        return $this->hasMany(PembayaranDenda::class, 'id_pengembalian', 'id_pengembalian');
    }

    public function pembayaranTerakhir()
    {
        return $this->hasOne(PembayaranDenda::class, 'id_pengembalian', 'id_pengembalian')
            ->latest('id_pembayaran');
    }
}
