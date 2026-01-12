'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { ArrowLeft, Plus, Trash2, GripVertical } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { questionApi } from '@/services/api'

const WYSIWYGEditor = dynamic(() => import('@/components/editor/WYSIWYGEditor'), { ssr: false })

const questionTypes = [
    { value: 'multiple_choice', label: 'Çoktan Seçmeli', description: 'Tek doğru cevaplı soru' },
    { value: 'multiple_answer', label: 'Çoklu Yanıt', description: 'Birden fazla doğru cevap' },
    { value: 'true_false', label: 'Doğru/Yanlış', description: 'İki seçenekli soru' },
    { value: 'matching', label: 'Eşleştirme', description: 'Öğeleri eşleştirme' },
    { value: 'fill_in_blank', label: 'Boşluk Doldurma', description: 'Metindeki boşlukları doldurma' },
    { value: 'short_answer', label: 'Kısa Cevap', description: 'Kısa metin yanıt' },
    { value: 'essay', label: 'Kompozisyon', description: 'Uzun metin yanıt' },
    { value: 'ordering', label: 'Sıralama', description: 'Öğeleri doğru sıraya koyma' },
    { value: 'hotspot', label: 'Görsel İşaretleme', description: 'Görsel üzerinde alan seçme' },
    { value: 'drag_and_drop', label: 'Sürükle Bırak', description: 'Öğeleri sürükleyip bırakma' },
    { value: 'code_execution', label: 'Kod Çalıştırma', description: 'Programlama sorusu' },
    { value: 'file_upload', label: 'Dosya Yükleme', description: 'Dosya ile yanıt' },
]

interface Option {
    id: string
    text: string
    isCorrect: boolean
}

