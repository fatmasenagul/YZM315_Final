import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import config from './config';
import { httpLogStream } from './utils/logger';
import { errorHandler, notFoundHandler, apiLimiter } from './middlewares';
import routes from './routes';
import { swaggerSpec, swaggerHtml } from './config/swagger';

export function createApp(): Application {
    const app = express();

    app.use(helmet({
        contentSecurityPolicy: false, // Swagger UI için
    }));

    app.use(cors({
        origin: config.cors.origin,
        credentials: config.cors.credentials,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    }));

    app.use(compression());

    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    if (config.env !== 'test') {
        app.use(morgan('combined', { stream: httpLogStream }));
    }

    app.use(config.apiPrefix, apiLimiter);

    // Health check
    app.get('/health', (_req, res) => {
        res.json({
            status: 'ok',
            timestamp: new Date().toISOString(),
            environment: config.env,
        });
    });

    // Swagger API Documentation
    app.get('/api/docs', (_req, res) => {
        res.setHeader('Content-Type', 'text/html');
        res.send(swaggerHtml);
    });

    app.get('/api/docs/spec', (_req, res) => {
        res.json(swaggerSpec);
    });

    app.use(config.apiPrefix, routes);

    app.use(notFoundHandler);

    app.use(errorHandler);

    return app;
}

export default createApp;

