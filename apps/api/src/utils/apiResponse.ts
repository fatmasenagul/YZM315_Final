import { StatusCodes } from 'http-status-codes';

export class ApiError extends Error {
    public readonly statusCode: number;
    public readonly code: string;
    public readonly isOperational: boolean;
    public readonly details?: unknown;

    constructor(
        statusCode: number,
        message: string,
        code = 'INTERNAL_ERROR',
        isOperational = true,
        details?: unknown
    ) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = isOperational;
        this.details = details;

        Error.captureStackTrace(this, this.constructor);
    }

    static badRequest(message: string, details?: unknown): ApiError {
        return new ApiError(StatusCodes.BAD_REQUEST, message, 'BAD_REQUEST', true, details);
    }

    static unauthorized(message = 'Unauthorized'): ApiError {
        return new ApiError(StatusCodes.UNAUTHORIZED, message, 'UNAUTHORIZED');
    }

    static forbidden(message = 'Forbidden'): ApiError {
        return new ApiError(StatusCodes.FORBIDDEN, message, 'FORBIDDEN');
    }

    static notFound(resource = 'Resource'): ApiError {
        return new ApiError(
            StatusCodes.NOT_FOUND,
            `${resource} not found`,
            'NOT_FOUND'
        );
    }

    static conflict(message: string): ApiError {
        return new ApiError(StatusCodes.CONFLICT, message, 'CONFLICT');
    }

    static tooManyRequests(message = 'Too many requests'): ApiError {
        return new ApiError(StatusCodes.TOO_MANY_REQUESTS, message, 'RATE_LIMIT_EXCEEDED');
    }

    static internal(message = 'Internal server error'): ApiError {
        return new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, message, 'INTERNAL_ERROR', false);
    }

    static validation(errors: unknown[]): ApiError {
        return new ApiError(
            StatusCodes.UNPROCESSABLE_ENTITY,
            'Validation failed',
            'VALIDATION_ERROR',
            true,
            errors
        );
    }
}

export interface ApiResponse<T = unknown> {
    success: boolean;
    message?: string;
    data?: T;
    error?: {
        code: string;
        message: string;
        details?: unknown;
    };
    meta?: {
        page?: number;
        limit?: number;
        total?: number;
        totalPages?: number;
    };
}

export function successResponse<T>(
    data: T,
    message?: string,
    meta?: ApiResponse['meta']
): ApiResponse<T> {
    return {
        success: true,
        message,
        data,
        meta,
    };
}

export function errorResponse(
    code: string,
    message: string,
    details?: unknown
): ApiResponse {
    return {
        success: false,
        error: {
            code,
            message,
            details,
        },
    };
}

export function paginatedResponse<T>(
    data: T[],
    page: number,
    limit: number,
    total: number
): ApiResponse<T[]> {
    return {
        success: true,
        data,
        meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
}
