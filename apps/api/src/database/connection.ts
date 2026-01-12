import { Pool, PoolConfig, QueryResult, QueryResultRow } from 'pg';
import config from '../config';
import { logger } from '../utils/logger';

const poolConfig: PoolConfig = {
    host: config.database.host,
    port: config.database.port,
    database: config.database.database,
    user: config.database.user,
    password: config.database.password,
    ssl: config.database.ssl ? { rejectUnauthorized: false } : false,
    min: config.database.poolMin,
    max: config.database.poolMax,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
};

const pool = new Pool(poolConfig);

pool.on('connect', () => {
    logger.debug('New client connected to PostgreSQL');
});

pool.on('error', (err) => {
    logger.error('Unexpected error on idle PostgreSQL client', err);
    process.exit(-1);
});

pool.on('remove', () => {
    logger.debug('Client removed from PostgreSQL pool');
});

export async function query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[]
): Promise<QueryResult<T>> {
    const start = Date.now();
    try {
        const result = await pool.query<T>(text, params);
        const duration = Date.now() - start;
        logger.debug('Executed query', { text: text.substring(0, 100), duration, rows: result.rowCount });
        return result;
    } catch (error) {
        logger.error('Query error', { text: text.substring(0, 100), error });
        throw error;
    }
}

export async function queryOne<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[]
): Promise<T | null> {
    const result = await query<T>(text, params);
    return result.rows[0] || null;
}

export async function queryMany<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[]
): Promise<T[]> {
    const result = await query<T>(text, params);
    return result.rows;
}

export async function transaction<T>(
    callback: (client: Pool) => Promise<T>
): Promise<T> {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await callback(pool);
        await client.query('COMMIT');
        return result;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

export async function checkConnection(): Promise<boolean> {
    try {
        await pool.query('SELECT 1');
        logger.info('PostgreSQL connection successful');
        return true;
    } catch (error) {
        logger.error('PostgreSQL connection failed', error);
        return false;
    }
}

export async function closePool(): Promise<void> {
    await pool.end();
    logger.info('PostgreSQL pool closed');
}

export default pool;
