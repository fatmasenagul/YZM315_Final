import winston from 'winston';
import path from 'path';
import config from '../config';

const logFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.printf(({ level, message, timestamp, stack, ...meta }) => {
        let log = `${timestamp} [${level.toUpperCase()}]: ${message}`;
        if (Object.keys(meta).length > 0) {
            log += ` ${JSON.stringify(meta)}`;
        }
        if (stack) {
            log += `\n${stack}`;
        }
        return log;
    })
);

const consoleFormat = winston.format.combine(
    winston.format.colorize({ all: true }),
    winston.format.timestamp({ format: 'HH:mm:ss' }),
    winston.format.printf(({ level, message, timestamp, ...meta }) => {
        let log = `${timestamp} ${level}: ${message}`;
        if (Object.keys(meta).length > 0 && config.env === 'development') {
            log += ` ${JSON.stringify(meta, null, 2)}`;
        }
        return log;
    })
);

const transports: winston.transport[] = [
    new winston.transports.Console({
        format: consoleFormat,
        level: config.logging.level,
    }),
];

if (config.env === 'production') {
    transports.push(
        new winston.transports.File({
            filename: path.join(config.logging.filePath, 'error.log'),
            level: 'error',
            format: logFormat,
            maxsize: 20 * 1024 * 1024,
            maxFiles: 14,
        })
    );

    transports.push(
        new winston.transports.File({
            filename: path.join(config.logging.filePath, 'combined.log'),
            format: logFormat,
            maxsize: 20 * 1024 * 1024,
            maxFiles: 14,
        })
    );
}

export const logger = winston.createLogger({
    level: config.logging.level,
    format: logFormat,
    defaultMeta: { service: 'lms-api' },
    transports,
    exceptionHandlers: [
        new winston.transports.Console({ format: consoleFormat }),
    ],
    rejectionHandlers: [
        new winston.transports.Console({ format: consoleFormat }),
    ],
});

export const httpLogStream = {
    write: (message: string) => {
        logger.http(message.trim());
    },
};

export default logger;
