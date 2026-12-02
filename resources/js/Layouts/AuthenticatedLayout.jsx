import { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    Activity,
    ArrowLeftRight,
    Bell,
    Calendar,
    CheckCircle2,
    ClipboardCheck,
    Clock,
    Cpu,
    FileSpreadsheet,
    FolderKanban,
    HardDrive,
    History,
    LayoutDashboard,
    LogOut,
    Mail,
    Menu,
    Package,
    PlusCircle,
    RotateCcw,
    Search,
    Settings,
    Users,
    X,
    AlertCircle,
    User as UserIcon,
} from 'lucide-react';
import StatusBadge from '../Components/StatusBadge';

function RealTimeClock() {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const formattedDate = now.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });

    const formattedTime = now.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
    });

    return (
        <div className="flex items-center gap-2 sm:gap-2.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-white border border-[#E6EAE7] text-[11px] sm:text-xs shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 text-[#4E5A53] font-medium">
                <Calendar className="w-3.5 h-3.5 text-[#176B45]" />
                <span>{formattedDate}</span>
            </span>
            <span className="hidden md:block h-3.5 w-px bg-[#DCE0DD]" />
            <span className="inline-flex items-center gap-1 sm:gap-1.5 font-mono font-bold text-[#135336] tabular-nums min-w-[64px] sm:min-w-[78px]">
                <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#176B45] shrink-0" />
                <span>{formattedTime}</span>
            </span>
        </div>
    );
}

