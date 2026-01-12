'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import Link from 'next/link'
import { ArrowLeft, Plus, Save, Eye } from 'lucide-react'
import dynamic from 'next/dynamic'
import DragDropContentList, { ContentItem } from '@/components/course/DragDropContentList'

const WYSIWYGEditor = dynamic(() => import('@/components/editor/WYSIWYGEditor'), { ssr: false })

interface Module {
    id: string
    title: string
    description: string
    contents: ContentItem[]
}

export default function NewCoursePage() {
    const [description, setDescription] = useState('')
    const [modules, setModules] = useState<Module[]>([
        {
            id: '1',
            title: 'Modül 1: Giriş',
            description: '',
            contents: [
                { id: '1-1', title: 'Hoşgeldiniz Videosu', type: 'video', duration: 5 },
                { id: '1-2', title: 'Ders Planı', type: 'pdf', duration: 2 },
            ],
        },
    ])
    const [activeModuleId, setActiveModuleId] = useState<string>('1')

    const { register, handleSubmit, formState: { errors } } = useForm()

    const addModule = () => {
        const newModule: Module = {
            id: Date.now().toString(),
            title: `Modül ${modules.length + 1}`,
            description: '',
            contents: [],
        }
        setModules([...modules, newModule])
        setActiveModuleId(newModule.id)
    }

    const addContent = (type: ContentItem['type']) => {
        const activeModule = modules.find((m) => m.id === activeModuleId)
        if (!activeModule) return

        const newContent: ContentItem = {
            id: Date.now().toString(),
            title: `Yeni ${type === 'video' ? 'Video' : type === 'pdf' ? 'PDF' : 'İçerik'}`,
            type,
            duration: 0,
        }

        setModules(
            modules.map((m) =>
                m.id === activeModuleId ? { ...m, contents: [...m.contents, newContent] } : m
            )
        )
    }

    const handleReorder = (newContents: ContentItem[]) => {
        setModules(
            modules.map((m) =>
                m.id === activeModuleId ? { ...m, contents: newContents } : m
            )
        )
    }

    const handleEditContent = (contentId: string) => {
        console.log('Edit content:', contentId)
    }

    const handleDeleteContent = (contentId: string) => {
        setModules(
            modules.map((m) =>
                m.id === activeModuleId
                    ? { ...m, contents: m.contents.filter((c) => c.id !== contentId) }
                    : m
            )
        )
    }

    const activeModule = modules.find((m) => m.id === activeModuleId)

    const onSubmit = (data: Record<string, unknown>) => {
        console.log({ ...data, description, modules })
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Link href="/dashboard/courses" className="btn btn-ghost">
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Yeni Ders Oluştur</h1>
                        <p className="text-gray-600 mt-1">WYSIWYG editör ve sürükle-bırak ile içerik düzenleyin</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <button type="button" className="btn btn-secondary">
                        <Eye className="h-5 w-5" />
                        Önizleme
                    </button>
                    <button onClick={handleSubmit(onSubmit)} className="btn btn-primary">
                        <Save className="h-5 w-5" />
                        Kaydet
                    </button>
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <div className="card">
                        <div className="card-header">
                            <h2 className="font-semibold text-gray-900">Ders Bilgileri</h2>
                        </div>
                        <div className="card-body space-y-4">
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="label">Ders Kodu</label>
                                    <input
                                        {...register('code', { required: true })}
                                        className="input"
                                        placeholder="CS101"
                                    />
                                </div>
                                <div>
                                    <label className="label">Ders Başlığı</label>
                                    <input
                                        {...register('title', { required: true })}
                                        className="input"
                                        placeholder="Programlama Temelleri"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="label">Kısa Açıklama</label>
                                <input
                                    {...register('shortDescription')}
                                    className="input"
                                    placeholder="Bu ders hakkında kısa bilgi..."
                                />
                            </div>
                            <div>
                                <label className="label">Detaylı Açıklama</label>
                                <WYSIWYGEditor value={description} onChange={setDescription} />
                            </div>
                        </div>
                    </div>

                    <div className="card">
                        <div className="card-header flex items-center justify-between">
                            <h2 className="font-semibold text-gray-900">Modüller ve İçerikler</h2>
                            <button type="button" onClick={addModule} className="btn btn-secondary text-sm">
                                <Plus className="h-4 w-4" />
                                Modül Ekle
                            </button>
                        </div>
                        <div className="border-b border-gray-100">
                            <div className="flex overflow-x-auto scrollbar-thin">
                                {modules.map((module) => (
                                    <button
                                        key={module.id}
                                        onClick={() => setActiveModuleId(module.id)}
                                        className={`px-6 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${activeModuleId === module.id
                                            ? 'border-primary-600 text-primary-600'
                                            : 'border-transparent text-gray-500 hover:text-gray-700'
                                            }`}
                                    >
                                        {module.title}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="card-body">
                            {activeModule && (
                                <div className="space-y-4">
                                    <div>
                                        <label className="label">Modül Başlığı</label>
                                        <input
                                            value={activeModule.title}
                                            onChange={(e) =>
                                                setModules(
                                                    modules.map((m) =>
                                                        m.id === activeModuleId ? { ...m, title: e.target.value } : m
                                                    )
                                                )
                                            }
                                            className="input"
                                        />
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-medium text-gray-700">İçerik Ekle:</span>
                                        <button
                                            type="button"
                                            onClick={() => addContent('video')}
                                            className="btn btn-secondary text-sm"
                                        >
                                            Video
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => addContent('pdf')}
                                            className="btn btn-secondary text-sm"
                                        >
                                            PDF
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => addContent('html')}
                                            className="btn btn-secondary text-sm"
                                        >
                                            HTML
                                        </button>
                                    </div>

                                    {activeModule.contents.length > 0 ? (
                                        <DragDropContentList
                                            items={activeModule.contents}
                                            onReorder={handleReorder}
                                            onEdit={handleEditContent}
                                            onDelete={handleDeleteContent}
                                        />
                                    ) : (
                                        <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-lg">
                                            <p className="text-gray-500">Bu modülde henüz içerik yok</p>
                                            <p className="text-sm text-gray-400 mt-1">
                                                Yukarıdaki butonları kullanarak içerik ekleyin
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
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
                                    <option value="3">Web Geliştirme</option>
                                </select>
                            </div>
                            <div>
                                <label className="label">Seviye</label>
                                <select {...register('level')} className="input">
                                    <option value="beginner">Başlangıç</option>
                                    <option value="intermediate">Orta</option>
                                    <option value="advanced">İleri</option>
                                </select>
                            </div>
                            <div>
                                <label className="label">Dil</label>
                                <select {...register('language')} className="input">
                                    <option value="tr">Türkçe</option>
                                    <option value="en">İngilizce</option>
                                </select>
                            </div>
                            <div className="flex items-center gap-3">
                                <input type="checkbox" {...register('isFree')} id="isFree" className="w-4 h-4" />
                                <label htmlFor="isFree" className="text-sm text-gray-700">
                                    Ücretsiz ders
                                </label>
                            </div>
                            <div>
                                <label className="label">Fiyat (₺)</label>
                                <input
                                    type="number"
                                    {...register('price')}
                                    className="input"
                                    placeholder="0"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="card">
                        <div className="card-header">
                            <h2 className="font-semibold text-gray-900">Kapak Görseli</h2>
                        </div>
                        <div className="card-body">
                            <div className="border-2 border-dashed border-gray-200 rounded-lg p-8 text-center">
                                <p className="text-gray-500 text-sm">Görsel yüklemek için tıklayın</p>
                                <p className="text-gray-400 text-xs mt-1">PNG, JPG (max. 2MB)</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
