import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
    title: 'LMS-2025 | Öğrenim Yönetim Sistemi',
    description: 'Modern öğrenim yönetim sistemi - Ders yönetimi, sınav oluşturma ve optik okuyucu entegrasyonu',
    keywords: ['lms', 'öğrenim', 'eğitim', 'sınav', 'ders'],
    authors: [{ name: 'LMS-2025 Team' }],
    viewport: 'width=device-width, initial-scale=1',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="tr">
            <body className="antialiased">{children}</body>
        </html>
    )
}
