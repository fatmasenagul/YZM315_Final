'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Plus, Search, Filter, MoreVertical, Edit, Trash2, Copy, Eye } from 'lucide-react'
import { clsx } from 'clsx'
import { questionApi } from '@/services/api'

export default function QuestionsPage() {
    const [questions, setQuestions] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedType, setSelectedType] = useState<string | null>(null)
    const [questionTypes, setQuestionTypes] = useState<any[]>([])

    // Fetch questions and types
    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true)
            try {
                const [questionsRes, typesRes] = await Promise.all([
                    questionApi.getQuestions({ type: selectedType || undefined }) as Promise<any>,
                    questionApi.getTypes() as Promise<any>
                ])
                setQuestions(questionsRes.data)
                if (typesRes.success) {
                    setQuestionTypes(typesRes.data.map((t: any) => ({
                        value: t.type,
                        label: t.name,
                        color: 'bg-blue-100 text-blue-700' // Varsayılan renk
                    })))
                }
            } catch (error) {
                console.error('Failed to fetch data:', error)
            } finally {
                setIsLoading(false)
            }
        }
        fetchData()
    }, [selectedType])

    const getTypeInfo = (type: string) => {
        return questionTypes.find((t) => t.value === type) || { label: type, color: 'bg-gray-100 text-gray-700' }
    }

    const filteredQuestions = questions.filter((q) =>
        q.title?.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const getDifficultyLabel = (level: number) => {
        const labels = ['', 'Çok Kolay', 'Kolay', 'Orta', 'Zor', 'Çok Zor']
        return labels[level] || ''
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Soru Bankası</h1>
                    <p className="text-gray-600 mt-1">12 farklı soru türüyle zengin içerikler oluşturun</p>
                </div>
                <Link href="/dashboard/questions/new" className="btn btn-primary">
                    <Plus className="h-5 w-5" />
                    Yeni Soru
                </Link>
            </div>

            <div className="flex flex-wrap gap-2">
                <button
                    onClick={() => setSelectedType(null)}
                    className={clsx(
                        'px-3 py-1.5 rounded-full text-sm font-medium transition-colors',
                        !selectedType ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    )}
                >
                    Tümü
                </button>
                {questionTypes.map((type) => (
                    <button
                        key={type.value}
                        onClick={() => setSelectedType(type.value)}
                        className={clsx(
                            'px-3 py-1.5 rounded-full text-sm font-medium transition-colors',
                            selectedType === type.value ? 'bg-primary-600 text-white' : `${type.color} hover:opacity-80`
                        )}
                    >
                        {type.label}
                    </button>
                ))}
            </div>

            <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Soru ara..."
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

            <div className="table-container">
                <table className="table">
                    <thead>
                        <tr>
                            <th>Soru</th>
                            <th>Tür</th>
                            <th>Zorluk</th>
                            <th>Puan</th>
                            <th>Kullanım</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 bg-white">
                        {filteredQuestions.map((question) => {
                            const typeInfo = getTypeInfo(question.type)
                            return (
                                <tr key={question.id}>
                                    <td>
                                        <div>
                                            <p className="font-medium text-gray-900">{question.title}</p>
                                            <p className="text-xs text-gray-500">{question.category}</p>
                                        </div>
                                    </td>
                                    <td>
                                        <span className={clsx('badge', typeInfo.color)}>{typeInfo.label}</span>
                                    </td>
                                    <td>
                                        <div className="flex items-center gap-1">
                                            {[...Array(5)].map((_, i) => (
                                                <div
                                                    key={i}
                                                    className={clsx(
                                                        'w-2 h-2 rounded-full',
                                                        i < question.difficulty ? 'bg-primary-500' : 'bg-gray-200'
                                                    )}
                                                />
                                            ))}
                                            <span className="text-xs text-gray-500 ml-1">
                                                {getDifficultyLabel(question.difficulty)}
                                            </span>
                                        </div>
                                    </td>
                                    <td>{question.points} puan</td>
                                    <td>{question.usageCount} sınav</td>
                                    <td>
                                        <div className="flex items-center gap-1">
                                            <button className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-700">
                                                <Eye className="h-4 w-4" />
                                            </button>
                                            <button className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-700">
                                                <Edit className="h-4 w-4" />
                                            </button>
                                            <button className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-700">
                                                <Copy className="h-4 w-4" />
                                            </button>
                                            <button className="p-2 hover:bg-red-50 rounded-lg text-gray-500 hover:text-red-600">
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>

            {filteredQuestions.length === 0 && (
                <div className="text-center py-12">
                    <p className="text-gray-500">Soru bulunamadı</p>
                </div>
            )}
        </div>
    )
}
