import Redis from 'ioredis';
import config from '../config';
import { logger } from '../utils/logger';

const redis = new Redis({
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password || undefined,
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
        const delay = Math.min(times * 50, 2000);
        return delay;
    },
    lazyConnect: true,
});

redis.on('connect', () => {
    logger.info('Redis connected');
});

redis.on('ready', () => {
    logger.info('Redis ready');
});

redis.on('error', (err) => {
    logger.error('Redis error', err);
});

redis.on('close', () => {
    logger.warn('Redis connection closed');
});

redis.on('reconnecting', () => {
    logger.info('Redis reconnecting...');
});

export async function connectRedis(): Promise<void> {
    try {
        await redis.connect();
        logger.info('Redis connection established');
    } catch (error) {
        logger.error('Failed to connect to Redis', error);
        throw error;
    }
}

export async function disconnectRedis(): Promise<void> {
    await redis.quit();
    logger.info('Redis disconnected');
}

export async function setCache(
    key: string,
    value: string | object,
    expirationSeconds?: number
): Promise<void> {
    const stringValue = typeof value === 'object' ? JSON.stringify(value) : value;
    if (expirationSeconds) {
        await redis.setex(key, expirationSeconds, stringValue);
    } else {
        await redis.set(key, stringValue);
    }
}

export async function getCache<T = string>(key: string): Promise<T | null> {
    const value = await redis.get(key);
    if (!value) return null;

    try {
        return JSON.parse(value) as T;
    } catch {
        return value as T;
    }
}

export async function deleteCache(key: string): Promise<void> {
    await redis.del(key);
}

export async function deleteCacheByPattern(pattern: string): Promise<void> {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
        await redis.del(...keys);
    }
}

export async function existsCache(key: string): Promise<boolean> {
    const result = await redis.exists(key);
    return result === 1;
}

export async function setHashField(
    key: string,
    field: string,
    value: string | object
): Promise<void> {
    const stringValue = typeof value === 'object' ? JSON.stringify(value) : value;
    await redis.hset(key, field, stringValue);
}

export async function getHashField<T = string>(key: string, field: string): Promise<T | null> {
    const value = await redis.hget(key, field);
    if (!value) return null;

    try {
        return JSON.parse(value) as T;
    } catch {
        return value as T;
    }
}

export async function getHashAll<T = Record<string, string>>(key: string): Promise<T | null> {
    const value = await redis.hgetall(key);
    if (!value || Object.keys(value).length === 0) return null;
    return value as T;
}

export async function incrementCache(key: string, by = 1): Promise<number> {
    return await redis.incrby(key, by);
}

export async function addToSortedSet(
    key: string,
    score: number,
    member: string
): Promise<void> {
    await redis.zadd(key, score, member);
}

export async function getSortedSetRange(
    key: string,
    start: number,
    stop: number
): Promise<string[]> {
    return await redis.zrange(key, start, stop);
}

export default redis;
