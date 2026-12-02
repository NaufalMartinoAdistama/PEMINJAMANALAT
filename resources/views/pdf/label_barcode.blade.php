<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Label Barcode Aset</title>
    <style>
        @page { size: A4 portrait; margin: 10mm; }
        body { font-family: DejaVu Sans, sans-serif; margin: 0; padding: 0; color: #0f172a; }
        table.sheet { width: 100%; border-collapse: separate; border-spacing: 8px; }
        td.cell { width: 50%; vertical-align: top; padding: 0; }
        .card {
            width: 100%;
            height: 98px;
            border: 1px solid #1e293b;
            border-radius: 3px;
            overflow: hidden;
            page-break-inside: avoid;
        }
        table.card-inner { width: 100%; height: 98px; border-collapse: collapse; table-layout: fixed; }
        .zone-left {
            width: 24%;
            text-align: center;
            vertical-align: middle;
            padding: 6px;
        }
        .zone-right { width: 76%; vertical-align: top; padding: 0; }
        table.right-inner { width: 100%; height: 98px; border-collapse: collapse; }
        .zone-top {
            height: 50px;
            background-color: #111827;
            color: #ffffff;
            text-align: center;
            vertical-align: middle;
            padding: 4px 8px;
            font-size: 11px;
            font-weight: bold;
            text-transform: uppercase;
        }
        .zone-bottom {
            height: 48px;
            background-color: #ffffff;
            border-top: 1px solid #cbd5e1;
            vertical-align: middle;
            padding: 4px 8px;
        }
        table.bottom-inner { width: 100%; border-collapse: collapse; }
        .id-text { font-family: DejaVu Sans Mono, monospace; font-size: 8.5px; font-weight: bold; color: #0f172a; }
        .code-text { font-family: DejaVu Sans Mono, monospace; font-size: 7.5px; color: #475569; margin-top: 2px; }
        .barcode-cell { text-align: right; vertical-align: middle; width: 46%; }
    </style>
</head>
<body>
    <table class="sheet">
        @foreach(array_chunk($labels, 2) as $pair)
            <tr>
                @foreach($pair as $item)
                    <td class="cell">
                        <div class="card">
                            <table class="card-inner">
                                <tr>
                                    <td class="zone-left" style="background-color: {{ $panelColor }};">
                                        @if($logoBase64)
                                            <img src="{{ $logoBase64 }}" style="max-width: 52px; max-height: 58px;" alt="Logo">
                                        @else
                                            <div style="color: #ffffff; font-size: 8px; font-weight: bold; text-transform: uppercase;">
                                                {{ $settings->nama_aplikasi ?: 'LAB RPL' }}
                                            </div>
                                        @endif
                                    </td>
                                    <td class="zone-right">
                                        <table class="right-inner">
                                            <tr>
                                                <td class="zone-top">{{ $item['nama_alat'] }}</td>
                                            </tr>
                                            <tr>
                                                <td class="zone-bottom">
                                                    <table class="bottom-inner">
                                                        <tr>
                                                            <td style="vertical-align: middle;">
                                                                <div class="id-text">{{ $item['uniqueId'] }}</div>
                                                                <div class="code-text">BARCODE: {{ $item['scanCode'] }}</div>
                                                            </td>
                                                            @if($showBarcode && !empty($item['barcode_img']))
                                                                <td class="barcode-cell">
                                                                    <img src="{{ $item['barcode_img'] }}" style="max-width: 115px; height: 26px;" alt="Barcode">
                                                                </td>
                                                            @endif
                                                        </tr>
                                                    </table>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </div>
                    </td>
                @endforeach
                @if(count($pair) === 1)
                    <td class="cell"></td>
                @endif
            </tr>
        @endforeach
    </table>
</body>
</html>
