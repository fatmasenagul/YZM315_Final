'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { AlertTriangle, Download, Play, BookOpen, Clock, AlertCircle } from 'lucide-react'
import { api } from '@/services/api' // Assuming a generic api client exists
import { examApi } from '@/services/api'

export default function ExamStartPage() {
    const params = useParams()
    const router = useRouter()
    const [isSEB, setIsSEB] = useState(false)
    const [loading, setLoading] = useState(true)
    const [exam, setExam] = useState<any>(null)
    const [error, setError] = useState('')

    useEffect(() => {
        // 1. User Agent Kontrolü
        const userAgent = window.navigator.userAgent
        const detectedSEB = /SEB|SafeExamBrowser/.test(userAgent)
        setIsSEB(detectedSEB)

        // 2. Sınav Detaylarını Getir
        const fetchExam = async () => {
            try {
                const response = await examApi.getExam(params.id as string) as any
                if (response.success) {
                    setExam(response.data)
                } else {
                    setError('Sınav bilgileri alınamadı.')
                }
            } catch (err) {
                console.error(err)
                setError('Sınav yüklenirken hata oluştu.')
            } finally {
                setLoading(false)
            }
        }

        fetchExam()
    }, [params.id])

    const handleDownloadConfig = async () => {
        // Backend'den .seb dosyasını indir
        // API client typically handles JSON, so we might need a direct window.open or custom fetch for blob
        const token = localStorage.getItem('accessToken')
        const downloadUrl = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1'}/exams/${params.id}/download-config`

        // Fetch with auth header to get the blob
        try {
            const res = await fetch(downloadUrl, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })

            if (!res.ok) throw new Error('Download failed')

            const blob = await res.blob()
            const url = window.URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `exam-${params.id}.seb`
            document.body.appendChild(a)
            a.click()
            window.URL.revokeObjectURL(url)
            document.body.removeChild(a)
        } catch (e) {
            alert('Konfigürasyon dosyası indirilemedi. Lütfen giriş yaptığınızdan emin olun.')
        }
    }

    const handleStartExam = async () => {
        try {
            setLoading(true)
            const response = await examApi.startExam(params.id as string) as any

            if (response.success) {
                // Sınav arayüzüne yönlendir (Örn: /exam-runner/:attemptId)
                // Şimdilik basitçe logluyoruz veya bir sonraki sayfaya atıyoruz
                const attemptId = response.data.attemptId;
                // router.push(`/dashboard/exams/${params.id}/runner/${attemptId}`)
                alert('Sınav Başlatıldı! (Runner arayüzü eklenecek)')
            }
        } catch (err: any) {
            alert(err.response?.data?.message || 'Sınav başlatılamadı. SEB kullandığınızdan emin olun.')
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return <div className="p-8 text-center text-gray-500">Yükleniyor...</div>
    }

    if (error) {
        return (
            <div className="p-8 text-center text-red-500">
                <AlertCircle className="h-12 w-12 mx-auto mb-4" />
                <h2 className="text-xl font-bold">Hata</h2>
                <p>{error}</p>
            </div>
        )
    }

    return (
        <div className="max-w-4xl mx-auto py-12 px-4">
            <div className="card bg-white shadow-lg rounded-xl overflow-hidden">
                {/* Header */}
                <div className="bg-slate-900 text-white p-8">
                    <h1 className="text-3xl font-bold mb-2">{exam?.title || 'Sınav Başlığı'}</h1>
                    <div className="flex items-center gap-6 text-slate-300">
                        <div className="flex items-center gap-2">
                            <BookOpen className="h-5 w-5" />
                            <span>{exam?.courseId || 'Genel Sınav'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Clock className="h-5 w-5" />
                            <span>{exam?.durationMinutes || 60} Dakika</span>
                        </div>
                    </div>
                </div>

                {/* Body */}
                <div className="p-8">
                    {!isSEB ? (
                        /* DURUM A: Normal Tarayıcı */
                        <div className="space-y-6">
                            <div className="bg-amber-50 border-l-4 border-amber-500 p-4">
                                <div className="flex items-start">
                                    <AlertTriangle className="h-6 w-6 text-amber-600 mr-3 mt-0.5" />
                                    <div>
                                        <h3 className="font-bold text-amber-800">Güvenli Sınav Tarayıcısı (SEB) Gerekli</h3>
                                        <p className="text-amber-700 mt-1">
                                            Bu sınava girmek için <strong>Safe Exam Browser</strong> kullanmanız gerekmektedir.
                                            Standart tarayıcılar (Chrome, Edge, Safari vb.) ile sınava giriş yapılamaz.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-gray-50 p-6 rounded-lg text-center">
                                <p className="text-gray-600 mb-6">
                                    Lütfen aşağıdaki butona tıklayarak sınav yapılandırma dosyasını (.seb) indirin ve açın.
                                    Bilgisayarınız kilitlenecek ve güvenli sınav ortamı açılacaktır.
                                </p>
                                <button
                                    onClick={handleDownloadConfig}
                                    className="btn bg-slate-800 text-white hover:bg-slate-700 px-8 py-4 rounded-lg flex items-center gap-3 mx-auto transition-all transform hover:scale-105"
                                >
                                    <Download className="h-6 w-6" />
                                    <span className="text-lg font-semibold">.SEB Ayar Dosyasını İndir</span>
                                </button>
                            </div>
                        </div>
                    ) : (
                        /* DURUM B: SEB İçinde */
                        <div className="space-y-6">
                            <div className="bg-green-50 border-l-4 border-green-500 p-4">
                                <div className="flex items-start">
                                    <AlertCircle className="h-6 w-6 text-green-600 mr-3 mt-0.5" />
                                    <div>
                                        <h3 className="font-bold text-green-800">Güvenli Ortam Doğrulandı</h3>
                                        <p className="text-green-700 mt-1">
                                            Safe Exam Browser algılandı. Sınava başlayabilirsiniz.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="text-center py-8">
                                <button
                                    onClick={handleStartExam}
                                    className="btn bg-green-600 text-white hover:bg-green-700 px-12 py-5 rounded-xl shadow-lg flex items-center gap-3 mx-auto transition-all transform hover:scale-105 text-xl font-bold"
                                >
                                    <Play className="h-8 w-8" />
                                    Sınavı Başlat
                                </button>
                                <p className="text-gray-500 mt-4 text-sm">
                                    Sınav başladığında süreniz işlemeye başlayacaktır.
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
