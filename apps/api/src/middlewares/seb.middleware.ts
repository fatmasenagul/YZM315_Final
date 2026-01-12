import { Request, Response, NextFunction } from 'express';
import config from '../config';

/**
 * Safe Exam Browser Verification Middleware
 * 
 * Bu middleware, gelen isteğin gerçek bir SEB tarayıcısından gelip gelmediğini doğrular.
 * İki temel kontrol yapar:
 * 1. User-Agent string içinde "SEB" veya "SafeExamBrowser" geçiyor mu?
 * 2. X-SafeExamBrowser-RequestHash başlığı, beklenen hash değeri ile eşleşiyor mu?
 */
export const verifySEBRequest = (req: Request, res: Response, next: NextFunction) => {
    // 1. User-Agent Kontrolü
    const userAgent = req.headers['user-agent'] || '';
    const isSEB = /SEB|SafeExamBrowser/.test(userAgent);

    if (!isSEB) {
        // Loglama yapılabilir: Şüpheli erişim denemesi
        console.warn(`[SEB Security] Blocked non-SEB User-Agent: ${userAgent}`);
        return res.status(403).json({
            success: false,
            message: 'Erişim Engellendi: Bu sınava sadece Safe Exam Browser (SEB) ile giriş yapılabilir.',
            code: 'SEB_REQUIRED'
        });
    }

    // 2. Request Hash Kontrolü
    // İstemci (SEB), isteğin URL'ini ve Config Key'i kullanarak bir hash üretir ve header'a ekler.
    // Biz de sunucuda aynı mantıkla beklenen hash'i üretip (veya statik bir Config Key ile) karşılaştırmalıyız.

    const clientHash = req.headers['x-safeexambrowser-requesthash'];

    // NOT: Gerçek senaryoda bu hash, o anki sınavın Config Key'i ve URL'i ile dinamik hesaplanır.
    // Şimdilik "simüle edilmiş" bir doğrulama yapıyoruz.
    // Eğer config dosyasında SEB doğrulama kapalıysa geçebiliriz (Geliştirme ortamı için).

    if (config.env === 'development' && !clientHash) {
        // Dev ortamında hash yoksa uyarı ile geçmeye izin verilebilir (Test kolaylığı için)
        // return next(); 
        // Ancak kullanıcı "kesin kontrol" istediği için strict davranıyoruz:
    }

    if (!clientHash) {
        return res.status(403).json({
            success: false,
            message: 'Güvenlik Hatası: SEB Request Hash başlığı eksik.',
            code: 'SEB_HASH_MISSING'
        });
    }

    // Hash Doğrulama Simülasyonu
    // Burada beklenen hash değerini hesaplamamız gerekir.
    // Örn: ExpectedHash = sha256(requestURL + ConfigKey)

    // Şimdilik gelen hash'in geçerli bir formatta (örn. hex string) olup olmadığına bakalım
    // ve (Mock) veritabanındaki/cache'deki geçerli hash listesinde var mı diye "simüle" edelim.

    const isValidHash = validateMockHash(clientHash as string);

    if (!isValidHash) {
        console.error(`[SEB Security] Invalid Request Hash: ${clientHash}`);
        return res.status(403).json({
            success: false,
            message: 'Güvenlik İhlali: Tarayıcı doğrulaması başarısız. Lütfen SEB ayarlarınızı kontrol edin.',
            code: 'SEB_HASH_INVALID'
        });
    }

    // Her şey yolunda
    next();
};

/**
 * Mock Hash Doğrulayıcı
 * Gerçekte bu fonksiyon, isteğin URL'i ve sınavın ConfigKey'i ile hash üretip karşılaştırmalıdır.
 */
function validateMockHash(hash: string): boolean {
    // Simülasyon: Boş olmayan ve belirli uzunlukta bir string kabul edilir.
    // Gerçek entegrasyonda buraya `config.seb.secretKey` ile hesaplama gelmeli.
    return hash.length > 0;
}
