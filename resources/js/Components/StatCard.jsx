import { ArrowUpRight } from 'lucide-react';

export default function StatCard({ title, value, subtitle, icon: Icon, featured = false }) {
    if (featured) {
        return (
            <div className="rounded-2xl bg-gradient-to-br from-[#135336] via-[#176B45] to-[#238A5B] text-white p-5 shadow-sm flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-white/85">{title}</p>
                    <span className="p-1.5 rounded-full bg-white text-[#135336] shrink-0">
                        <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                </div>
                <div className="mt-3">
                    <p className="text-3xl font-bold tracking-tight">{value}</p>
                    {subtitle && (
                        <p className="mt-1.5 text-[11px] text-white/80 flex items-center gap-1.5">
                            {Icon && <Icon className="w-3.5 h-3.5" />}
                            <span>{subtitle}</span>
                        </p>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl border border-[#E6EAE7] p-5 shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-[#4E5A53]">{title}</p>
                <span className="p-1.5 rounded-full border border-[#E6EAE7] text-[#111814] shrink-0">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
            </div>
            <div className="mt-3">
                <p className="text-3xl font-bold text-[#111814] tracking-tight truncate">{value}</p>
                {subtitle && (
                    <p className="mt-1.5 text-[11px] text-[#7D8781] flex items-center gap-1.5 truncate">
                        {Icon && <Icon className="w-3.5 h-3.5 text-[#176B45] shrink-0" />}
                        <span className="truncate">{subtitle}</span>
                    </p>
                )}
            </div>
        </div>
    );
}
