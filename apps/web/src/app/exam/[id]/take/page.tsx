'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ExamTakePage({ params }: { params: { id: string } }) {
    const router = useRouter();
    const [submitted, setSubmitted] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (confirm('Sınavı bitirmek istediğinizden emin misiniz? Bu işlem geri alınamaz.')) {
            setIsSubmitting(true);
            // Simulate submission delay
            await new Promise(resolve => setTimeout(resolve, 1500));
            setSubmitted(true);
        }
    };

    // Success Screen after submission
    if (submitted) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex flex-col items-center justify-center p-4">
                <div className="bg-white rounded-xl shadow-2xl p-10 max-w-lg w-full text-center">
                    <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <span className="text-5xl">✅</span>
                    </div>
                    <h1 className="text-3xl font-bold text-gray-900 mb-3">Sınav Tamamlandı!</h1>
                    <p className="text-gray-600 mb-6">
                        Cevaplarınız başarıyla kaydedildi. Sonuçlar hocanız tarafından değerlendirildikten sonra panelden görüntülenebilecektir.
                    </p>
                    <div className="bg-gray-50 p-4 rounded-lg text-sm text-gray-600">
                        Artık Safe Exam Browser'ı kapatabilirsiniz.
                    </div>
                </div>
            </div>
        );
    }

    // Exam Interface (FULL SCREEN, NO SIDEBAR, NO NAVIGATION)
    return (
        <div className="min-h-screen bg-gray-50">
            {/* SEB Header - Minimal */}
            <header className="bg-gray-900 text-white p-4 shadow-md sticky top-0 z-10">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <span className="text-xl font-bold">📋 Yazılım Müh. Giriş - Final</span>
                        <span className="bg-red-600 px-3 py-1 rounded text-sm font-mono animate-pulse">
                            ⏱️ Kalan Süre: 59:42
                        </span>
                    </div>
                    <div className="text-sm opacity-75">
                        👤 Test Öğrenci
                    </div>
                </div>
            </header>

            <main className="max-w-4xl mx-auto p-6 md:p-10">
                <div className="space-y-8">
                    {/* Question 1 */}
                    <div className="bg-white border rounded-xl p-6 shadow-sm">
                        <div className="flex justify-between mb-4">
                            <h3 className="font-bold text-lg text-indigo-700">Soru 1</h3>
                            <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-sm font-medium">10 Puan</span>
                        </div>
                        <p className="text-gray-800 mb-6 text-lg">
                            Aşağıdakilerden hangisi Yazılım Geliştirme Yaşam Döngüsü (SDLC) modellerinden biri <strong>değildir</strong>?
                        </p>
                        <div className="space-y-3">
                            {['Şelale (Waterfall)', 'Çevik (Agile)', 'Spiral', 'Photoshop'].map((opt, i) => (
                                <label key={i} className="flex items-center p-4 border-2 rounded-lg hover:border-indigo-400 hover:bg-indigo-50 cursor-pointer transition-all">
                                    <input type="radio" name="q1" value={i} className="mr-4 h-5 w-5 text-indigo-600" />
                                    <span className="text-gray-800">{opt}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Question 2 */}
                    <div className="bg-white border rounded-xl p-6 shadow-sm">
                        <div className="flex justify-between mb-4">
                            <h3 className="font-bold text-lg text-indigo-700">Soru 2</h3>
                            <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-sm font-medium">15 Puan</span>
                        </div>
                        <p className="text-gray-800 mb-6 text-lg">
                            'Scrum' metodolojisinde günlük toplantıların (Daily Scrum) ideal süresi ne kadardır?
                        </p>
                        <div className="space-y-3">
                            {['15 Dakika', '1 Saat', '30 Dakika', '2 Saat'].map((opt, i) => (
                                <label key={i} className="flex items-center p-4 border-2 rounded-lg hover:border-indigo-400 hover:bg-indigo-50 cursor-pointer transition-all">
                                    <input type="radio" name="q2" value={i} className="mr-4 h-5 w-5 text-indigo-600" />
                                    <span className="text-gray-800">{opt}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Submit Section */}
                    <div className="bg-white border rounded-xl p-6 shadow-sm">
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                            <p className="text-gray-600 text-sm">
                                Tüm sorulara cevap verdiğinizden emin olun.
                            </p>
                            <button
                                onClick={handleSubmit}
                                disabled={isSubmitting}
                                className="bg-green-600 text-white px-10 py-4 rounded-xl font-bold text-lg hover:bg-green-700 shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {isSubmitting ? (
                                    <>
                                        <span className="animate-spin">⏳</span>
                                        Gönderiliyor...
                                    </>
                                ) : (
                                    <>
                                        ✅ Sınavı Bitir ve Gönder
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
