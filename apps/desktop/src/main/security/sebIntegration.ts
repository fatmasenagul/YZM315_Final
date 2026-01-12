/**
 * Safe Exam Browser (SEB) Integration Module
 * 
 * Bu modül güvenli sınav tarayıcısı entegrasyonunu sağlar:
 * - Özel User-Agent header
 * - SEB Client ID header
 * - Sunucu doğrulama için fingerprint
 */

import { session, app } from 'electron';
import { createHash, randomUUID } from 'crypto';

export interface SEBConfig {
    userAgent: string;
    clientId: string;
    headerName: string;
    fingerprintSecret: string;
    examServerUrl?: string;
}

export const DEFAULT_SEB_CONFIG: SEBConfig = {
    userAgent: `SEB-LMS/1.0 (${process.platform}; Electron/${process.versions.electron})`,
    clientId: '', // Başlangıçta boş, initialize'da oluşturulur
    headerName: 'X-SEB-Client-ID',
    fingerprintSecret: 'lms-secure-exam-2024',
    examServerUrl: undefined,
};

export interface SEBVerificationResult {
    isValid: boolean;
    clientId: string;
    fingerprint: string;
    timestamp: number;
    errors: string[];
}

export class SEBIntegration {
    private config: SEBConfig;
    private isInitialized: boolean = false;
    private machineFingerprint: string = '';

    constructor(config: Partial<SEBConfig> = {}) {
        this.config = { ...DEFAULT_SEB_CONFIG, ...config };

        // Client ID oluştur (yoksa)
        if (!this.config.clientId) {
            this.config.clientId = this.generateClientId();
        }
    }

    /**
     * SEB entegrasyonunu başlatır ve session'ı yapılandırır
     */
    async initialize(): Promise<void> {
        if (this.isInitialized) {
            console.log('⚠️ SEB entegrasyonu zaten başlatılmış');
            return;
        }

        console.log('🔐 SEB entegrasyonu başlatılıyor...');

        // Makine fingerprint'i oluştur
        this.machineFingerprint = await this.generateMachineFingerprint();

        // User-Agent'ı ayarla
        this.setCustomUserAgent();

        // HTTP isteklerine header ekle
        this.setupRequestHeaders();

        this.isInitialized = true;
        console.log('✅ SEB entegrasyonu aktif');
        console.log(`📋 Client ID: ${this.config.clientId}`);
    }

    /**
     * Özel User-Agent ayarlar
     */
    private setCustomUserAgent(): void {
        const defaultSession = session.defaultSession;

        defaultSession.webRequest.onBeforeSendHeaders((details, callback) => {
            details.requestHeaders['User-Agent'] = this.config.userAgent;
            callback({ requestHeaders: details.requestHeaders });
        });

        console.log(`🌐 User-Agent: ${this.config.userAgent}`);
    }

    /**
     * HTTP isteklerine SEB header'larını ekler
     */
    private setupRequestHeaders(): void {
        const defaultSession = session.defaultSession;

        defaultSession.webRequest.onBeforeSendHeaders(
            { urls: ['*://*/*'] },
            (details, callback) => {
                // SEB Client ID Header
                details.requestHeaders[this.config.headerName] = this.config.clientId;

                // Fingerprint Header
                details.requestHeaders['X-SEB-Fingerprint'] = this.machineFingerprint;

                // Timestamp Header (replay attack koruması)
                details.requestHeaders['X-SEB-Timestamp'] = Date.now().toString();

                // Signature Header (bütünlük kontrolü)
                const signature = this.generateRequestSignature(details.url);
                details.requestHeaders['X-SEB-Signature'] = signature;

                callback({ requestHeaders: details.requestHeaders });
            }
        );

        console.log(`📝 SEB header'ları ayarlandı`);
    }

    /**
     * Benzersiz Client ID oluşturur
     */
    private generateClientId(): string {
        const uuid = randomUUID();
        const timestamp = Date.now().toString(36);
        return `SEB-${timestamp}-${uuid.slice(0, 8)}`;
    }

    /**
     * Makine fingerprint'i oluşturur
     */
    async generateMachineFingerprint(): Promise<string> {
        const components = [
            process.platform,
            process.arch,
            process.versions.electron,
            require('os').hostname(),
            require('os').cpus()[0]?.model || 'unknown',
            require('os').totalmem().toString(),
            this.config.fingerprintSecret,
        ];

        const fingerprint = createHash('sha256')
            .update(components.join('|'))
            .digest('hex')
            .slice(0, 32);

        return fingerprint;
    }

    /**
     * İstek imzası oluşturur
     */
    generateRequestSignature(url: string): string {
        const data = [
            this.config.clientId,
            url,
            Date.now().toString(),
            this.machineFingerprint,
            this.config.fingerprintSecret,
        ].join(':');

        return createHash('sha256').update(data).digest('hex').slice(0, 16);
    }

    /**
     * Sunucu tarafı doğrulama için veri hazırlar
     */
    getVerificationData(): SEBVerificationResult {
        return {
            isValid: this.isInitialized,
            clientId: this.config.clientId,
            fingerprint: this.machineFingerprint,
            timestamp: Date.now(),
            errors: this.isInitialized ? [] : ['SEB not initialized'],
        };
    }

    /**
     * SEB header'larını doğrular (sunucu tarafı simülasyonu)
     */
    static validateHeaders(headers: Record<string, string>, secret: string): boolean {
        const clientId = headers['x-seb-client-id'] || headers['X-SEB-Client-ID'];
        const fingerprint = headers['x-seb-fingerprint'] || headers['X-SEB-Fingerprint'];
        const timestamp = headers['x-seb-timestamp'] || headers['X-SEB-Timestamp'];
        const signature = headers['x-seb-signature'] || headers['X-SEB-Signature'];

        // Basic validations
        if (!clientId || !clientId.startsWith('SEB-')) {
            return false;
        }

        if (!fingerprint || fingerprint.length !== 32) {
            return false;
        }

        if (!timestamp) {
            return false;
        }

        // Timestamp kontrolü (30 dakikadan eski istekleri reddet)
        const requestTime = parseInt(timestamp, 10);
        const now = Date.now();
        const maxAge = 30 * 60 * 1000; // 30 dakika
        if (isNaN(requestTime) || now - requestTime > maxAge) {
            return false;
        }

        return true;
    }

    /**
     * User-Agent'ın SEB olup olmadığını kontrol eder
     */
    static isSEBBrowser(userAgent: string): boolean {
        return userAgent.includes('SEB-LMS') || userAgent.includes('SafeExamBrowser');
    }

    /**
     * Mevcut konfigürasyonu döndürür
     */
    getConfig(): SEBConfig {
        return { ...this.config };
    }

    /**
     * Client ID'yi döndürür
     */
    getClientId(): string {
        return this.config.clientId;
    }

    /**
     * Fingerprint'i döndürür
     */
    getFingerprint(): string {
        return this.machineFingerprint;
    }

    /**
     * User-Agent'ı döndürür
     */
    getUserAgent(): string {
        return this.config.userAgent;
    }

    /**
     * Entegrasyon aktif mi
     */
    isActive(): boolean {
        return this.isInitialized;
    }

    /**
     * Exam sunucu URL'ini ayarlar
     */
    setExamServerUrl(url: string): void {
        this.config.examServerUrl = url;
    }
}

// Singleton instance
export const sebIntegration = new SEBIntegration();