export default function AuthenticatedLayout({ title, children }) {
    const { auth, flash, app_settings } = usePage().props;
    const user = auth?.user;
    const currentPath = usePage().url;
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const menusByRole = {
        admin: [
            { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
            { label: 'Kelola Users', href: '/admin/users', icon: Users },
            { label: 'Kategori Alat', href: '/admin/kategori', icon: FolderKanban },
            { label: 'Alat & Barcode', href: '/admin/alat', icon: Package },
            { label: 'Transaksi', href: '/admin/transaksi', icon: ArrowLeftRight },
            { label: 'Laporan (PDF/XLS)', href: '/admin/laporan', icon: FileSpreadsheet },
            { label: 'Log Aktivitas', href: '/admin/log-aktivitas', icon: Activity },
            { label: 'Pengaturan', href: '/admin/pengaturan', icon: Settings },
            { label: 'Backup & Restore', href: '/admin/backup-restore', icon: HardDrive },
        ],
        petugas: [
            { label: 'Dashboard', href: '/petugas/dashboard', icon: LayoutDashboard },
            { label: 'Peminjaman Manual', href: '/petugas/peminjaman-baru', icon: PlusCircle },
            { label: 'Validasi Peminjaman', href: '/petugas/validasi', icon: ClipboardCheck },
            { label: 'Proses Pengembalian', href: '/petugas/pengembalian', icon: RotateCcw },
            { label: 'Riwayat & Bukti', href: '/petugas/riwayat', icon: History },
            { label: 'Daftar & Stok Alat', href: '/petugas/alat', icon: Package },
            { label: 'Laporan (PDF/XLS)', href: '/petugas/laporan', icon: FileSpreadsheet },
        ],
        peminjam: [
            { label: 'Katalog Alat Lab', href: '/peminjam/alat', icon: Package },
            { label: 'Riwayat Peminjaman', href: '/peminjam/riwayat', icon: History },
        ],
    };

    const navItems = menusByRole[user?.role] || [];

    const handleLogout = (e) => {
        e.preventDefault();
        router.post('/logout');
    };

    const isActive = (href) => currentPath === href || currentPath.startsWith(`${href}?`);

    const renderSidebarContent = () => (
        <div className="flex flex-col h-full bg-gradient-to-b from-[#0F3D27] via-[#135336] to-[#176B45] text-white select-none">
            {/* Brand Header */}
            <div className="px-5 pt-6 pb-5 flex items-center gap-3 border-b border-white/10">
                {app_settings?.logo_url ? (
                    <img
                        src={app_settings.logo_url}
                        alt="Logo"
                        className="w-9 h-9 rounded-full object-cover bg-white p-0.5 shadow-xs shrink-0"
                    />
                ) : (
                    <div className="w-9 h-9 rounded-full bg-white text-[#135336] flex items-center justify-center shadow-xs shrink-0">
                        <Cpu className="w-5 h-5" />
                    </div>
                )}
                <div className="min-w-0">
                    <span className="block text-sm font-bold tracking-tight text-white truncate">
                        {app_settings?.nama_aplikasi || 'SIM-LAB RPL'}
                    </span>
                    <span className="block text-[10px] text-white/70 truncate">
                        {app_settings?.nama_instansi || 'Lab RPL'}
                    </span>
                </div>
            </div>

            {/* Menu Section */}
            <div className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
                <div>
                    <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-white/60">
                        Menu
                    </p>
                    <nav className="space-y-1">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const active = isActive(item.href);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setSidebarOpen(false)}
                                    className={`relative flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-colors ${
                                        active
                                            ? 'bg-white text-[#135336] font-semibold shadow-xs'
                                            : 'text-white/80 hover:text-white hover:bg-white/10 font-medium'
                                    }`}
                                >
                                    {active && (
                                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-[#238A5B] rounded-r-full" />
                                    )}
                                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#176B45]' : 'text-white/70'}`} />
                                    <span className="truncate">{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                <div>
                    <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-white/60">
                        General
                    </p>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                    >
                        <LogOut className="w-4 h-4 text-white/70" />
                        <span>Logout</span>
                    </button>
                </div>
            </div>

            {/* Bottom Info Card */}
            <div className="p-4">
                <div className="rounded-2xl bg-black/20 border border-white/15 text-white p-4">
                    <p className="text-xs font-bold leading-snug">Inventaris Lab RPL</p>
                    <p className="text-[10px] text-white/75 mt-1">
                        Dukungan Barcode Scanner & RFID Reader aktif.
                    </p>
                    <div className="mt-3 inline-flex items-center px-3 py-1 rounded-full bg-white/15 text-[10px] font-semibold">
                        Role: {user?.role}
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen flex bg-[#F7F8F7]">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:block w-64 shrink-0 print:hidden">
                <div className="fixed inset-y-0 left-0 w-64 z-30">
                    {renderSidebarContent()}
                </div>
            </aside>

            {/* Mobile Sidebar Drawer */}
            {sidebarOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div
                        className="fixed inset-0 bg-[#0B2217]/55 backdrop-blur-xs"
                        onClick={() => setSidebarOpen(false)}
                    />
                    <div className="relative w-64 max-w-[82vw] h-full z-10 shadow-2xl">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(false)}
                            className="absolute top-4 right-3 p-1.5 rounded-lg bg-white/10 text-white/85 hover:text-white hover:bg-white/20 z-20"
                        >
                            <X className="w-5 h-5" />
                        </button>
                        {renderSidebarContent()}
                    </div>
                </div>
            )}

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 pt-16 overflow-x-hidden print:pt-0">
                <header className="fixed top-0 left-0 right-0 lg:left-64 z-20 bg-[#F7F8F7] border-b border-[#E6EAE7] h-16 px-3 sm:px-6 lg:px-7 flex items-center justify-between gap-2 sm:gap-4 print:hidden">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden p-2 rounded-xl bg-white border border-[#E6EAE7] text-[#176B45]"
                        >
                            <Menu className="w-5 h-5" />
                        </button>

                        <div className="hidden md:flex items-center rounded-full bg-white border border-[#E6EAE7] px-3.5 py-1.5 w-64 lg:w-80">
                            <Search className="w-3.5 h-3.5 text-[#8B958F] mr-2" />
                            <span className="text-xs text-[#8B958F] flex-1 truncate">{title || 'Search'}</span>
                            <span className="px-1.5 py-0.5 rounded bg-[#F2F4F2] text-[10px] font-semibold text-[#6B7670]">
                                ⌘ F
                            </span>
                        </div>
                        <h1 className="md:hidden text-sm font-bold text-[#111814] truncate">{title}</h1>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <RealTimeClock />
                        <StatusBadge value={user?.role} />
                        <span className="hidden sm:inline-flex p-2 rounded-full bg-white border border-[#E6EAE7] text-[#4E5A53]">
                            <Mail className="w-4 h-4" />
                        </span>
                        <span className="hidden sm:inline-flex p-2 rounded-full bg-white border border-[#E6EAE7] text-[#4E5A53]">
                            <Bell className="w-4 h-4" />
                        </span>
                        <div className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full bg-white border border-[#E6EAE7]">
                            <div className="w-7 h-7 rounded-full bg-[#E8F3EC] text-[#176B45] flex items-center justify-center">
                                <UserIcon className="w-4 h-4" />
                            </div>
                            <div className="hidden sm:block leading-tight">
                                <p className="text-xs font-semibold text-[#111814] max-w-32 truncate">
                                    {user?.nama_lengkap}
                                </p>
                                <p className="text-[10px] text-[#7D8781] truncate">@{user?.username}</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleLogout}
                            title="Logout"
                            className="p-2 rounded-full bg-white border border-[#E6EAE7] text-[#4E5A53] hover:bg-rose-50 hover:text-rose-600 transition-colors"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </header>

                <main className="flex-1 p-3 sm:p-5 lg:p-6 max-w-7xl w-full mx-auto">
                    {flash?.success && (
                        <div className="mb-5 flex items-start gap-3 p-4 rounded-2xl bg-[#E8F5EE] border border-[#BBE0CA] text-[#135336] text-sm">
                            <CheckCircle2 className="w-5 h-5 text-[#176B45] shrink-0 mt-0.5" />
                            <span>{flash.success}</span>
                        </div>
                    )}

                    {flash?.error && (
                        <div className="mb-5 flex items-start gap-3 p-4 rounded-2xl bg-[#FDECEA] border border-[#F5C6C0] text-[#962D22] text-sm">
                            <AlertCircle className="w-5 h-5 text-[#D14334] shrink-0 mt-0.5" />
                            <span>{flash.error}</span>
                        </div>
                    )}

                    {children}
                </main>
            </div>
        </div>
    );
}