export default function NewQuestionPage() {
    const [selectedType, setSelectedType] = useState<string | null>(null)
    const [content, setContent] = useState('')
    const [options, setOptions] = useState<Option[]>([
        { id: '1', text: '', isCorrect: false },
        { id: '2', text: '', isCorrect: false },
        { id: '3', text: '', isCorrect: false },
        { id: '4', text: '', isCorrect: false },
    ])

    const { register, handleSubmit, formState: { errors } } = useForm()

    const addOption = () => {
        setOptions([...options, { id: Date.now().toString(), text: '', isCorrect: false }])
    }

    const removeOption = (id: string) => {
        setOptions(options.filter((o) => o.id !== id))
    }

    const toggleCorrect = (id: string) => {
        if (selectedType === 'multiple_choice') {
            setOptions(options.map((o) => ({ ...o, isCorrect: o.id === id })))
        } else {
            setOptions(options.map((o) => (o.id === id ? { ...o, isCorrect: !o.isCorrect } : o)))
        }
    }

    const updateOptionText = (id: string, text: string) => {
        setOptions(options.map((o) => (o.id === id ? { ...o, text } : o)))
    }

    const router = useRouter()
    const [isSubmitting, setIsSubmitting] = useState(false)

    const onSubmit = async (data: Record<string, unknown>) => {
        try {
            setIsSubmitting(true)
            const payload = {
                ...data, // title, points, difficultyLevel, tags, etc.
                questionType: selectedType,
                content,
                options,
                // For true/false or others where correctAnswer might be in 'data',
                // ensure it matches backend expectation.
                // data.correctAnswer comes from the radio buttons for true/false.
                correctAnswer: data.correctAnswer ? { value: data.correctAnswer } : null,
            }

            await questionApi.createQuestion(payload as any)
            // Show success message (could add toast later)
            alert('Soru başarıyla oluşturuldu!')
            router.push('/dashboard/questions')
        } catch (error) {
            console.error('Failed to create question:', error)
            alert('Soru oluşturulurken bir hata oluştu.')
        } finally {
            setIsSubmitting(false)
        }
    }

    if (!selectedType) {
        return (
            <div className="space-y-6">
                <div className="flex items-center gap-4">
                    <Link href="/dashboard/questions" className="btn btn-ghost">
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Soru Türü Seçin</h1>
                        <p className="text-gray-600 mt-1">12 farklı soru türünden birini seçin</p>
                    </div>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {questionTypes.map((type) => (
                        <button
                            key={type.value}
                            onClick={() => setSelectedType(type.value)}
                            className="card p-6 text-left hover:border-primary-300 hover:shadow-md transition-all group"
                        >
                            <h3 className="font-semibold text-gray-900 group-hover:text-primary-600">
                                {type.label}
                            </h3>
                            <p className="text-sm text-gray-500 mt-1">{type.description}</p>
                        </button>
                    ))}
                </div>
            </div>
        )
    }

    const selectedTypeInfo = questionTypes.find((t) => t.value === selectedType)

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <button onClick={() => setSelectedType(null)} className="btn btn-ghost">
                    <ArrowLeft className="h-5 w-5" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">{selectedTypeInfo?.label} Sorusu</h1>
                    <p className="text-gray-600 mt-1">{selectedTypeInfo?.description}</p>
                </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <div className="card">
                        <div className="card-header">
                            <h2 className="font-semibold text-gray-900">Soru İçeriği</h2>
                        </div>
                        <div className="card-body space-y-4">
                            <div>
                                <label className="label">Soru Başlığı</label>
                                <input
                                    {...register('title', { required: true })}
                                    className="input"
                                    placeholder="Soru başlığı..."
                                />
                            </div>
                            <div>
                                <label className="label">Soru Metni</label>
                                <WYSIWYGEditor value={content} onChange={setContent} />
                            </div>
                        </div>
                    </div>

                    {(selectedType === 'multiple_choice' || selectedType === 'multiple_answer') && (
                        <div className="card">
                            <div className="card-header flex items-center justify-between">
                                <h2 className="font-semibold text-gray-900">Seçenekler</h2>
                                <button type="button" onClick={addOption} className="btn btn-secondary text-sm">
                                    <Plus className="h-4 w-4" />
                                    Seçenek Ekle
                                </button>
                            </div>
                            <div className="card-body space-y-3">
                                {options.map((option, idx) => (
                                    <div key={option.id} className="flex items-center gap-3">
                                        <GripVertical className="h-5 w-5 text-gray-400 cursor-grab" />
                                        <button
                                            type="button"
                                            onClick={() => toggleCorrect(option.id)}
                                            className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-colors ${option.isCorrect
                                                ? 'bg-green-500 border-green-500 text-white'
                                                : 'border-gray-300 hover:border-green-400'
                                                }`}
                                        >
                                            {option.isCorrect && '✓'}
                                        </button>
                                        <span className="text-sm font-medium text-gray-500 w-6">
                                            {String.fromCharCode(65 + idx)}
                                        </span>
                                        <input
                                            value={option.text}
                                            onChange={(e) => updateOptionText(option.id, e.target.value)}
                                            className="input flex-1"
                                            placeholder={`Seçenek ${String.fromCharCode(65 + idx)}`}
                                        />
                                        {options.length > 2 && (
                                            <button
                                                type="button"
                                                onClick={() => removeOption(option.id)}
                                                className="p-2 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-600"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {selectedType === 'true_false' && (
                        <div className="card">
                            <div className="card-header">
                                <h2 className="font-semibold text-gray-900">Doğru Cevap</h2>
                            </div>
                            <div className="card-body">
                                <div className="flex gap-4">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input type="radio" {...register('correctAnswer')} value="true" className="w-4 h-4" />
                                        <span className="font-medium">Doğru</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input type="radio" {...register('correctAnswer')} value="false" className="w-4 h-4" />
                                        <span className="font-medium">Yanlış</span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    )}

                    {selectedType === 'code_execution' && (
                        <div className="card">
                            <div className="card-header">
                                <h2 className="font-semibold text-gray-900">Kod Ayarları</h2>
                            </div>
                            <div className="card-body space-y-4">
                                <div>
                                    <label className="label">Programlama Dili</label>
                                    <select {...register('codeLanguage')} className="input">
                                        <option value="python">Python</option>
                                        <option value="javascript">JavaScript</option>
                                        <option value="java">Java</option>
                                        <option value="cpp">C++</option>
                                        <option value="csharp">C#</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="label">Başlangıç Kodu</label>
                                    <textarea
                                        {...register('codeTemplate')}
                                        className="input font-mono text-sm"
                                        rows={6}
                                        placeholder="def solution():\n    # Kodunuzu buraya yazın\n    pass"
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="space-y-6">
                    <div className="card">
                        <div className="card-header">
                            <h2 className="font-semibold text-gray-900">Ayarlar</h2>
                        </div>
                        <div className="card-body space-y-4">
                            <div>
                                <label className="label">Kategori</label>
                                <select {...register('categoryId')} className="input">
                                    <option value="">Kategori seçin</option>
                                    <option value="1">Programlama</option>
                                    <option value="2">Veritabanı</option>
                                    <option value="3">Algoritmalar</option>
                                </select>
                            </div>
                            <div>
                                <label className="label">Puan</label>
                                <input
                                    type="number"
                                    {...register('points', { min: 1 })}
                                    className="input"
                                    defaultValue={5}
                                />
                            </div>
                            <div>
                                <label className="label">Zorluk (1-5)</label>
                                <input
                                    type="range"
                                    {...register('difficultyLevel')}
                                    min={1}
                                    max={5}
                                    defaultValue={2}
                                    className="w-full"
                                />
                            </div>
                            <div>
                                <label className="label">Etiketler</label>
                                <input {...register('tags')} className="input" placeholder="python, değişken" />
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3">
                        <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full">
                            {isSubmitting ? 'Kaydediliyor...' : 'Soruyu Kaydet'}
                        </button>
                        <button type="button" onClick={() => alert('Önizleme modu yakında eklenecektir.')} className="btn btn-secondary w-full">
                            Önizleme
                        </button>
                    </div>
                </div>
            </form>
        </div>
    )
}
