import { createApp } from './app';
import config from './config';
import { logger } from './utils/logger';
import { checkConnection, closePool } from './database/connection';
import { connectRedis, disconnectRedis } from './database/redis';

const app = createApp();

async function gracefulShutdown(signal: string): Promise<void> {
    logger.info(`${signal} received. Starting graceful shutdown...`);

    await closePool();
    await disconnectRedis();

    logger.info('Graceful shutdown completed');
    process.exit(0);
}

async function startServer(): Promise<void> {
    try {
        const dbConnected = await checkConnection();
        if (!dbConnected) {
            throw new Error('Failed to connect to PostgreSQL database');
        }

        try {
            await connectRedis();
        } catch (error) {
            logger.warn('Redis connection failed, continuing without cache', error);
        }

        app.listen(config.port, () => {
            logger.info(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🎓 LMS-2025 API Server Started Successfully            ║
║                                                           ║
║   Environment: ${config.env.padEnd(40)}║
║   Port: ${String(config.port).padEnd(47)}║
║   API Prefix: ${config.apiPrefix.padEnd(41)}║
║                                                           ║
║   Health Check: http://${config.host}:${config.port}/health              ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
      `);
        });

        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));

        process.on('uncaughtException', (error) => {
            logger.error('Uncaught Exception', error);
            process.exit(1);
        });

        process.on('unhandledRejection', (reason) => {
            logger.error('Unhandled Rejection', reason);
            process.exit(1);
        });

    } catch (error) {
        logger.error('Failed to start server', error);
        process.exit(1);
    }
}

startServer();
