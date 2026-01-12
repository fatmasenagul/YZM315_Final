
'use client';

import { useState } from 'react';
import Link from 'next/link';

// Mock Modal Component for SEB Check
function SebCheckModal({ isOpen, onClose, examId }: { isOpen: boolean; onClose: () => void; examId: string }) {
    if (!isOpen) return null;

    const downloadSebConfig = () => {
        // This triggers the backend endpoint we created
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
        window.location.href = `${apiUrl}/exams/${examId}/seb-config`;
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
            <div className="bg-white rounded-lg p-8 max-w-md w-full shadow-2xl">
                <div className="text-center mb-6">
                    <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <span className="text-3xl">🔒</span>
                    </div>
                    <h3 className="text-xl font-bold mb-2">Güvenli Sınav Tarayıcısı (SEB)</h3>
                    <p className="text-gray-600 text-sm">
                        Bu sınava yalnızca Safe Exam Browser (SEB) yüklü cihazlardan giriş yapabilirsiniz.
                    </p>
                </div>

                <div className="space-y-4">
                    <div className="bg-blue-50 p-4 rounded-md border border-blue-100">
                        <p className="font-semibold text-blue-800 mb-1">Bilgisayarınızda SEB Yüklü mü?</p>
                        <p className="text-xs text-blue-600 mb-3">Eğer yüklüyse, aşağıdaki butona basarak sınavı başlatın.</p>
                        <button
                            onClick={downloadSebConfig}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition flex items-center justify-center"
                        >
                            🚀 Sınavı SEB ile Başlat
                        </button>
                    </div>

                    <div className="text-center">
                        <p className="text-xs text-gray-500 mb-2">Henüz SEB Yüklü Değil mi?</p>
                        <a
                            href="https://safeexambrowser.org/download_en.html"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-600 text-sm font-medium hover:underline"
                        >
                            Safe Exam Browser İndir
                        </a>
                    </div>
                </div>

                <button
                    onClick={onClose}
                    className="mt-6 w-full text-gray-400 hover:text-gray-600 text-sm"
                >
                    İptal
                </button>
            </div>
        </div>
    );
}

export default function ExamDetailPage({ params }: { params: { id: string } }) {
    const [isSebModalOpen, setIsSebModalOpen] = useState(false);

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <Link href="/dashboard/student" className="text-gray-500 hover:text-gray-700 mb-6 inline-block">
                ← Panele Dön
            </Link>

            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="bg-indigo-600 p-8 text-white">
                    <h1 className="text-3xl font-bold mb-2">Yazılım Mühendisliğine Giriş - Final</h1>
                    <p className="opacity-90">Süre: 60 Dakika • Soru Sayısı: 25</p>
                </div>

                <div className="p-8">
                    <div className="prose max-w-none text-gray-600 mb-8">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Sınav Kuralları</h3>
                        <ul className="list-disc pl-5 space-y-2">
                            <li>Sınav süresince tarayıcıyı kapatmak yasaktır.</li>
                            <li>Başka sekme veya uygulama açmaya çalışmak sınavın iptaline neden olabilir.</li>
                            <li>Sınav esnasında kamera açık olmalıdır (gerekirse).</li>
                        </ul>

                        <div className="mt-6 bg-yellow-50 border-l-4 border-yellow-400 p-4">
                            <div className="flex">
                                <div className="ml-3">
                                    <p className="text-sm text-yellow-700">
                                        Bu sınav <strong className="font-semibold">Safe Exam Browser (SEB)</strong> gerektirir.
                                        Lütfen başlatmadan önce kurulu olduğundan emin olun.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 justify-end items-center border-t border-gray-100 pt-6">
                        <p className="text-sm text-gray-500 italic">Sınav erişime açık</p>
                        <button
                            onClick={() => setIsSebModalOpen(true)}
                            className="px-8 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg shadow-md hover:shadow-lg transition transform hover:-translate-y-0.5"
                        >
                            Sınavı Başlat
                        </button>
                    </div>
                </div>
            </div>

            <SebCheckModal
                isOpen={isSebModalOpen}
                onClose={() => setIsSebModalOpen(false)}
                examId={params.id}
            />
        </div>
    );
}
