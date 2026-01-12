/**
 * SEB Integration Tests
 * 
 * Safe Exam Browser entegrasyonu için birim testleri
 */

import { SEBIntegration, DEFAULT_SEB_CONFIG, SEBConfig } from '../main/security/sebIntegration';

// Mock Electron and crypto modules
jest.mock('electron', () => ({
    session: {
        defaultSession: {
            webRequest: {
                onBeforeSendHeaders: jest.fn((filter, callback) => {
                    // Simulate callback
                }),
            },
        },
    },
    app: {
        getPath: jest.fn().mockReturnValue('/mock/path'),
    },
}));

jest.mock('os', () => ({
    hostname: jest.fn().mockReturnValue('test-machine'),
    cpus: jest.fn().mockReturnValue([{ model: 'Test CPU' }]),
    totalmem: jest.fn().mockReturnValue(16000000000),
}));

describe('SEBIntegration', () => {
    let seb: SEBIntegration;

    beforeEach(() => {
        jest.clearAllMocks();
        seb = new SEBIntegration();
    });

    describe('Initialization', () => {
        it('should create instance with default config', () => {
            expect(seb).toBeDefined();
            expect(seb.getUserAgent()).toContain('SEB-LMS');
        });

        it('should create instance with custom config', () => {
            const customSeb = new SEBIntegration({
                userAgent: 'Custom-Agent/2.0',
            });

            expect(customSeb.getUserAgent()).toBe('Custom-Agent/2.0');
        });

        it('should generate client ID if not provided', () => {
            const clientId = seb.getClientId();

            expect(clientId).toBeDefined();
            expect(clientId).toMatch(/^SEB-/);
        });

        it('should use provided client ID', () => {
            const customSeb = new SEBIntegration({
                clientId: 'SEB-custom-12345',
            });

            expect(customSeb.getClientId()).toBe('SEB-custom-12345');
        });

        it('should not be active before initialization', () => {
            expect(seb.isActive()).toBe(false);
        });
    });

    describe('User-Agent', () => {
        it('should include SEB-LMS identifier', () => {
            const userAgent = seb.getUserAgent();

            expect(userAgent).toContain('SEB-LMS');
        });

        it('should include platform information', () => {
            const userAgent = seb.getUserAgent();

            expect(userAgent).toContain(process.platform);
        });

        it('should include Electron version', () => {
            const userAgent = seb.getUserAgent();

            expect(userAgent).toContain('Electron');
        });
    });

    describe('Client ID', () => {
        it('should generate unique client IDs', () => {
            const seb1 = new SEBIntegration();
            const seb2 = new SEBIntegration();

            expect(seb1.getClientId()).not.toBe(seb2.getClientId());
        });

        it('should start with SEB- prefix', () => {
            const clientId = seb.getClientId();

            expect(clientId.startsWith('SEB-')).toBe(true);
        });

        it('should have consistent format', () => {
            const clientId = seb.getClientId();
            const parts = clientId.split('-');

            // SEB-timestamp-uuid
            expect(parts.length).toBeGreaterThanOrEqual(2);
            expect(parts[0]).toBe('SEB');
        });
    });

    describe('Fingerprint', () => {
        it('should generate machine fingerprint', async () => {
            const fingerprint = await seb.generateMachineFingerprint();

            expect(fingerprint).toBeDefined();
            expect(fingerprint.length).toBe(32); // SHA256 truncated
        });

        it('should generate consistent fingerprints', async () => {
            const fp1 = await seb.generateMachineFingerprint();
            const fp2 = await seb.generateMachineFingerprint();

            expect(fp1).toBe(fp2);
        });

        it('should be hex string', async () => {
            const fingerprint = await seb.generateMachineFingerprint();

            expect(/^[0-9a-f]+$/.test(fingerprint)).toBe(true);
        });
    });

    describe('Request Signature', () => {
        it('should generate request signature', () => {
            const signature = seb.generateRequestSignature('https://example.com/api');

            expect(signature).toBeDefined();
            expect(signature.length).toBe(16); // SHA256 truncated
        });

        it('should generate different signatures for different URLs', () => {
            const sig1 = seb.generateRequestSignature('https://example.com/api/1');
            const sig2 = seb.generateRequestSignature('https://example.com/api/2');

            expect(sig1).not.toBe(sig2);
        });
    });

    describe('Verification Data', () => {
        it('should return verification data', () => {
            const data = seb.getVerificationData();

            expect(data).toHaveProperty('isValid');
            expect(data).toHaveProperty('clientId');
            expect(data).toHaveProperty('fingerprint');
            expect(data).toHaveProperty('timestamp');
            expect(data).toHaveProperty('errors');
        });

        it('should be invalid before initialization', () => {
            const data = seb.getVerificationData();

            expect(data.isValid).toBe(false);
            expect(data.errors).toContain('SEB not initialized');
        });

        it('should include current timestamp', () => {
            const before = Date.now();
            const data = seb.getVerificationData();
            const after = Date.now();

            expect(data.timestamp).toBeGreaterThanOrEqual(before);
            expect(data.timestamp).toBeLessThanOrEqual(after);
        });
    });

    describe('Static Validation', () => {
        it('should validate SEB browser user agent', () => {
            expect(SEBIntegration.isSEBBrowser('SEB-LMS/1.0')).toBe(true);
            expect(SEBIntegration.isSEBBrowser('SafeExamBrowser/3.0')).toBe(true);
            expect(SEBIntegration.isSEBBrowser('Chrome/100')).toBe(false);
        });

        it('should validate headers', () => {
            const validHeaders = {
                'X-SEB-Client-ID': 'SEB-abc123',
                'X-SEB-Fingerprint': '12345678901234567890123456789012',
                'X-SEB-Timestamp': Date.now().toString(),
                'X-SEB-Signature': 'abcd1234',
            };

            const isValid = SEBIntegration.validateHeaders(validHeaders, 'secret');
            expect(isValid).toBe(true);
        });

        it('should reject missing client ID', () => {
            const headers = {
                'X-SEB-Fingerprint': '12345678901234567890123456789012',
                'X-SEB-Timestamp': Date.now().toString(),
            };

            expect(SEBIntegration.validateHeaders(headers, 'secret')).toBe(false);
        });

        it('should reject invalid client ID prefix', () => {
            const headers = {
                'X-SEB-Client-ID': 'INVALID-123',
                'X-SEB-Fingerprint': '12345678901234567890123456789012',
                'X-SEB-Timestamp': Date.now().toString(),
            };

            expect(SEBIntegration.validateHeaders(headers, 'secret')).toBe(false);
        });

        it('should reject invalid fingerprint length', () => {
            const headers = {
                'X-SEB-Client-ID': 'SEB-abc123',
                'X-SEB-Fingerprint': 'short',
                'X-SEB-Timestamp': Date.now().toString(),
            };

            expect(SEBIntegration.validateHeaders(headers, 'secret')).toBe(false);
        });

        it('should reject expired timestamp', () => {
            const oldTimestamp = Date.now() - 31 * 60 * 1000; // 31 minutes ago
            const headers = {
                'X-SEB-Client-ID': 'SEB-abc123',
                'X-SEB-Fingerprint': '12345678901234567890123456789012',
                'X-SEB-Timestamp': oldTimestamp.toString(),
            };

            expect(SEBIntegration.validateHeaders(headers, 'secret')).toBe(false);
        });
    });

    describe('Configuration', () => {
        it('should return immutable config copy', () => {
            const config = seb.getConfig();
            config.userAgent = 'Modified';

            expect(seb.getConfig().userAgent).not.toBe('Modified');
        });

        it('should set exam server URL', () => {
            seb.setExamServerUrl('https://exam.example.com');
            const config = seb.getConfig();

            expect(config.examServerUrl).toBe('https://exam.example.com');
        });
    });

    describe('Default Configuration', () => {
        it('should have correct header name', () => {
            expect(DEFAULT_SEB_CONFIG.headerName).toBe('X-SEB-Client-ID');
        });

        it('should have fingerprint secret', () => {
            expect(DEFAULT_SEB_CONFIG.fingerprintSecret).toBeDefined();
            expect(DEFAULT_SEB_CONFIG.fingerprintSecret.length).toBeGreaterThan(0);
        });
    });
});
