
import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

const pool = new Pool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function check() {
    try {
        console.log('Connecting to DB...');
        const client = await pool.connect();
        console.log('Connected!');

        await client.query('SET search_path TO lms, public');

        const res = await client.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'lms'
        `);

        console.log('Tables in lms:', res.rows.map(r => r.table_name));

        try {
            const users = await client.query('SELECT * FROM users LIMIT 1');
            console.log('User count:', users.rowCount);
            if (users.rowCount) console.log('First user:', users.rows[0]);
        } catch (e: unknown) {
            console.log('Could not query users:', e instanceof Error ? e.message : e);
        }

        client.release();
        await pool.end();
    } catch (err) {
        console.error('DB Error:', err);
        process.exit(1);
    }
}

check();
