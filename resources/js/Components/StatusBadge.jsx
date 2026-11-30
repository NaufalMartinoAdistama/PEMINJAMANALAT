export default function StatusBadge({ value }) {
    const styles = {
        menunggu: 'bg-[#FEF4E6] text-[#9A5E14] border-[#F6DFBC]',
        disetujui: 'bg-[#E8F3EC] text-[#176B45] border-[#C1DFCD]',
        ditolak: 'bg-[#FDECEB] text-[#A4342B] border-[#F5CBC7]',
        dikembalikan: 'bg-[#E3F5EB] text-[#135336] border-[#B6DFC7]',
        baik: 'bg-[#E3F5EB] text-[#135336] border-[#B6DFC7]',
        'rusak ringan': 'bg-[#FEF4E6] text-[#9A5E14] border-[#F6DFBC]',
        'rusak berat': 'bg-[#FDECEB] text-[#A4342B] border-[#F5CBC7]',
        aktif: 'bg-[#E3F5EB] text-[#135336] border-[#B6DFC7]',
        nonaktif: 'bg-[#F2F4F2] text-[#6B7670] border-[#DCE0DD]',
        admin: 'bg-[#176B45] text-white border-[#176B45]',
        petugas: 'bg-[#238A5B] text-white border-[#238A5B]',
        peminjam: 'bg-[#E8F3EC] text-[#135336] border-[#C1DFCD]',
    };

    const labels = {
        menunggu: 'Menunggu',
        disetujui: 'Disetujui',
        ditolak: 'Ditolak',
        dikembalikan: 'Dikembalikan',
        baik: 'Baik',
        'rusak ringan': 'Rusak Ringan',
        'rusak berat': 'Rusak Berat',
        aktif: 'Aktif',
        nonaktif: 'Nonaktif',
        admin: 'Admin',
        petugas: 'Petugas',
        peminjam: 'Peminjam',
    };

    return (
        <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                styles[value] || 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
        >
            {labels[value] || value}
        </span>
    );
}
