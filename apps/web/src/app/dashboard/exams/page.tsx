'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Plus, Search, Filter, Trash2, Eye, Calendar, Users, Loader2 } from 'lucide-react'
import { examApi } from '@/services/api'

export default function ExamsPage() {
    const [exams, setExams] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')
    const [deleting, setDeleting] = useState<string | null>(null)

    const fetchExams = async () => {
        try {
            const res = await examApi.getExams() as any
            setExams(res.data || [])
        } catch (error) {
            console.error('Failed to fetch exams:', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchExams()
    }, [])

    const handleDelete = async (examId: string, examTitle: string) => {
        if (!confirm(`"${examTitle}" sınavını silmek istediğinizden emin misiniz? Bu işlem geri alınamaz ve öğrencilerin de erişimi engellenecektir.`)) {
            return
        }

        setDeleting(examId)
        try {
            await examApi.deleteExam(examId)
            // Remove from local state
            setExams(prev => prev.filter(e => e.id !== examId))
        } catch (error) {
            console.error('Failed to delete exam:', error)
            alert('Sınav silinirken bir hata oluştu.')
        } finally {
            setDeleting(null)
        }
    }

    const filteredExams = exams.filter((exam) =>
        exam.title?.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'published':
            case 'active':
                return <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">Aktif</span>
            case 'draft':
                return <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">Taslak</span>
            case 'completed':
                return <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">Tamamlandı</span>
            default:
                return <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">{status}</span>
        }
    }

    if (loading) {
        return (
            <div className="flex justify-center items-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Sınavlar</h1>
                    <p className="text-gray-600 mt-1">Sınav oluşturun ve yönetin</p>
                </div>
                <Link href="/dashboard/exams/new" className="btn btn-primary">
                    <Plus className="h-5 w-5" />
                    Yeni Sınav
                </Link>
            </div>

            <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Sınav ara..."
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

            <div className="grid gap-4">
                {filteredExams.map((exam) => (
                    <div key={exam.id} className="card p-6 hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between">
                            <div className="flex-1">
                                <div className="flex items-center gap-3">
                                    <h3 className="text-lg font-semibold text-gray-900">{exam.title}</h3>
                                    {getStatusBadge(exam.status)}
                                </div>
                                <p className="text-sm text-gray-500 mt-1">{exam.description || 'Açıklama yok'}</p>
                                <div className="flex items-center gap-6 mt-4 text-sm text-gray-600">
                                    <span>{exam.duration_minutes || 60} dakika</span>
                                    <span>Geçme Notu: {exam.passing_score || 50}</span>
                                    {exam.created_at && (
                                        <span className="flex items-center gap-1">
                                            <Calendar className="h-4 w-4" />
                                            {new Date(exam.created_at).toLocaleDateString('tr-TR')}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Link href={`/dashboard/exams/${exam.id}`} className="btn btn-ghost">
                                    <Eye className="h-4 w-4" />
                                </Link>
                                <button
                                    onClick={() => handleDelete(exam.id, exam.title)}
                                    disabled={deleting === exam.id}
                                    className="btn btn-ghost text-red-600 hover:bg-red-50 disabled:opacity-50"
                                >
                                    {deleting === exam.id ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Trash2 className="h-4 w-4" />
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {filteredExams.length === 0 && (
                <div className="text-center py-12">
                    <p className="text-gray-500">Henüz sınav oluşturulmamış.</p>
                    <Link href="/dashboard/exams/new" className="text-indigo-600 hover:underline mt-2 inline-block">
                        İlk sınavı oluştur →
                    </Link>
                </div>
            )}
        </div>
    )
}
