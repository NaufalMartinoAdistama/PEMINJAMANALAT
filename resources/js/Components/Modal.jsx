import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#0B2217]/55 backdrop-blur-xs">
            <div className={`bg-white rounded-2xl shadow-2xl border border-[#E6EAE7] w-full ${maxWidth} overflow-hidden`}>
                <div className="flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4 bg-[#F7F8F7] border-b border-[#E6EAE7]">
                    <h3 className="text-sm sm:text-base font-bold text-[#111814] truncate pr-2">{title}</h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-[#6B7670] hover:text-[#111814] hover:bg-[#E8ECE9] transition-colors shrink-0"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <div className="p-4 sm:p-6 max-h-[82dvh] overflow-y-auto">{children}</div>
            </div>
        </div>
    );
}
