<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Bukti Pengembalian {{ $nomorKembali }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #1e293b; margin: 18px; }
        .kop { border-bottom: 2px solid #0f3d27; padding-bottom: 10px; margin-bottom: 16px; }
        .kop-table { width: 100%; border-collapse: collapse; }
        .kop-logo { width: 62px; vertical-align: middle; }
        .kop-text { vertical-align: middle; }
        .kop-instansi { font-size: 10px; font-weight: bold; color: #176b45; text-transform: uppercase; letter-spacing: 0.5px; }
        .kop-title { font-size: 14px; font-weight: bold; color: #0f172a; margin: 2px 0; }
        .kop-sub { font-size: 9px; color: #64748b; }
        .kop-ref { text-align: right; vertical-align: middle; }
        .grid-2 { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
        .grid-2 td { width: 50%; vertical-align: top; padding-right: 12px; }
        .section-title { font-size: 10px; font-weight: bold; text-transform: uppercase; color: #475569; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 6px; }
        .meta-table { width: 100%; border-collapse: collapse; }
        .meta-table td { padding: 2.5px 0; font-size: 10.5px; }
        .meta-label { width: 40%; color: #64748b; }
        .meta-val { font-weight: 600; color: #0f172a; }
        table.items { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
        table.items th { background: #e8f3ec; color: #135336; font-size: 10px; text-transform: uppercase; padding: 7px 8px; border: 1px solid #cbd5e1; text-align: left; }
        table.items td { padding: 8px; border: 1px solid #cbd5e1; font-size: 10.5px; }
        .denda-box { width: 100%; border-collapse: collapse; background: #f8fafc; border: 1px solid #cbd5e1; margin-bottom: 20px; }
        .denda-box td { padding: 10px 12px; vertical-align: middle; }
        .status-stamp { border: 2px solid #059669; background: #ecfdf5; color: #047857; padding: 8px 12px; text-align: center; font-weight: bold; border-radius: 6px; }
        .status-stamp.unpaid { border-color: #e11d48; background: #fff1f2; color: #be123c; }
        .status-stamp.pending { border-color: #d97706; background: #fffbeb; color: #b45309; }
        .ttd { width: 100%; margin-top: 26px; text-align: center; }
        .ttd td { width: 50%; vertical-align: top; font-size: 10.5px; }
        .ttd-space { height: 56px; }
        .ttd-name { font-weight: bold; border-top: 1px solid #64748b; display: inline-block; padding: 3px 20px 0 20px; }
    </style>
</head>
<body>
    @php
        $adaDenda = (float) ($peng->denda ?? 0) > 0;
    @endphp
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
                    <div class="kop-title">BUKTI PENGEMBALIAN ALAT & KWITANSI DENDA</div>
                    <div class="kop-sub">
                        {{ $settings->alamat_instansi ?: 'Laboratorium Rekayasa Perangkat Lunak (RPL)' }}
                        @if($settings->telp_instansi) • Telp: {{ $settings->telp_instansi }} @endif
                    </div>
                </td>
                <td class="kop-ref">
                    <div style="font-size: 9px; color: #64748b; text-transform: uppercase;">No. Pengembalian</div>
                    <div style="font-size: 14px; font-weight: bold; font-family: DejaVu Sans Mono, monospace;">#{{ $nomorKembali }}</div>
                    <div style="font-size: 9.5px; color: #64748b;">Ref. Pinjam #{{ $nomorPinjam }}</div>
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
                <div class="section-title">Detail Pengembalian</div>
                <table class="meta-table">
                    <tr><td class="meta-label">Jatuh Tempo</td><td class="meta-val">{{ $peminjaman->tgl_kembali_rencana }}</td></tr>
                    <tr><td class="meta-label">Tgl Kembali</td><td class="meta-val">{{ $peng->tgl_kembali }}</td></tr>
                    <tr><td class="meta-label">Kondisi</td><td class="meta-val" style="text-transform: uppercase;">{{ $peng->kondisi_kembali }}</td></tr>
                    <tr><td class="meta-label">Petugas</td><td class="meta-val">{{ $peng->petugas?->nama_lengkap ?: '-' }}</td></tr>
                    @if($adaDenda && $peng->status_pembayaran === 'lunas')
                        <tr>
                            <td class="meta-label">Pembayaran</td>
                            <td class="meta-val" style="color: #047857;">PEMBAYARAN LUNAS ({{ $metodeLabel }})</td>
                        </tr>
                    @endif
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

    <table class="denda-box">
        <tr>
            <td style="width: 62%;">
                <div>Denda Keterlambatan ({{ $peng->hari_terlambat }} hari): <strong>Rp{{ number_format((float) ($peng->denda_keterlambat ?? $peng->denda), 0, ',', '.') }}</strong></div>
                <div style="margin-top: 3px;">Denda Kerusakan ({{ $peng->kondisi_kembali }}): <strong>Rp{{ number_format((float) ($peng->denda_kerusakan ?? 0), 0, ',', '.') }}</strong></div>
                <div style="margin-top: 6px; font-size: 13px; font-weight: bold;">Total Denda: Rp{{ number_format((float) $peng->denda, 0, ',', '.') }}</div>
            </td>
            <td style="width: 38%;">
                @if(!$adaDenda)
                    <div class="status-stamp">TANPA DENDA</div>
                @elseif($peng->status_pembayaran === 'lunas')
                    <div class="status-stamp">
                        <div style="font-size: 12px;">PEMBAYARAN LUNAS</div>
                        <div style="font-size: 9.5px; font-weight: normal; margin-top: 2px;">Metode: {{ $metodeLabel }}</div>
                    </div>
                @elseif($peng->status_pembayaran === 'menunggu_pembayaran')
                    <div class="status-stamp pending">MENUNGGU PEMBAYARAN</div>
                @else
                    <div class="status-stamp unpaid">BELUM LUNAS</div>
                @endif
            </td>
        </tr>
    </table>

    <table class="ttd">
        <tr>
            <td>
                <div>Peminjam,</div>
                <div class="ttd-space"></div>
                <div class="ttd-name">{{ $peminjaman->user?->nama_lengkap }}</div>
            </td>
            <td>
                <div>Petugas Penerima,</div>
                <div class="ttd-space"></div>
                <div class="ttd-name">{{ $peng->petugas?->nama_lengkap ?: '( ............................ )' }}</div>
            </td>
        </tr>
    </table>
</body>
</html>
