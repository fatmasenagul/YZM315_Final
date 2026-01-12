/** @type {import('next').NextConfig} */
const nextConfig = {
    output: 'standalone', // Docker için gerekli
    reactStrictMode: true,
    poweredByHeader: false,
    images: {
        domains: ['localhost'],
        formats: ['image/avif', 'image/webp'],
    },
    experimental: {
        optimizePackageImports: ['lucide-react'],
    },
    async rewrites() {
        return [
            {
                source: '/api/v1/:path*',
                destination: 'http://api:3000/api/v1/:path*', // Docker servis adı
            },
        ]
    },
}

module.exports = nextConfig
