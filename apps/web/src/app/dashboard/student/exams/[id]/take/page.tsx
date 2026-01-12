
import { headers } from 'next/headers';

export default function ExamTakePage({ params }: { params: { id: string } }) {
    const headersList = headers();
    const userAgent = headersList.get('user-agent') || '';

    // Safe Exam Browser User-Agent Check
    // SEB User Agents typically contain "SEB" or "SafeExamBrowser"
    // For development (since we can't easily emulate SEB), we might want a bypass
    // But for production, this line is crucial.
    const isSEB = userAgent.includes('SEB') || userAgent.includes('SafeExamBrowser');

    // If NOT SEB, block access (Critical Security Step)
    if (!isSEB) {
        return (
            <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-4">
                <div className="bg-white rounded-xl shadow-2xl p-8 max-w-lg w-full text-center border-t-8 border-red-600">
                    <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <span className="text-4xl">🚫</span>
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">Erişim Engellendi</h1>
                    <h2 className="text-lg text-red-600 font-semibold mb-4">Güvenli Tarayıcı Gerekli</h2>

                    <p className="text-gray-600 mb-6">
                        Bu sınav sayfasına standart bir web tarayıcısı (Chrome, Edge, vb.) ile erişilemez.
                    </p>

                    <div className="bg-gray-50 p-4 rounded text-left text-sm text-gray-700 mb-6 border border-gray-200">
                        <p className="font-bold mb-2">Ne Yapmalıyım?</p>
                        <ol className="list-decimal pl-5 space-y-1">
                            <li>Bu sekmeyi kapatın.</li>
                            <li>Öğrenci Paneline geri dönün.</li>
                            <li><strong>"Sınavı Başlat"</strong> butonuna tıklayarak SEB uygulamasının açılmasını bekleyin.</li>
                        </ol>
                    </div>

                    <p className="text-xs text-gray-400">
                        User-Agent: {userAgent}
                    </p>
                </div>
            </div>
        );
    }

    // If SEB is confirmed, show the actual exam interface
    return (
        <div className="min-h-screen bg-white">
            {/* SEB Header - Minimal Distraction */}
            <header className="bg-gray-800 text-white p-4 shadow-md sticky top-0 z-10">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <div className="flex items-center">
                        <span className="text-xl font-bold mr-4">Yazılım Müh. Giriş - Final</span>
                        <span className="bg-gray-700 px-3 py-1 rounded text-sm">Kalan Süre: 59:42</span>
                    </div>
                    <div className="text-sm opacity-75">
                        Öğrenci: Test Öğrenci
                    </div>
                </div>
            </header>

            <main className="max-w-4xl mx-auto p-6 md:p-10">
                <div className="space-y-8">
                    {/* Question 1 */}
                    <div className="bg-white border rounded-lg p-6 shadow-sm">
                        <div className="flex justify-between mb-4">
                            <h3 className="font-semibold text-lg">Soru 1</h3>
                            <span className="text-gray-500 text-sm">10 Puan</span>
                        </div>
                        <p className="text-gray-800 mb-6">
                            Aşağıdakilerden hangisi Yazılım Geliştirme Yaşam Döngüsü (SDLC) modellerinden biri değildir?
                        </p>
                        <div className="space-y-2">
                            <label className="flex items-center p-3 border rounded hover:bg-gray-50 cursor-pointer">
                                <input type="radio" name="q1" className="mr-3 h-4 w-4 text-indigo-600" />
                                <span>Şelale (Waterfall)</span>
                            </label>
                            <label className="flex items-center p-3 border rounded hover:bg-gray-50 cursor-pointer">
                                <input type="radio" name="q1" className="mr-3 h-4 w-4 text-indigo-600" />
                                <span>Çevik (Agile)</span>
                            </label>
                            <label className="flex items-center p-3 border rounded hover:bg-gray-50 cursor-pointer">
                                <input type="radio" name="q1" className="mr-3 h-4 w-4 text-indigo-600" />
                                <span>Spiral</span>
                            </label>
                            <label className="flex items-center p-3 border rounded hover:bg-gray-50 cursor-pointer">
                                <input type="radio" name="q1" className="mr-3 h-4 w-4 text-indigo-600" />
                                <span>Photoshop</span>
                            </label>
                        </div>
                    </div>

                    {/* Question 2 */}
                    <div className="bg-white border rounded-lg p-6 shadow-sm">
                        <div className="flex justify-between mb-4">
                            <h3 className="font-semibold text-lg">Soru 2</h3>
                            <span className="text-gray-500 text-sm">15 Puan</span>
                        </div>
                        <p className="text-gray-800 mb-6">
                            'Scrum' metodolojisinde günlük toplantıların (Daily Scrum) ideal süresi ne kadardır?
                        </p>
                        <div className="space-y-2">
                            <label className="flex items-center p-3 border rounded hover:bg-gray-50 cursor-pointer">
                                <input type="radio" name="q2" className="mr-3 h-4 w-4 text-indigo-600" />
                                <span>15 Dakika</span>
                            </label>
                            <label className="flex items-center p-3 border rounded hover:bg-gray-50 cursor-pointer">
                                <input type="radio" name="q2" className="mr-3 h-4 w-4 text-indigo-600" />
                                <span>1 Saat</span>
                            </label>
                            <label className="flex items-center p-3 border rounded hover:bg-gray-50 cursor-pointer">
                                <input type="radio" name="q2" className="mr-3 h-4 w-4 text-indigo-600" />
                                <span>30 Dakika</span>
                            </label>
                        </div>
                    </div>

                    <div className="flex justify-end pt-6 border-t">
                        <button className="bg-green-600 text-white px-8 py-3 rounded-lg font-bold hover:bg-green-700 shadow-lg">
                            Sınavı Bitir ve Gönder
                        </button>
                    </div>
                </div>
            </main>
        </div>
    );
}
