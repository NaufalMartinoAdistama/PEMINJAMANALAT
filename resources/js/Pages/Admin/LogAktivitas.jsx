import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import Pagination from '../../Components/Pagination';
import StatusBadge from '../../Components/StatusBadge';

export default function LogAktivitas({ logs, aktivitasList, filters }) {
    const [search, setSearch] = useState(filters?.search || '');
    const [aktivitas, setAktivitas] = useState(filters?.aktivitas || '');

    const applyFilters = (e) => {
        e.preventDefault();
        router.get('/admin/log-aktivitas', { search, aktivitas }, { preserveState: true, replace: true });
    };

    return (
        <AuthenticatedLayout title="Monitoring Log Aktivitas">
            <Head title="Log Aktivitas" />

            <div className="bg-white rounded-xl border border-slate-200 p-4 mb-5">
                <form onSubmit={applyFilters} className="flex flex-wrap items-center gap-2.5">
                    <div className="relative flex-1 min-w-52">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari aktivitas atau keterangan..."
                            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                    </div>
                    <select
                        value={aktivitas}
                        onChange={(e) => setAktivitas(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                        <option value="">Semua Aktivitas</option>
                        {aktivitasList.map((akt) => (
                            <option key={akt} value={akt}>
                                {akt}
                            </option>
                        ))}
                    </select>
                    <button type="submit" className="px-4 py-2 rounded-lg bg-[#238A5B] hover:bg-[#176B45] text-white text-sm font-medium">
                        Filter
                    </button>
                </form>
            </div>

            <div className="bg-white rounded-2xl border border-[#E6EAE7] shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-[#E8F3EC] text-[#135336] text-xs uppercase">
                            <tr>
                                <th className="px-5 py-3">Waktu</th>
                                <th className="px-5 py-3">Pengguna</th>
                                <th className="px-5 py-3">Aktivitas</th>
                                <th className="px-5 py-3">Keterangan</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {logs.data.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-5 py-8 text-center text-slate-500">
                                        Belum ada log aktivitas.
                                    </td>
                                </tr>
                            ) : (
                                logs.data.map((log) => (
                                    <tr key={log.id_log} className="hover:bg-slate-50/70">
                                        <td className="px-5 py-3 text-xs text-slate-500 whitespace-nowrap">
                                            {new Date(log.waktu).toLocaleString('id-ID')}
                                        </td>
                                        <td className="px-5 py-3">
                                            <div className="flex items-center gap-2">
                                                <span className="font-medium text-slate-900">
                                                    {log.user?.nama_lengkap || 'Sistem'}
                                                </span>
                                                {log.user?.role && <StatusBadge value={log.user.role} />}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3 font-medium text-slate-800">{log.aktivitas}</td>
                                        <td className="px-5 py-3 text-slate-600">{log.keterangan}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <Pagination links={logs.links} />
        </AuthenticatedLayout>
    );
}
