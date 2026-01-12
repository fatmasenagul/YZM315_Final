'use client'

import { useState } from 'react'
import { Save, Bell, Lock, Palette, Globe, Database } from 'lucide-react'

export default function SettingsPage() {
    const [activeTab, setActiveTab] = useState('general')

    const tabs = [
        { id: 'general', label: 'Genel', icon: Globe },
        { id: 'security', label: 'Güvenlik', icon: Lock },
        { id: 'notifications', label: 'Bildirimler', icon: Bell },
        { id: 'appearance', label: 'Görünüm', icon: Palette },
        { id: 'database', label: 'Veritabanı', icon: Database },
    ]

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Ayarlar</h1>
                <p className="text-gray-600 mt-1">Sistem ayarlarını yapılandırın</p>
            </div>

            <div className="grid lg:grid-cols-4 gap-6">
                <div className="lg:col-span-1">
                    <nav className="space-y-1">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${activeTab === tab.id
                                        ? 'bg-primary-50 text-primary-700'
                                        : 'text-gray-600 hover:bg-gray-100'
                                    }`}
                            >
                                <tab.icon className="h-5 w-5" />
                                {tab.label}
                            </button>
                        ))}
                    </nav>
                </div>

                <div className="lg:col-span-3">
                    {activeTab === 'general' && (
                        <div className="card">
                            <div className="card-header">
                                <h2 className="font-semibold text-gray-900">Genel Ayarlar</h2>
                            </div>
                            <div className="card-body space-y-6">
                                <div>
                                    <label className="label">Site Adı</label>
                                    <input type="text" className="input" defaultValue="LMS-2025" />
                                </div>
                                <div>
                                    <label className="label">Site URL</label>
                                    <input type="text" className="input" defaultValue="http://localhost:3001" />
                                </div>
                                <div>
                                    <label className="label">Zaman Dilimi</label>
                                    <select className="input">
                                        <option value="Europe/Istanbul">Europe/Istanbul (UTC+3)</option>
                                        <option value="UTC">UTC</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="label">Varsayılan Dil</label>
                                    <select className="input">
                                        <option value="tr">Türkçe</option>
                                        <option value="en">English</option>
                                    </select>
                                </div>
                                <button className="btn btn-primary">
                                    <Save className="h-4 w-4" />
                                    Kaydet
                                </button>
                            </div>
                        </div>
                    )}

                    {activeTab === 'security' && (
                        <div className="card">
                            <div className="card-header">
                                <h2 className="font-semibold text-gray-900">Güvenlik Ayarları</h2>
                            </div>
                            <div className="card-body space-y-6">
                                <div>
                                    <label className="label">Minimum Şifre Uzunluğu</label>
                                    <input type="number" className="input w-32" defaultValue={8} />
                                </div>
                                <div className="flex items-center gap-3">
                                    <input type="checkbox" id="require2fa" className="w-4 h-4" />
                                    <label htmlFor="require2fa" className="text-sm text-gray-700">
                                        İki faktörlü doğrulama zorunlu
                                    </label>
                                </div>
                                <div className="flex items-center gap-3">
                                    <input type="checkbox" id="emailVerify" className="w-4 h-4" defaultChecked />
                                    <label htmlFor="emailVerify" className="text-sm text-gray-700">
                                        E-posta doğrulama gerekli
                                    </label>
                                </div>
                                <div>
                                    <label className="label">Maksimum Başarısız Giriş Denemesi</label>
                                    <input type="number" className="input w-32" defaultValue={5} />
                                </div>
                                <button className="btn btn-primary">
                                    <Save className="h-4 w-4" />
                                    Kaydet
                                </button>
                            </div>
                        </div>
                    )}

                    {activeTab === 'notifications' && (
                        <div className="card">
                            <div className="card-header">
                                <h2 className="font-semibold text-gray-900">Bildirim Ayarları</h2>
                            </div>
                            <div className="card-body space-y-4">
                                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                    <div>
                                        <p className="font-medium text-gray-900">E-posta Bildirimleri</p>
                                        <p className="text-sm text-gray-500">Yeni kayıtlar için e-posta gönder</p>
                                    </div>
                                    <input type="checkbox" className="w-5 h-5" defaultChecked />
                                </div>
                                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                    <div>
                                        <p className="font-medium text-gray-900">Sınav Hatırlatıcıları</p>
                                        <p className="text-sm text-gray-500">Yaklaşan sınavlar için bildirim</p>
                                    </div>
                                    <input type="checkbox" className="w-5 h-5" defaultChecked />
                                </div>
                                <button className="btn btn-primary">
                                    <Save className="h-4 w-4" />
                                    Kaydet
                                </button>
                            </div>
                        </div>
                    )}

                    {activeTab === 'appearance' && (
                        <div className="card">
                            <div className="card-header">
                                <h2 className="font-semibold text-gray-900">Görünüm Ayarları</h2>
                            </div>
                            <div className="card-body space-y-6">
                                <div>
                                    <label className="label">Tema</label>
                                    <div className="flex gap-4">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input type="radio" name="theme" value="light" defaultChecked className="w-4 h-4" />
                                            <span>Açık</span>
                                        </label>
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input type="radio" name="theme" value="dark" className="w-4 h-4" />
                                            <span>Koyu</span>
                                        </label>
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input type="radio" name="theme" value="auto" className="w-4 h-4" />
                                            <span>Otomatik</span>
                                        </label>
                                    </div>
                                </div>
                                <div>
                                    <label className="label">Ana Renk</label>
                                    <input type="color" defaultValue="#4f46e5" className="w-16 h-10 rounded cursor-pointer" />
                                </div>
                                <button className="btn btn-primary">
                                    <Save className="h-4 w-4" />
                                    Kaydet
                                </button>
                            </div>
                        </div>
                    )}

                    {activeTab === 'database' && (
                        <div className="card">
                            <div className="card-header">
                                <h2 className="font-semibold text-gray-900">Veritabanı Bilgileri</h2>
                            </div>
                            <div className="card-body space-y-4">
                                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                                    <p className="font-medium text-green-800">Bağlantı Durumu: Aktif</p>
                                </div>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div className="p-4 bg-gray-50 rounded-lg">
                                        <p className="text-sm text-gray-500">Host</p>
                                        <p className="font-medium">localhost:5432</p>
                                    </div>
                                    <div className="p-4 bg-gray-50 rounded-lg">
                                        <p className="text-sm text-gray-500">Veritabanı</p>
                                        <p className="font-medium">lms_2025</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
