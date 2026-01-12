'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { examApi } from '@/services/api';
import { Loader2 } from 'lucide-react';

export default function StudentDashboard() {
    const [exams, setExams] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchExams = async () => {
            try {
                const res = await examApi.getExams() as any;
                setExams(res.data || []);
            } catch (error) {
                console.error('Failed to fetch exams:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchExams();
    }, []);

    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold mb-6">Öğrenci Paneli</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Aktif Sınavlar */}
                <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
                    <h2 className="text-xl font-semibold mb-4 text-indigo-600 flex items-center">
                        <span className="mr-2">📝</span> Aktif Sınavlar
                    </h2>
                    <div className="space-y-4">
                        {loading ? (
                            <div className="flex justify-center py-8">
                                <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                            </div>
                        ) : exams.length === 0 ? (
                            <div className="text-center py-8 text-gray-500">
                                Aktif sınav bulunmamaktadır.
                            </div>
                        ) : (
                            exams.map((exam) => (
                                <div key={exam.id} className="border border-gray-100 rounded p-4 hover:bg-gray-50 transition">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h3 className="font-medium text-lg">{exam.title}</h3>
                                            <p className="text-sm text-gray-500">
                                                Süre: {exam.duration_minutes} Dakika
                                            </p>
                                        </div>
                                        <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                                            {exam.status === 'published' ? 'Aktif' : exam.status}
                                        </span>
                                    </div>
                                    <div className="mt-4">
                                        <Link
                                            href={`/dashboard/student/exams/${exam.id}`}
                                            className="block w-full text-center bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700 transition"
                                        >
                                            Sınava Git
                                        </Link>
                                    </div>
                                </div>
                            ))
                        )}

                    </div>
                </div>

                {/* Eski Sonuçlar */}
                <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
                    <h2 className="text-xl font-semibold mb-4 text-green-600 flex items-center">
                        <span className="mr-2">📊</span> Sınav Sonuçları
                    </h2>
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                            <thead>
                                <tr className="bg-gray-50 text-left">
                                    <th className="p-3 font-medium text-gray-600">Sınav Adı</th>
                                    <th className="p-3 font-medium text-gray-600">Tarih</th>
                                    <th className="p-3 font-medium text-gray-600">Puan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                <tr>
                                    <td className="p-3">Algoritma ve Programlama</td>
                                    <td className="p-3 text-gray-500">12.12.2025</td>
                                    <td className="p-3 font-bold text-green-600">85</td>
                                </tr>
                                <tr>
                                    <td className="p-3">Fizik I</td>
                                    <td className="p-3 text-gray-500">20.11.2025</td>
                                    <td className="p-3 font-bold text-yellow-600">60</td>
                                </tr>
                            </tbody>
                        </table>
                        <div className="mt-4 text-center">
                            <Link href="#" className="text-indigo-600 text-sm hover:underline">Tüm Sonuçları Gör →</Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
