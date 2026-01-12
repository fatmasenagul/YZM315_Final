import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../../.env') });

interface DatabaseConfig {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
    ssl: boolean;
    poolMin: number;
    poolMax: number;
}

interface JWTConfig {
    secret: string;
    accessExpire: string;
    refreshExpire: string;
    issuer: string;
}

interface RedisConfig {
    url: string;
    host: string;
    port: number;
    password: string;
}

interface EmailConfig {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    password: string;
    from: string;
}

interface PasswordPolicyConfig {
    minLength: number;
    expireDays: number;
    historyCount: number;
    maxLoginAttempts: number;
    lockoutDurationMinutes: number;
}

interface Config {
    env: string;
    port: number;
    host: string;
    apiPrefix: string;
    database: DatabaseConfig;
    redis: RedisConfig;
    jwt: JWTConfig;
    email: EmailConfig;
    passwordPolicy: PasswordPolicyConfig;
    upload: {
        maxSize: number;
        allowedTypes: string[];
        path: string;
    };
    cors: {
        origin: string[];
        credentials: boolean;
    };
    rateLimit: {
        windowMs: number;
        maxRequests: number;
    };
    logging: {
        level: string;
        filePath: string;
    };
    features: {
        twoFactorEnabled: boolean;
        emailVerification: boolean;
        scormEnabled: boolean;
        opticalReader: boolean;
    };
    ocrServiceUrl: string;
}

const config: Config = {
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '3000', 10),
    host: process.env.HOST || 'localhost',
    apiPrefix: process.env.API_PREFIX || '/api/v1',

    database: {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        database: process.env.DB_NAME || 'lms_2025',
        user: process.env.DB_USER || 'lms_user',
        password: process.env.DB_PASSWORD || 'lms_password',
        ssl: process.env.DB_SSL === 'true',
        poolMin: parseInt(process.env.DB_POOL_MIN || '2', 10),
        poolMax: parseInt(process.env.DB_POOL_MAX || '10', 10),
    },

    redis: {
        url: process.env.REDIS_URL || 'redis://localhost:6379',
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        password: process.env.REDIS_PASSWORD || '',
    },

    jwt: {
        secret: process.env.JWT_SECRET || 'change-this-secret-in-production',
        accessExpire: process.env.JWT_ACCESS_EXPIRE || '15m',
        refreshExpire: process.env.JWT_REFRESH_EXPIRE || '7d',
        issuer: process.env.JWT_ISSUER || 'lms-2025',
    },

    email: {
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: process.env.SMTP_SECURE === 'true',
        user: process.env.SMTP_USER || '',
        password: process.env.SMTP_PASSWORD || '',
        from: process.env.EMAIL_FROM || 'LMS-2025 <noreply@lms2025.com>',
    },

    passwordPolicy: {
        minLength: parseInt(process.env.PASSWORD_MIN_LENGTH || '8', 10),
        expireDays: parseInt(process.env.PASSWORD_EXPIRE_DAYS || '90', 10),
        historyCount: parseInt(process.env.PASSWORD_HISTORY_COUNT || '5', 10),
        maxLoginAttempts: parseInt(process.env.MAX_LOGIN_ATTEMPTS || '5', 10),
        lockoutDurationMinutes: parseInt(process.env.LOCKOUT_DURATION_MINUTES || '30', 10),
    },

    upload: {
        maxSize: parseInt(process.env.UPLOAD_MAX_SIZE || '104857600', 10),
        allowedTypes: (process.env.UPLOAD_ALLOWED_TYPES || 'image/jpeg,image/png,application/pdf').split(','),
        path: process.env.UPLOAD_PATH || './uploads',
    },

    cors: {
        origin: (process.env.CORS_ORIGIN || 'http://localhost:3001').split(','),
        credentials: process.env.CORS_CREDENTIALS === 'true',
    },

    rateLimit: {
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
        maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
    },

    logging: {
        level: process.env.LOG_LEVEL || 'debug',
        filePath: process.env.LOG_FILE_PATH || './logs',
    },

    features: {
        twoFactorEnabled: process.env.FEATURE_2FA_ENABLED === 'true',
        emailVerification: process.env.FEATURE_EMAIL_VERIFICATION === 'true',
        scormEnabled: process.env.FEATURE_SCORM_ENABLED === 'true',
        opticalReader: process.env.FEATURE_OPTICAL_READER === 'true',
    },
    ocrServiceUrl: process.env.OCR_SERVICE_URL || 'http://localhost:8000',
};

export default config;
