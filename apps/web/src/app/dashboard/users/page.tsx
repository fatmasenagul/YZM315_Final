'use client'

import { useState } from 'react'
import { Plus, Search, Filter, Edit, Trash2, MoreVertical, Mail, Shield } from 'lucide-react'

const mockUsers = [
    {
        id: '1',
        email: 'admin@lms2025.com',
        firstName: 'Admin',
        lastName: 'User',
        role: 'super_admin',
        status: 'active',
        createdAt: '2024-01-01',
    },
    {
        id: '2',
        email: 'instructor@lms2025.com',
        firstName: 'Ahmet',
        lastName: 'Yılmaz',
        role: 'instructor',
        status: 'active',
        createdAt: '2024-06-15',
    },
    {
        id: '3',
        email: 'student@lms2025.com',
        firstName: 'Mehmet',
        lastName: 'Demir',
        role: 'student',
        status: 'active',
        createdAt: '2024-09-01',
    },
    {
        id: '4',
        email: 'pending@lms2025.com',
        firstName: 'Ayşe',
        lastName: 'Kaya',
        role: 'student',
        status: 'pending_verification',
        createdAt: '2024-12-20',
    },
]

const roleLabels: Record<string, { label: string; color: string }> = {
    super_admin: { label: 'Süper Admin', color: 'bg-red-100 text-red-700' },
    manager: { label: 'Yönetici', color: 'bg-purple-100 text-purple-700' },
    instructor: { label: 'Eğitmen', color: 'bg-blue-100 text-blue-700' },
    assistant: { label: 'Asistan', color: 'bg-cyan-100 text-cyan-700' },
    student: { label: 'Öğrenci', color: 'bg-green-100 text-green-700' },
    guest: { label: 'Misafir', color: 'bg-gray-100 text-gray-700' },
}

export default function UsersPage() {
    const [searchQuery, setSearchQuery] = useState('')

    const filteredUsers = mockUsers.filter(
        (user) =>
            user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.lastName.toLowerCase().includes(searchQuery.toLowerCase())
    )

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Kullanıcılar</h1>
                    <p className="text-gray-600 mt-1">Kullanıcıları ve rolleri yönetin</p>
                </div>
                <button className="btn btn-primary">
                    <Plus className="h-5 w-5" />
                    Kullanıcı Ekle
                </button>
            </div>

            <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Kullanıcı ara..."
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
                            <th>Kullanıcı</th>
                            <th>Rol</th>
                            <th>Durum</th>
                            <th>Kayıt Tarihi</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 bg-white">
                        {filteredUsers.map((user) => {
                            const roleInfo = roleLabels[user.role] || { label: user.role, color: 'bg-gray-100 text-gray-700' }
                            return (
                                <tr key={user.id}>
                                    <td>
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                                                <span className="text-sm font-medium text-primary-700">
                                                    {user.firstName[0]}{user.lastName[0]}
                                                </span>
                                            </div>
                                            <div>
                                                <p className="font-medium text-gray-900">
                                                    {user.firstName} {user.lastName}
                                                </p>
                                                <p className="text-sm text-gray-500">{user.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <span className={`badge ${roleInfo.color}`}>
                                            {roleInfo.label}
                                        </span>
                                    </td>
                                    <td>
                                        {user.status === 'active' ? (
                                            <span className="badge badge-success">Aktif</span>
                                        ) : (
                                            <span className="badge badge-warning">Beklemede</span>
                                        )}
                                    </td>
                                    <td className="text-gray-500">{user.createdAt}</td>
                                    <td>
                                        <div className="flex items-center gap-1">
                                            <button className="p-2 hover:bg-gray-100 rounded-lg text-gray-500">
                                                <Mail className="h-4 w-4" />
                                            </button>
                                            <button className="p-2 hover:bg-gray-100 rounded-lg text-gray-500">
                                                <Shield className="h-4 w-4" />
                                            </button>
                                            <button className="p-2 hover:bg-gray-100 rounded-lg text-gray-500">
                                                <Edit className="h-4 w-4" />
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
        </div>
    )
}
