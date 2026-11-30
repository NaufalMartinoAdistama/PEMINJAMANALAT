<?php

namespace App\Exports;

use App\Models\Pengaturan;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithColumnFormatting;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class LaporanPeminjamanExport implements
    FromCollection,
    WithHeadings,
    WithMapping,
    WithStyles,
    ShouldAutoSize,
    WithColumnFormatting,
    WithEvents
{
    public function __construct(
        protected Collection $rows,
        protected float $totalDenda,
        protected Pengaturan $settings
    ) {}

    public function collection(): Collection
    {
        return $this->rows;
    }

    public function headings(): array
    {
        return [
            'No',
            'NIS / NIP',
            'Nama Siswa',
            'Kelas',
            'Nama Alat',
            'Kategori',
            'Jumlah',
            'Tgl Pinjam',
            'Rencana Kembali',
            'Tgl Kembali',
            'Telat (Hari)',
            'Denda Terlambat',
            'Denda Kerusakan',
            'Total Denda (Rp)',
            'Status Pembayaran',
            'Status Pinjam',
        ];
    }

    public function map($row): array
    {
        static $no = 0;
        $no++;

        return [
            $no,
            $row->nis_nip ?: '-',
            $row->peminjam,
            $row->kelas ?: '-',
            $row->nama_alat,
            $row->nama_kategori,
            (int) $row->jumlah,
            $row->tgl_pinjam,
            $row->tgl_kembali_rencana,
            $row->tgl_kembali ?: '-',
            (int) $row->hari_terlambat,
            (float) ($row->denda_keterlambat ?? 0),
            (float) ($row->denda_kerusakan ?? 0),
            (float) $row->denda,
            strtoupper(str_replace('_', ' ', $row->status_pembayaran ?? 'tidak_ada_denda')),
            strtoupper($row->status),
        ];
    }

    public function columnFormats(): array
    {
        return [
            'L' => '"Rp "#,##0',
            'M' => '"Rp "#,##0',
            'N' => '"Rp "#,##0',
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => [
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => '176B45'],
                ],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
            ],
        ];
    }

    public function registerEvents(): array
    {
        return [
            AfterSheet::class => function (AfterSheet $event) {
                $sheet = $event->sheet->getDelegate();
                $lastRow = $this->rows->count() + 1;
                $totalRow = $lastRow + 1;

                // Borders for data table
                $sheet->getStyle("A1:P{$lastRow}")->applyFromArray([
                    'borders' => [
                        'allBorders' => [
                            'borderStyle' => Border::BORDER_THIN,
                            'color' => ['rgb' => 'CBD5E1'],
                        ],
                    ],
                ]);

                // Summary total row
                $sheet->mergeCells("A{$totalRow}:M{$totalRow}");
                $sheet->setCellValue("A{$totalRow}", "TOTAL DENDA ({$this->settings->nama_instansi})");
                $sheet->setCellValue("N{$totalRow}", $this->totalDenda);
                $sheet->getStyle("A{$totalRow}:P{$totalRow}")->applyFromArray([
                    'font' => ['bold' => true],
                    'fill' => [
                        'fillType' => Fill::FILL_SOLID,
                        'startColor' => ['rgb' => 'E8F3EC'],
                    ],
                    'borders' => [
                        'allBorders' => [
                            'borderStyle' => Border::BORDER_THIN,
                            'color' => ['rgb' => 'CBD5E1'],
                        ],
                    ],
                ]);
                $sheet->getStyle("N{$totalRow}")->getNumberFormat()->setFormatCode('"Rp "#,##0');
            },
        ];
    }
}
