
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

async function checkUsers() {
    try {
        const client = await pool.connect();
        await client.query('SET search_path TO lms, public');

        const res = await client.query('SELECT email, role, status, password_hash FROM users');
        res.rows.forEach(row => {
            console.log(`${row.email} -> Role: ${row.role}, Status: ${row.status}, HashLen: ${row.password_hash?.length}`);
        });

        client.release();
        await pool.end();
    } catch (err) {
        console.error(err);
    }
}

checkUsers();
