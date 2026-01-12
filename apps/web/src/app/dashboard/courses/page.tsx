'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plus, Search, Filter, MoreVertical, Edit, Trash2, Eye, Users } from 'lucide-react'

const mockCourses = [
    {
        id: '1',
        code: 'CS101',
        title: 'Programlama Temelleri',
        description: 'Python ile programlamaya giriş',
        enrollmentCount: 156,
        moduleCount: 8,
        isPublished: true,
    },
    {
        id: '2',
        code: 'CS201',
        title: 'Veri Yapıları ve Algoritmalar',
        description: 'Temel veri yapıları ve algoritma analizi',
        enrollmentCount: 89,
        moduleCount: 12,
        isPublished: true,
    },
    {
        id: '3',
        code: 'DB101',
        title: 'Veritabanı Yönetimi',
        description: 'SQL ve veritabanı tasarımı',
        enrollmentCount: 0,
        moduleCount: 6,
        isPublished: false,
    },
]

export default function CoursesPage() {
    const [searchQuery, setSearchQuery] = useState('')

    const filteredCourses = mockCourses.filter(
        (course) =>
            course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            course.code.toLowerCase().includes(searchQuery.toLowerCase())
    )

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Dersler</h1>
                    <p className="text-gray-600 mt-1">Tüm dersleri yönetin ve düzenleyin</p>
                </div>
                <Link href="/dashboard/courses/new" className="btn btn-primary">
                    <Plus className="h-5 w-5" />
                    Yeni Ders
                </Link>
            </div>

            <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Ders ara..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="input pl-10"
                    />
                </div>
                <button className="btn btn-secondary">
                    <Filter className="h-5 w-5" />
                    Filtrele
                </button>
            </div>

            <div className="grid gap-6">
                {filteredCourses.map((course) => (
                    <div key={course.id} className="card hover:shadow-md transition-shadow">
                        <div className="p-6 flex items-start gap-6">
                            <div className="w-24 h-24 bg-gradient-to-br from-primary-400 to-primary-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">
                                {course.code}
                            </div>
                            <div className="flex-1">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900">{course.title}</h3>
                                        <p className="text-gray-600 text-sm mt-1">{course.description}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {course.isPublished ? (
                                            <span className="badge badge-success">Yayında</span>
                                        ) : (
                                            <span className="badge badge-warning">Taslak</span>
                                        )}
                                        <div className="relative group">
                                            <button className="p-2 hover:bg-gray-100 rounded-lg">
                                                <MoreVertical className="h-5 w-5 text-gray-500" />
                                            </button>
                                            <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                                                <Link
                                                    href={`/dashboard/courses/${course.id}`}
                                                    className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                    Görüntüle
                                                </Link>
                                                <Link
                                                    href={`/dashboard/courses/${course.id}/edit`}
                                                    className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                                                >
                                                    <Edit className="h-4 w-4" />
                                                    Düzenle
                                                </Link>
                                                <button className="flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full">
                                                    <Trash2 className="h-4 w-4" />
                                                    Sil
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-6 mt-4 text-sm text-gray-500">
                                    <span className="flex items-center gap-1">
                                        <Users className="h-4 w-4" />
                                        {course.enrollmentCount} öğrenci
                                    </span>
                                    <span>{course.moduleCount} modül</span>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {filteredCourses.length === 0 && (
                <div className="text-center py-12">
                    <p className="text-gray-500">Ders bulunamadı</p>
                </div>
            )}
        </div>
    )
}
