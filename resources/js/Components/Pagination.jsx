import { Link } from '@inertiajs/react';

export default function Pagination({ links }) {
    if (!links || links.length <= 3) return null;

    return (
        <div className="flex flex-wrap items-center justify-end gap-1.5 mt-4">
            {links.map((link, idx) => {
                if (!link.url) {
                    return (
                        <span
                            key={idx}
                            className="px-3 py-1.5 text-xs rounded-full border border-[#E6EAE7] text-[#9BA39E] bg-[#F7F8F7]"
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    );
                }

                return (
                    <Link
                        key={idx}
                        href={link.url}
                        preserveScroll
                        className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${
                            link.active
                                ? 'bg-[#176B45] text-white border-[#176B45] font-semibold'
                                : 'bg-white text-[#176B45] border-[#D4DBD6] hover:bg-[#E8F3EC]'
                        }`}
                        dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                );
            })}
        </div>
    );
}
