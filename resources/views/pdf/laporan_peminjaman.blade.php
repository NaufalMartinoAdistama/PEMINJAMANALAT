<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Peminjaman Alat</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 10px; color: #1e293b; }
        .kop { border-bottom: 2px solid #0f3d27; padding-bottom: 10px; margin-bottom: 14px; }
        .kop-table { width: 100%; border-collapse: collapse; }
        .kop-logo { width: 65px; vertical-align: middle; }
        .kop-text { text-align: center; vertical-align: middle; }
        .kop-text h1 { margin: 0; font-size: 15px; color: #0f3d27; text-transform: uppercase; }
        .kop-text h2 { margin: 2px 0; font-size: 12px; color: #176b45; }
        .kop-text p { margin: 2px 0 0 0; font-size: 9px; color: #475569; }
        .title { text-align: center; font-size: 12px; font-weight: bold; margin-bottom: 8px; text-transform: uppercase; }
        .meta { font-size: 9px; color: #475569; margin-bottom: 10px; }
        table.data { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
        table.data th { background-color: #176b45; color: #ffffff; padding: 6px 5px; text-align: left; font-size: 9px; border: 1px solid #cbd5e1; }
        table.data td { padding: 5px; border: 1px solid #cbd5e1; font-size: 9px; }
        table.data tr:nth-child(even) td { background-color: #f8fafc; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .total-row td { background-color: #e8f3ec !important; font-weight: bold; }
        .ttd { width: 100%; margin-top: 20px; }
        .ttd td { width: 65%; }
        .ttd-box { width: 35%; text-align: center; font-size: 10px; }
        .ttd-space { height: 55px; }
    </style>
</head>
<body>
    <div class="kop">
        <table class="kop-table">
            <tr>
                @if($logoBase64)
                    <td class="kop-logo">
                        <img src="{{ $logoBase64 }}" style="max-width: 58px; max-height: 58px;" alt="Logo">
                    </td>
                @endif
                <td class="kop-text">
                    <h1>{{ $settings->nama_instansi }}</h1>
                    <h2>{{ $settings->nama_aplikasi }} — {{ $settings->subjudul_aplikasi }}</h2>
                    <p>{{ $settings->alamat_instansi }} {{ $settings->telp_instansi ? '• Telp: ' . $settings->telp_instansi : '' }}</p>
                </td>
            </tr>
        </table>
    </div>

    <div class="title">Laporan Peminjaman & Pengembalian Alat Laboratorium RPL</div>
    <div class="meta">
        Dicetak pada: {{ now()->format('d/m/Y H:i') }}
        @if(!empty($filters['jenis'])) | Jenis: {{ strtoupper($filters['jenis']) }} @endif
        @if(!empty($filters['kelas'])) | Kelas: {{ $filters['kelas'] }} @endif
        @if(!empty($filters['tgl_mulai']) || !empty($filters['tgl_akhir']))
            | Periode: {{ $filters['tgl_mulai'] ?: '...' }} s/d {{ $filters['tgl_akhir'] ?: '...' }}
        @endif
    </div>

    <table class="data">
        <thead>
            <tr>
                <th class="text-center">No</th>
                <th>NIS/NIP</th>
                <th>Nama Siswa</th>
                <th>Kelas</th>
                <th>Alat</th>
                <th class="text-center">Jml</th>
                <th>Tgl Pinjam</th>
                <th>Rencana Kembali</th>
                <th>Tgl Kembali</th>
                <th class="text-center">Telat</th>
                <th class="text-right">D. Telat</th>
                <th class="text-right">D. Rusak</th>
                <th class="text-right">Total Denda</th>
                <th class="text-center">Pembayaran</th>
                <th class="text-center">Status</th>
            </tr>
        </thead>
        <tbody>
            @forelse($rows as $i => $row)
                <tr>
                    <td class="text-center">{{ $i + 1 }}</td>
                    <td>{{ $row->nis_nip ?: '-' }}</td>
                    <td>{{ $row->peminjam }}</td>
                    <td>{{ $row->kelas ?: '-' }}</td>
                    <td>{{ $row->nama_alat }}</td>
                    <td class="text-center">{{ $row->jumlah }}</td>
                    <td>{{ $row->tgl_pinjam }}</td>
                    <td>{{ $row->tgl_kembali_rencana }}</td>
                    <td>{{ $row->tgl_kembali ?: '-' }}</td>
                    <td class="text-center">{{ $row->hari_terlambat }} hr</td>
                    <td class="text-right">Rp{{ number_format((float)($row->denda_keterlambat ?? 0), 0, ',', '.') }}</td>
                    <td class="text-right">Rp{{ number_format((float)($row->denda_kerusakan ?? 0), 0, ',', '.') }}</td>
                    <td class="text-right">Rp{{ number_format((float)$row->denda, 0, ',', '.') }}</td>
                    <td class="text-center">{{ strtoupper(str_replace('_', ' ', $row->status_pembayaran ?? 'tidak_ada_denda')) }}</td>
                    <td class="text-center">{{ strtoupper($row->status) }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="15" class="text-center">Tidak ada data transaksi pada filter yang dipilih.</td>
                </tr>
            @endforelse
            <tr class="total-row">
                <td colspan="12" class="text-right">TOTAL DENDA TERKUMPUL</td>
                <td class="text-right">Rp{{ number_format($totalDenda, 0, ',', '.') }}</td>
                <td colspan="2"></td>
            </tr>
        </tbody>
    </table>

    <table class="ttd">
        <tr>
            <td></td>
            <td class="ttd-box">
                <p>Mengetahui,<br>Kepala Laboratorium RPL</p>
                <div class="ttd-space"></div>
                <p><strong><u>{{ $settings->nama_kepala_lab ?: 'Kepala Lab RPL' }}</u></strong><br>
                NIP. {{ $settings->nip_kepala_lab ?: '-' }}</p>
            </td>
        </tr>
    </table>
</body>
</html>
