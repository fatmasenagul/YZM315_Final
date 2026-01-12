'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { examApi, questionApi } from '@/services/api'
import { ArrowLeft, Save, Loader2, Plus, X } from 'lucide-react'
import Link from 'next/link'
import { clsx } from 'clsx'

const schema = z.object({
    title: z.string().min(3, 'Başlık en az 3 karakter olmalıdır'),
    courseId: z.string().optional(),
    durationMinutes: z.number().min(5, 'Süre en az 5 dakika olmalıdır'),
    passingScore: z.number().min(0).max(100, 'Geçme notu 0-100 arasında olmalıdır'),
    description: z.string().optional(),
})

type FormData = z.infer<typeof schema>

export default function NewExamPage() {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
    const [showQuestionModal, setShowQuestionModal] = useState(false)
    const [availableQuestions, setAvailableQuestions] = useState<any[]>([])
    const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([])
    const [createdExamId, setCreatedExamId] = useState<string | null>(null)

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<FormData>({
        resolver: zodResolver(schema),
        defaultValues: {
            durationMinutes: 60,
            passingScore: 50,
        },
    })

    useEffect(() => {
        // Load questions when modal opens
        if (showQuestionModal && availableQuestions.length === 0) {
            (questionApi.getQuestions() as Promise<any>).then(res => {
                setAvailableQuestions(res.data)
            }).catch(console.error)
        }
    }, [showQuestionModal])

    const toggleQuestion = (id: string) => {
        setSelectedQuestionIds(prev =>
            prev.includes(id) ? prev.filter(q => q !== id) : [...prev, id]
        )
    }

    const onSubmit = async (data: FormData) => {
        setIsLoading(true)
        setError('')
        try {
            // 1. Create Exam
            const response = (await examApi.createExam(data)) as any
            const newExamId = response.data.id

            // 2. Add Selected Questions
            if (selectedQuestionIds.length > 0) {
                await examApi.addQuestions(newExamId, selectedQuestionIds)
            }

            // 3. Publish Exam (Auto-publish for now to ensure visibility on Student Dashboard)
            await examApi.publishExam(newExamId)

            // 4. Show Success Screen
            setCreatedExamId(newExamId)

        } catch (err: any) {
            console.error(err)
            setError(err.response?.data?.message || 'Sınav oluşturulurken bir hata oluştu.')
        } finally {
            setIsLoading(false)
        }
    }

    if (createdExamId) {
        return (
            <div className="max-w-2xl mx-auto space-y-6 text-center py-12">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Save className="h-8 w-8 text-green-600" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900">Sınav Başarıyla Oluşturuldu!</h2>
                <p className="text-gray-600 max-w-md mx-auto">
                    Sınav öğrencilerin paneline eklendi. Aşağıdaki butonu kullanarak SEB yapılandırma dosyasını indirebilir veya paylaşabilirsiniz.
                </p>

                <div className="flex flex-col gap-4 mt-8 max-w-sm mx-auto">
                    <a
                        href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1'}/exams/${createdExamId}/seb-config`}
                        className="btn btn-primary w-full py-3 flex items-center justify-center gap-2"
                        target="_blank"
                    >
                        <Save className="h-5 w-5" />
                        SEB Yapılandırmasını İndir (.seb)
                    </a>

                    <Link href="/dashboard/exams" className="btn btn-outline w-full">
                        Sınav Listesine Dön
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex items-center gap-4">
                <Link
                    href="/dashboard/exams"
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-600"
                >
                    <ArrowLeft className="h-5 w-5" />
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Yeni Sınav Oluştur</h1>
                    <p className="text-gray-600">Sınav detaylarını giriniz</p>
                </div>
            </div>

            <div className="card p-6">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    {error && (
                        <div className="p-4 bg-red-50 text-red-600 rounded-lg text-sm">
                            {error}
                        </div>
                    )}

                    <div className="space-y-4">
                        {/* Basic Info */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Sınav Başlığı
                            </label>
                            <input
                                {...register('title')}
                                type="text"
                                className="input w-full"
                                placeholder="Örn: Vize Sınavı"
                            />
                            {errors.title && (
                                <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Süre (Dakika)
                                </label>
                                <input
                                    {...register('durationMinutes', { valueAsNumber: true })}
                                    type="number"
                                    className="input w-full"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Geçme Notu
                                </label>
                                <input
                                    {...register('passingScore', { valueAsNumber: true })}
                                    type="number"
                                    className="input w-full"
                                />
                            </div>
                        </div>

                        {/* Question Selection */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Sınav Soruları ({selectedQuestionIds.length} Seçildi)
                            </label>
                            <button
                                type="button"
                                onClick={() => setShowQuestionModal(true)}
                                className="btn btn-outline w-full border-dashed border-2 py-4 flex flex-col items-center gap-2 hover:bg-gray-50"
                            >
                                <Plus className="h-6 w-6 text-gray-400" />
                                <span className="text-gray-600">Soru Bankasından Ekle</span>
                            </button>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <Link href="/dashboard/exams" className="btn btn-ghost">
                            İptal
                        </Link>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="btn btn-primary min-w-[120px]"
                        >
                            {isLoading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <>
                                    <Save className="h-4 w-4" />
                                    Oluştur
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>

            {/* Question Selection Modal */}
            {showQuestionModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[80vh] flex flex-col">
                        <div className="p-4 border-b flex items-center justify-between">
                            <h3 className="font-bold text-lg">Soru Seç</h3>
                            <button onClick={() => setShowQuestionModal(false)}>
                                <X className="h-5 w-5 text-gray-500" />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-2">
                            {availableQuestions.map((q) => (
                                <div
                                    key={q.id}
                                    onClick={() => toggleQuestion(q.id)}
                                    className={clsx(
                                        "p-4 border rounded-lg cursor-pointer transition-colors flex items-center gap-3",
                                        selectedQuestionIds.includes(q.id)
                                            ? "border-primary-500 bg-primary-50"
                                            : "border-gray-200 hover:border-primary-300"
                                    )}
                                >
                                    <div className={clsx(
                                        "w-5 h-5 rounded border flex items-center justify-center",
                                        selectedQuestionIds.includes(q.id)
                                            ? "bg-primary-500 border-primary-500"
                                            : "border-gray-300"
                                    )}>
                                        {selectedQuestionIds.includes(q.id) && <div className="w-2 h-2 bg-white rounded-full" />}
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-medium text-gray-900">{q.title}</p>
                                        <p className="text-xs text-gray-500">{q.category} • {q.points} Puan</p>
                                    </div>
                                </div>
                            ))}
                            {availableQuestions.length === 0 && (
                                <div className="text-center py-8 text-gray-500">
                                    Henüz soru bankasında soru yok.
                                </div>
                            )}
                        </div>
                        <div className="p-4 border-t flex justify-end">
                            <button
                                onClick={() => setShowQuestionModal(false)}
                                className="btn btn-primary"
                            >
                                Seçimi Tamamla
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
