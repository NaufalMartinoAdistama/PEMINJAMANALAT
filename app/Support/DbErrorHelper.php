<?php

namespace App\Support;

use Illuminate\Database\QueryException;

class DbErrorHelper
{
    public static function extractMessage(QueryException $e, string $fallback = 'Terjadi kesalahan pada database.'): string
    {
        $raw = $e->errorInfo[2] ?? $e->getMessage();

        if (preg_match('/1644\s+(.+)$/', $raw, $matches)) {
            return trim($matches[1]);
        }

        return $raw ?: $fallback;
    }
}
