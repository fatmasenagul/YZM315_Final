import Link from 'next/link'
import { BookOpen, FileQuestion, ClipboardList, Users, TrendingUp, Clock } from 'lucide-react'

const stats = [
    { name: 'Toplam Ders', value: '24', icon: BookOpen, change: '+3 bu ay', color: 'bg-primary-100 text-primary-600' },
    { name: 'Soru Bankası', value: '1,248', icon: FileQuestion, change: '+156 bu ay', color: 'bg-accent-100 text-accent-600' },
    { name: 'Aktif Sınav', value: '8', icon: ClipboardList, change: '2 beklemede', color: 'bg-yellow-100 text-yellow-600' },
    { name: 'Kayıtlı Öğrenci', value: '456', icon: Users, change: '+28 bu hafta', color: 'bg-purple-100 text-purple-600' },
]

const recentActivities = [
    { action: 'Yeni ders oluşturuldu', item: 'Veri Yapıları ve Algoritmalar', time: '2 saat önce', type: 'course' },
    { action: 'Sınav yayınlandı', item: 'Veritabanı Yönetimi Ara Sınav', time: '4 saat önce', type: 'exam' },

    { action: 'Yeni sorular eklendi', item: 'Soru Bankası (+45)', time: '2 gün önce', type: 'question' },
]

export default function DashboardPage() {
    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
                <p className="text-gray-600 mt-1">Öğrenim yönetim sisteminize hoş geldiniz</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat) => (
                    <div key={stat.name} className="card p-6">
                        <div className="flex items-center justify-between">
                            <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${stat.color}`}>
                                <stat.icon className="h-6 w-6" />
                            </div>
                            <span className="text-xs text-gray-500 flex items-center gap-1">
                                <TrendingUp className="h-3 w-3 text-green-500" />
                                {stat.change}
                            </span>
                        </div>
                        <div className="mt-4">
                            <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                            <p className="text-sm text-gray-600">{stat.name}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
                <div className="card">
                    <div className="card-header flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-gray-900">Son Aktiviteler</h2>
                        <Link href="/dashboard/activities" className="text-sm text-primary-600 hover:text-primary-700">
                            Tümünü Gör
                        </Link>
                    </div>
                    <div className="card-body p-0">
                        <ul className="divide-y divide-gray-100">
                            {recentActivities.map((activity, idx) => (
                                <li key={idx} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                                            {activity.type === 'course' && <BookOpen className="h-5 w-5 text-primary-600" />}
                                            {activity.type === 'exam' && <ClipboardList className="h-5 w-5 text-yellow-600" />}

                                            {activity.type === 'question' && <FileQuestion className="h-5 w-5 text-accent-600" />}
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-sm font-medium text-gray-900">{activity.action}</p>
                                            <p className="text-sm text-gray-500">{activity.item}</p>
                                        </div>
                                        <span className="text-xs text-gray-400 flex items-center gap-1">
                                            <Clock className="h-3 w-3" />
                                            {activity.time}
                                        </span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h2 className="text-lg font-semibold text-gray-900">Hızlı İşlemler</h2>
                    </div>
                    <div className="card-body space-y-3">
                        <Link href="/dashboard/courses/new" className="flex items-center gap-4 p-4 rounded-lg border-2 border-dashed border-gray-200 hover:border-primary-300 hover:bg-primary-50 transition-all group">
                            <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center group-hover:bg-primary-200 transition-colors">
                                <BookOpen className="h-6 w-6 text-primary-600" />
                            </div>
                            <div>
                                <p className="font-medium text-gray-900">Yeni Ders Oluştur</p>
                                <p className="text-sm text-gray-500">WYSIWYG editör ile içerik ekleyin</p>
                            </div>
                        </Link>
                        <Link href="/dashboard/questions/new" className="flex items-center gap-4 p-4 rounded-lg border-2 border-dashed border-gray-200 hover:border-accent-300 hover:bg-accent-50 transition-all group">
                            <div className="w-12 h-12 bg-accent-100 rounded-lg flex items-center justify-center group-hover:bg-accent-200 transition-colors">
                                <FileQuestion className="h-6 w-6 text-accent-600" />
                            </div>
                            <div>
                                <p className="font-medium text-gray-900">Soru Ekle</p>
                                <p className="text-sm text-gray-500">12 farklı soru türü</p>
                            </div>
                        </Link>
                        <Link href="/dashboard/exams/new" className="flex items-center gap-4 p-4 rounded-lg border-2 border-dashed border-gray-200 hover:border-yellow-300 hover:bg-yellow-50 transition-all group">
                            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center group-hover:bg-yellow-200 transition-colors">
                                <ClipboardList className="h-6 w-6 text-yellow-600" />
                            </div>
                            <div>
                                <p className="font-medium text-gray-900">Sınav Oluştur</p>
                                <p className="text-sm text-gray-500">Soru havuzundan seçim yapın</p>
                            </div>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    )
}
