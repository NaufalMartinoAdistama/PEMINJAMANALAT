import { useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { AlertTriangle, Database, Download, HardDrive, Info, Loader2, Trash2, Upload } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Modal from '../../Components/Modal';

export default function BackupRestore({ dbInfo, riwayatBackup = [] }) {
    const fileInputRef = useRef(null);
    const [selectedFile, setSelectedFile] = useState(null);
    const [confirmModal, setConfirmModal] = useState(false);
    const [wipeModal, setWipeModal] = useState(false);
    const [restoring, setRestoring] = useState(false);
    const [wiping, setWiping] = useState(false);

    const activeTables = dbInfo?.tables || [];
    const isDatabaseEmpty = (dbInfo?.table_count ?? 0) === 0 && (dbInfo?.view_count ?? 0) === 0;

    const handleDownloadBackup = () => {
        window.location.href = '/admin/backup-restore/download';
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0] || null;
        setSelectedFile(file);
    };

    const formatBytes = (bytes) => {
        if (!bytes) return '0 B';
        const kb = bytes / 1024;
        if (kb < 1024) return `${kb.toFixed(1)} KB`;
        return `${(kb / 1024).toFixed(2)} MB`;
    };

    const executeRestore = () => {
        if (!selectedFile) return;
        setConfirmModal(false);
        setRestoring(true);

        router.post(
            '/admin/backup-restore/upload',
            { file_sql: selectedFile },
            {
                forceFormData: true,
                onSuccess: () => {
                    setSelectedFile(null);
                    if (fileInputRef.current) {
                        fileInputRef.current.value = '';
                    }
                },
                onFinish: () => setRestoring(false),
            }
        );
    };

    const executeWipe = () => {
        setWipeModal(false);
        setWiping(true);

        router.post(
            '/admin/backup-restore/wipe',
            {},
            {
                onFinish: () => setWiping(false),
            }
        );
    };

    return (
        <AuthenticatedLayout title="Backup & Restore Database">
            <Head title="Backup & Restore Database" />

            {/* Banner Informasi Server / Environment */}
            <div className={`mb-5 p-4 rounded-2xl border space-y-3 ${isDatabaseEmpty ? 'bg-amber-50 border-amber-200' : 'bg-[#E8F3EC] border-[#BBE0CA]'}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                        <Info className={`w-5 h-5 shrink-0 mt-0.5 ${isDatabaseEmpty ? 'text-amber-700' : 'text-[#176B45]'}`} />
                        <div className={`text-xs space-y-0.5 ${isDatabaseEmpty ? 'text-amber-900' : 'text-[#135336]'}`}>
                            <p className="font-bold">
                                Database Aktif: <span className="font-mono">{dbInfo?.database}</span> ({dbInfo?.table_count ?? 0} Tabel, {dbInfo?.view_count ?? 0} View)
                            </p>
                            <p>
                                {isDatabaseEmpty
                                    ? 'Database saat ini dalam keadaan kosong (0 tabel). Silakan unggah file .sql pada panel Restore Database untuk memulihkan sistem.'
                                    : 'Persyaratan Windows/XAMPP: Pastikan folder C:\\xampp\\mysql\\bin terdaftar di System Environment Variables Path.'}
                            </p>
                        </div>
                    </div>
                    <span
                        className={`self-start sm:self-center px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${
                            isDatabaseEmpty ? 'bg-amber-200 text-amber-900' : 'bg-white/80 text-[#176B45]'
                        }`}
                    >
                        {isDatabaseEmpty ? 'Database Kosong (Mode Recovery)' : 'Database Siap'}
                    </span>
                </div>

                {activeTables.length > 0 && (
                    <div className="pt-2 border-t border-[#BBE0CA]/60">
                        <p className="text-[11px] font-semibold text-[#135336] mb-1.5">Daftar Tabel Aktif:</p>
                        <div className="flex flex-wrap gap-1.5">
                            {activeTables.map((tableName) => (
                                <span
                                    key={tableName}
                                    className="px-2 py-0.5 rounded-md bg-white/80 border border-[#BBE0CA] font-mono text-[11px] text-[#135336]"
                                >
                                    {tableName}
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
                {/* Card 1: Backup Database */}
                <div className="bg-white rounded-2xl border border-[#E6EAE7] p-6 shadow-2xs flex flex-col justify-between gap-5">
                    <div className="space-y-3">
                        <div className="inline-flex p-3 rounded-2xl bg-[#E8F3EC] text-[#176B45]">
                            <Database className="w-6 h-6" />
                        </div>
                        <h2 className="text-lg font-bold text-[#111814]">Backup Database (.sql)</h2>
                        <p className="text-xs sm:text-sm text-[#4E5A53] leading-relaxed">
                            Mengekspor seluruh struktur & data tabel, <strong>Stored Procedure</strong>, <strong>Function</strong>,{' '}
                            <strong>Trigger</strong>, dan <strong>View</strong> dari database <code className="font-mono text-[#176B45]">{dbInfo?.database}</code> ke dalam satu file <code className="font-mono">.sql</code>.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleDownloadBackup}
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#176B45] hover:bg-[#135336] text-white text-sm font-semibold shadow-xs transition-colors"
                    >
                        <Download className="w-4 h-4" />
                        <span>Download Backup (.sql)</span>
                    </button>
                </div>

                {/* Card 2: Kosongkan / Wipe Database */}
                <div className="bg-white rounded-2xl border border-rose-200 p-6 shadow-2xs flex flex-col justify-between gap-5">
                    <div className="space-y-3">
                        <div className="inline-flex p-3 rounded-2xl bg-rose-50 text-rose-600">
                            <Trash2 className="w-6 h-6" />
                        </div>
                        <h2 className="text-lg font-bold text-[#111814]">Kosongkan Database (Wipe)</h2>
                        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
                            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                            <span>
                                <strong>Bahaya:</strong> Menghapus seluruh tabel, data, view, trigger, function, dan stored procedure pada{' '}
                                <code className="font-mono">{dbInfo?.database}</code> untuk simulasi/pengujian restore. Sesi Admin Anda tetap aktif.
                            </span>
                        </div>
                    </div>

                    <button
                        type="button"
                        disabled={isDatabaseEmpty || wiping}
                        onClick={() => setWipeModal(true)}
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-sm font-semibold shadow-xs transition-colors"
                    >
                        {wiping ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Mengosongkan...</span>
                            </>
                        ) : (
                            <>
                                <Trash2 className="w-4 h-4" />
                                <span>Kosongkan Database</span>
                            </>
                        )}
                    </button>
                </div>

                {/* Card 3: Restore Database */}
                <div className="bg-white rounded-2xl border border-[#E6EAE7] p-6 shadow-2xs flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                        <div className="inline-flex p-3 rounded-2xl bg-rose-50 text-rose-600">
                            <HardDrive className="w-6 h-6" />
                        </div>
                        <h2 className="text-lg font-bold text-[#111814]">Restore Database (.sql)</h2>

                        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
                            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                            <span>
                                <strong>Peringatan:</strong> Melakukan restore akan menimpa (overwrite) seluruh data saat ini dengan data dari file backup <code className="font-mono">.sql</code>. Pastikan Anda sudah melakukan backup terlebih dahulu.
                            </span>
                        </div>

                        <label className="block border-2 border-dashed border-[#DCE0DD] hover:border-[#176B45] rounded-xl p-5 text-center cursor-pointer bg-[#F7F8F7] transition-colors">
                            <Upload className="w-6 h-6 text-[#176B45] mx-auto mb-2" />
                            <p className="text-xs font-semibold text-[#111814]">
                                {selectedFile ? selectedFile.name : 'Klik untuk memilih file backup (.sql)'}
                            </p>
                            <p className="text-[11px] text-[#7D8781] mt-1">
                                {selectedFile ? `Ukuran: ${formatBytes(selectedFile.size)}` : 'Format: .sql atau .txt (Maks. 50 MB)'}
                            </p>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".sql,.txt"
                                onChange={handleFileChange}
                                className="hidden"
                            />
                        </label>
                    </div>

                    <button
                        type="button"
                        disabled={!selectedFile || restoring}
                        onClick={() => setConfirmModal(true)}
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-sm font-semibold shadow-xs transition-colors"
                    >
                        {restoring ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Memproses Restore...</span>
                            </>
                        ) : (
                            <>
                                <Upload className="w-4 h-4" />
                                <span>Restore Data</span>
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Tabel Riwayat Aktivitas Backup & Restore */}
            <div className="bg-white rounded-2xl border border-[#E6EAE7] shadow-2xs overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E6EAE7]">
                    <h3 className="text-sm font-bold text-[#111814]">Riwayat Aktivitas Backup & Restore</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                        <thead className="bg-[#F2F5F3] text-[#176B45] uppercase">
                            <tr>
                                <th className="px-5 py-3">Waktu</th>
                                <th className="px-5 py-3">Admin Pelaksana</th>
                                <th className="px-5 py-3">Aktivitas</th>
                                <th className="px-5 py-3">Keterangan</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EEF2EF]">
                            {riwayatBackup.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-5 py-8 text-center text-[#7D8781]">
                                        Belum ada riwayat aktivitas backup atau restore.
                                    </td>
                                </tr>
                            ) : (
                                riwayatBackup.map((log) => (
                                    <tr key={log.id_log} className="hover:bg-[#F7F8F7]">
                                        <td className="px-5 py-3 text-[#7D8781] whitespace-nowrap">
                                            {new Date(log.waktu).toLocaleString('id-ID')}
                                        </td>
                                        <td className="px-5 py-3 font-semibold text-[#111814]">
                                            {log.user?.nama_lengkap || 'Administrator'}
                                        </td>
                                        <td className="px-5 py-3">
                                            <span
                                                className={`px-2.5 py-0.5 rounded-full font-semibold ${
                                                    log.aktivitas === 'BACKUP DATABASE'
                                                        ? 'bg-[#E8F3EC] text-[#176B45]'
                                                        : 'bg-amber-50 text-amber-800'
                                                }`}
                                            >
                                                {log.aktivitas}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 text-[#4E5A53]">{log.keterangan}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal Konfirmasi Restore */}
            <Modal
                open={confirmModal}
                onClose={() => setConfirmModal(false)}
                title="Konfirmasi Restore Database"
                maxWidth="max-w-md"
            >
                <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1">
                        <p className="font-bold">Anda yakin ingin memulihkan database dari file berikut?</p>
                        <p className="font-mono text-slate-800">{selectedFile?.name}</p>
                        <p>Seluruh data saat ini pada <code className="font-mono">{dbInfo?.database}</code> akan ditimpa.</p>
                    </div>

                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setConfirmModal(false)}
                            className="px-4 py-2 rounded-full border border-[#DCE0DD] text-xs font-medium"
                        >
                            Batal
                        </button>
                        <button
                            type="button"
                            onClick={executeRestore}
                            className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                        >
                            Ya, Restore Sekarang
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Modal Konfirmasi Wipe Database */}
            <Modal
                open={wipeModal}
                onClose={() => setWipeModal(false)}
                title="Konfirmasi Kosongkan Database"
                maxWidth="max-w-md"
            >
                <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1.5">
                        <p className="font-bold">Anda yakin ingin MENGHAPUS SELURUH isi database?</p>
                        <p>
                            Semua <strong>{dbInfo?.table_count ?? 0} tabel</strong>, <strong>{dbInfo?.view_count ?? 0} view</strong>, trigger, function, dan stored procedure pada{' '}
                            <code className="font-mono">{dbInfo?.database}</code> akan dihapus permanen.
                        </p>
                        <p className="font-semibold">Pastikan Anda sudah mengunduh file Backup (.sql) terlebih dahulu!</p>
                    </div>

                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setWipeModal(false)}
                            className="px-4 py-2 rounded-full border border-[#DCE0DD] text-xs font-medium"
                        >
                            Batal
                        </button>
                        <button
                            type="button"
                            onClick={executeWipe}
                            className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                        >
                            Ya, Kosongkan Sekarang
                        </button>
                    </div>
                </div>
            </Modal>
        </AuthenticatedLayout>
    );
}
