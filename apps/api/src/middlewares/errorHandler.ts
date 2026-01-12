import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { ApiError, errorResponse } from '../utils/apiResponse';
import { logger } from '../utils/logger';
import config from '../config';

export function errorHandler(
    err: Error,
    req: Request,
    res: Response,
    _next: NextFunction
): void {
    logger.error('Error occurred', {
        error: err.message,
        stack: err.stack,
        path: req.path,
        method: req.method,
        ip: req.ip,
        userId: req.user?.id,
    });

    if (err instanceof ApiError) {
        res.status(err.statusCode).json(
            errorResponse(err.code, err.message, err.details)
        );
        return;
    }

    if (err.name === 'JsonWebTokenError') {
        res.status(StatusCodes.UNAUTHORIZED).json(
            errorResponse('INVALID_TOKEN', 'Invalid token')
        );
        return;
    }

    if (err.name === 'TokenExpiredError') {
        res.status(StatusCodes.UNAUTHORIZED).json(
            errorResponse('TOKEN_EXPIRED', 'Token has expired')
        );
        return;
    }

    if (err.name === 'ValidationError') {
        res.status(StatusCodes.BAD_REQUEST).json(
            errorResponse('VALIDATION_ERROR', err.message)
        );
        return;
    }

    if ('code' in err && typeof (err as { code: unknown }).code === 'string') {
        const pgError = err as { code: string; detail?: string };

        switch (pgError.code) {
            case '23505':
                res.status(StatusCodes.CONFLICT).json(
                    errorResponse('DUPLICATE_ENTRY', 'Resource already exists')
                );
                return;
            case '23503':
                res.status(StatusCodes.BAD_REQUEST).json(
                    errorResponse('REFERENCE_ERROR', 'Referenced resource not found')
                );
                return;
            case '23502':
                res.status(StatusCodes.BAD_REQUEST).json(
                    errorResponse('MISSING_FIELD', 'Required field is missing')
                );
                return;
        }
    }

    const statusCode = StatusCodes.INTERNAL_SERVER_ERROR;
    const message = config.env === 'production'
        ? 'Internal server error'
        : err.message;

    res.status(statusCode).json(
        errorResponse('INTERNAL_ERROR', message)
    );
}

export function notFoundHandler(
    req: Request,
    res: Response,
    _next: NextFunction
): void {
    res.status(StatusCodes.NOT_FOUND).json(
        errorResponse('NOT_FOUND', `Route ${req.method} ${req.path} not found`)
    );
}

export function asyncHandler(
    fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) {
    return (req: Request, res: Response, next: NextFunction): void => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}
