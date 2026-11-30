<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PembayaranDenda extends Model
{
    protected $table = 'pembayaran_denda';
    protected $primaryKey = 'id_pembayaran';

    protected $fillable = [
        'id_pengembalian',
        'merchant_order_id',
        'reference_duitku',
        'payment_method',
        'nominal',
        'payment_url',
        'status',
        'raw_callback',
    ];

    protected function casts(): array
    {
        return [
            'nominal' => 'decimal:2',
            'raw_callback' => 'array',
        ];
    }

    public function pengembalian()
    {
        return $this->belongsTo(Pengembalian::class, 'id_pengembalian', 'id_pengembalian');
    }
}
