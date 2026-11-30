<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    use Notifiable;

    protected $table = 'users';
    protected $primaryKey = 'id_user';
    public $timestamps = false;

    protected $fillable = [
        'nama_lengkap',
        'nis_nip',
        'kelas',
        'jurusan',
        'jenis_kelamin',
        'username',
        'rfid_uid',
        'password',
        'role',
        'no_telp',
        'alamat',
        'status',
        'created_at',
    ];

    protected $hidden = [
        'password',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }

    public function peminjaman()
    {
        return $this->hasMany(Peminjaman::class, 'id_user', 'id_user');
    }

    public function peminjamanDiproses()
    {
        return $this->hasMany(Peminjaman::class, 'id_petugas', 'id_user');
    }

    public function pengembalianDiproses()
    {
        return $this->hasMany(Pengembalian::class, 'id_petugas', 'id_user');
    }

    public function logAktivitas()
    {
        return $this->hasMany(LogAktivitas::class, 'id_user', 'id_user');
    }
}
