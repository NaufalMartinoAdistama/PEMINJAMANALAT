<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Bukti Peminjaman {{ $nomorPinjam }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #1e293b; margin: 18px; }
        .kop { border-bottom: 2px solid #0f3d27; padding-bottom: 10px; margin-bottom: 16px; }
        .kop-table { width: 100%; border-collapse: collapse; }
        .kop-logo { width: 62px; vertical-align: middle; }
        .kop-text { vertical-align: middle; }
        .kop-instansi { font-size: 10px; font-weight: bold; color: #176b45; text-transform: uppercase; letter-spacing: 0.5px; }
        .kop-title { font-size: 15px; font-weight: bold; color: #0f172a; margin: 2px 0; }
        .kop-sub { font-size: 9px; color: #64748b; }
        .kop-ref { text-align: right; vertical-align: middle; }
        .grid-2 { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
        .grid-2 td { width: 50%; vertical-align: top; padding-right: 12px; }
        .section-title { font-size: 10px; font-weight: bold; text-transform: uppercase; color: #475569; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 6px; }
        .meta-table { width: 100%; border-collapse: collapse; }
        .meta-table td { padding: 2.5px 0; font-size: 10.5px; }
        .meta-label { width: 38%; color: #64748b; }
        .meta-val { font-weight: 600; color: #0f172a; }
        table.items { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
        table.items th { background: #e8f3ec; color: #135336; font-size: 10px; text-transform: uppercase; padding: 7px 8px; border: 1px solid #cbd5e1; text-align: left; }
        table.items td { padding: 8px; border: 1px solid #cbd5e1; font-size: 10.5px; }
        .note { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 10px; font-size: 10px; margin-bottom: 20px; }
        .ttd { width: 100%; margin-top: 26px; text-align: center; }
        .ttd td { width: 50%; vertical-align: top; font-size: 10.5px; }
        .ttd-space { height: 56px; }
        .ttd-name { font-weight: bold; border-top: 1px solid #64748b; display: inline-block; padding: 3px 20px 0 20px; }
    </style>
</head>
<body>
    <div class="kop">
        <table class="kop-table">
            <tr>
                @if($logoBase64)
                    <td class="kop-logo">
                        <img src="{{ $logoBase64 }}" style="max-width: 54px; max-height: 54px;" alt="Logo">
                    </td>
                @endif
                <td class="kop-text">
                    <div class="kop-instansi">{{ $settings->nama_instansi ?: 'SMK PGRI 2 PONOROGO' }}</div>
                    <div class="kop-title">BUKTI PEMINJAMAN ALAT LABORATORIUM</div>
                    <div class="kop-sub">
                        {{ $settings->alamat_instansi ?: 'Laboratorium Rekayasa Perangkat Lunak (RPL)' }}
                        @if($settings->telp_instansi) • Telp: {{ $settings->telp_instansi }} @endif
                    </div>
                </td>
                <td class="kop-ref">
                    <div style="font-size: 9px; color: #64748b; text-transform: uppercase;">No. Peminjaman</div>
                    <div style="font-size: 14px; font-weight: bold; font-family: DejaVu Sans Mono, monospace;">#{{ $nomorPinjam }}</div>
                    <div style="font-size: 9.5px; color: #176b45; font-weight: bold; text-transform: uppercase; margin-top: 2px;">{{ strtoupper($peminjaman->status) }}</div>
                </td>
            </tr>
        </table>
    </div>

    <table class="grid-2">
        <tr>
            <td>
                <div class="section-title">Data Peminjam</div>
                <table class="meta-table">
                    <tr><td class="meta-label">Nama</td><td class="meta-val">{{ $peminjaman->user?->nama_lengkap }}</td></tr>
                    <tr><td class="meta-label">NIS / Kelas</td><td class="meta-val">{{ $peminjaman->user?->nis_nip ?: '-' }} / {{ $peminjaman->user?->kelas ?: '-' }}</td></tr>
                    <tr><td class="meta-label">No. Telp</td><td class="meta-val">{{ $peminjaman->user?->no_telp ?: '-' }}</td></tr>
                </table>
            </td>
            <td>
                <div class="section-title">Detail Peminjaman</div>
                <table class="meta-table">
                    <tr><td class="meta-label">Tgl Pinjam</td><td class="meta-val">{{ $peminjaman->tgl_pinjam }}</td></tr>
                    <tr><td class="meta-label">Jatuh Tempo</td><td class="meta-val">{{ $peminjaman->tgl_kembali_rencana }}</td></tr>
                    <tr><td class="meta-label">Petugas</td><td class="meta-val">{{ $peminjaman->petugas?->nama_lengkap ?: '-' }}</td></tr>
                </table>
            </td>
        </tr>
    </table>

    <table class="items">
        <thead>
            <tr>
                <th>Kode Alat</th>
                <th>Nama Alat</th>
                <th>Kategori</th>
                <th style="text-align: center;">Jumlah</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <td style="font-family: DejaVu Sans Mono, monospace; font-weight: bold;">{{ $peminjaman->alat?->kode_alat }}</td>
                <td>{{ $peminjaman->alat?->nama_alat }}</td>
                <td>{{ $peminjaman->alat?->kategori?->nama_kategori ?: '-' }}</td>
                <td style="text-align: center; font-weight: bold;">{{ $peminjaman->jumlah }} unit</td>
            </tr>
        </tbody>
    </table>

    @if($peminjaman->pengembalian)
        <div class="note" style="margin-bottom: 12px;">
            <strong>Pengembalian:</strong> {{ $peminjaman->pengembalian->tgl_kembali }} ({{ $peminjaman->pengembalian->kondisi_kembali }})
            • Terlambat: <strong>{{ $peminjaman->pengembalian->hari_terlambat }} hari</strong>
            • Denda: <strong>Rp{{ number_format((float) $peminjaman->pengembalian->denda, 0, ',', '.') }}</strong>
            @if((float) ($peminjaman->pengembalian->denda ?? 0) > 0)
                @if($peminjaman->pengembalian->status_pembayaran === 'lunas')
                    <span style="color: #047857; font-weight: bold;"> — PEMBAYARAN LUNAS ({{ $metodeLabel }})</span>
                @elseif($peminjaman->pengembalian->status_pembayaran === 'menunggu_pembayaran')
                    <span style="color: #b45309; font-weight: bold;"> — MENUNGGU PEMBAYARAN</span>
                @else
                    <span style="color: #be123c; font-weight: bold;"> — BELUM LUNAS</span>
                @endif
            @endif
        </div>
    @endif

    @if($peminjaman->catatan)
        <div class="note">
            <strong>Catatan:</strong> {{ $peminjaman->catatan }}
        </div>
    @endif

    <table class="ttd">
        <tr>
            <td>
                <div>Peminjam,</div>
                <div class="ttd-space"></div>
                <div class="ttd-name">{{ $peminjaman->user?->nama_lengkap }}</div>
            </td>
            <td>
                <div>Petugas Laboratorium,</div>
                <div class="ttd-space"></div>
                <div class="ttd-name">{{ $peminjaman->petugas?->nama_lengkap ?: '( ............................ )' }}</div>
            </td>
        </tr>
    </table>
</body>
</html>
