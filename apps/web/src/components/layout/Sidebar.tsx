'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { clsx } from 'clsx'
import {
    LayoutDashboard,
    BookOpen,
    FileQuestion,
    ClipboardList,
    Users,
    Settings,
    LogOut,
    GraduationCap,
    ChevronDown,
    Menu,
    X,
    Scan,
} from 'lucide-react'
import { useState, useEffect } from 'react'

const instructorNavigation = [
    { name: 'Optik Okuyucu', href: '/dashboard/optical', icon: Scan },
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Dersler', href: '/dashboard/courses', icon: BookOpen },
    { name: 'Soru Bankası', href: '/dashboard/questions', icon: FileQuestion },
    { name: 'Sınavlar', href: '/dashboard/exams', icon: ClipboardList },
    { name: 'Kullanıcılar', href: '/dashboard/users', icon: Users },
    { name: 'Ayarlar', href: '/dashboard/settings', icon: Settings },
]

const studentNavigation = [
    { name: 'Sınavlarım', href: '/dashboard/student', icon: LayoutDashboard },
    { name: 'Optik Okuyucu', href: '/dashboard/optical', icon: Scan },
]

export default function Sidebar() {
    const pathname = usePathname()
    const router = useRouter()
    const [isMobileOpen, setIsMobileOpen] = useState(false)
    const [userRole, setUserRole] = useState<string | null>(null);

    useEffect(() => {
        // Client-side only: check local storage
        const role = localStorage.getItem('userRole');
        setUserRole(role);
    }, []);

    const navigation = userRole === 'student' ? studentNavigation : instructorNavigation;

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('userRole');
        router.push('/login');
    };

    return (
        <>
            <button
                onClick={() => setIsMobileOpen(!isMobileOpen)}
                className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-lg"
            >
                {isMobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>

            <div
                className={clsx(
                    'fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 lg:translate-x-0',
                    isMobileOpen ? 'translate-x-0' : '-translate-x-full'
                )}
            >
                <div className="flex flex-col h-full">
                    <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-100">
                        <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
                            <GraduationCap className="h-6 w-6 text-white" />
                        </div>
                        <div>
                            <h1 className="font-bold text-gray-900">LMS-2025 (TEST)</h1>
                            <p className="text-xs text-gray-500">
                                {userRole === 'student' ? 'Öğrenci Paneli' : 'Admin Panel'}
                            </p>
                        </div>
                    </div>

                    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin">
                        {navigation.map((item) => {
                            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
                            return (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    onClick={() => setIsMobileOpen(false)}
                                    className={clsx(
                                        'sidebar-link',
                                        isActive && 'sidebar-link-active'
                                    )}
                                >
                                    <item.icon className="h-5 w-5" />
                                    {item.name}
                                </Link>
                            )
                        })}
                    </nav>

                    <div className="p-3 border-t border-gray-100">
                        <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-gray-50">
                            <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                                <span className="text-sm font-medium text-primary-700">
                                    {userRole === 'student' ? 'ÖĞ' : 'AY'}
                                </span>
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 truncate">
                                    {userRole === 'student' ? 'Öğrenci' : 'Admin User'}
                                </p>
                                <p className="text-xs text-gray-500 truncate">
                                    {userRole === 'student' ? 'ogrenci@lms.com' : 'admin@lms2025.com'}
                                </p>
                            </div>
                            <ChevronDown className="h-4 w-4 text-gray-400" />
                        </div>
                        <button
                            onClick={handleLogout}
                            className="sidebar-link w-full mt-2 text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                            <LogOut className="h-5 w-5" />
                            Çıkış Yap
                        </button>
                    </div>
                </div>
            </div>

            {isMobileOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-30 lg:hidden"
                    onClick={() => setIsMobileOpen(false)}
                />
            )}
        </>
    )
}
