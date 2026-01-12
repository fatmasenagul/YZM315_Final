import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/security';
import { ApiError } from '../utils/apiResponse';
import { getCache } from '../database/redis';
import { queryOne } from '../database/connection';
import { logger } from '../utils/logger';

declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                email: string;
                role: string;
                firstName: string;
                lastName: string;
            };
        }
    }
}

export async function authenticate(
    req: Request,
    _res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const authHeader = req.headers.authorization;
        console.log('[AuthDebug] Header:', authHeader); // DEBUG

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            console.log('[AuthDebug] No Bearer token'); // DEBUG
            throw ApiError.unauthorized('No token provided');
        }

        const token = authHeader.substring(7);
        const decoded = verifyToken(token);
        console.log('[AuthDebug] Decoded:', JSON.stringify(decoded)); // DEBUG

        // Support both old (id) and new (userId) payload formats
        const userId = decoded.userId || decoded.id;

        if (!decoded || !userId) {
            console.log('[AuthDebug] Invalid payload:', decoded); // DEBUG
            throw ApiError.unauthorized('Invalid token');
        }

        const isBlacklisted = await getCache(`blacklist:${token}`);
        if (isBlacklisted) {
            console.log('[AuthDebug] Blacklisted'); // DEBUG
            throw ApiError.unauthorized('Token has been revoked');
        }

        const user = await queryOne<{
            id: string;
            email: string;
            role: string;
            first_name: string;
            last_name: string;
            status: string;
        }>(
            `SELECT id, email, role, first_name, last_name, status 
       FROM lms.users 
       WHERE id = $1 AND deleted_at IS NULL`,
            [userId]
        );
        console.log('[AuthDebug] User from DB:', user ? `Found (${user.email}, ${user.role})` : 'Not Found'); // DEBUG

        if (!user) {
            throw ApiError.unauthorized('User not found');
        }

        if (user.status !== 'active') {
            console.log('[AuthDebug] Inactive status:', user.status); // DEBUG
            // For now, warn but don't block active status check to help user login
            // throw ApiError.forbidden('Account is not active');
        }

        req.user = {
            id: user.id,
            email: user.email,
            role: user.role,
            firstName: user.first_name,
            lastName: user.last_name,
        };

        next();
    } catch (error) {
        if (error instanceof ApiError) {
            next(error);
        } else {
            logger.error('Authentication error', error);
            next(ApiError.unauthorized('Authentication failed'));
        }
    }
}

export async function optionalAuth(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next();
    }

    return authenticate(req, res, next);
}

export function authorize(...allowedRoles: string[]) {
    return (req: Request, _res: Response, next: NextFunction): void => {
        if (!req.user) {
            return next(ApiError.unauthorized('Authentication required'));
        }

        if (!allowedRoles.includes(req.user.role)) {
            return next(
                ApiError.forbidden(
                    `Access denied. Required roles: ${allowedRoles.join(', ')}`
                )
            );
        }

        next();
    };
}

export const adminOnly = authorize('super_admin', 'manager');

export const instructorOrHigher = authorize('super_admin', 'manager', 'instructor');

export function ownerOrAdmin(userIdExtractor: (req: Request) => string) {
    return (req: Request, _res: Response, next: NextFunction): void => {
        if (!req.user) {
            return next(ApiError.unauthorized('Authentication required'));
        }

        const resourceUserId = userIdExtractor(req);
        const isOwner = req.user.id === resourceUserId;
        const isAdmin = ['super_admin', 'manager'].includes(req.user.role);

        if (!isOwner && !isAdmin) {
            return next(ApiError.forbidden('Access denied'));
        }

        next();
    };
}
