
import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { comparePassword } from './utils/security';

dotenv.config({ path: path.join(__dirname, '../.env') });

const pool = new Pool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function testLogin() {
    try {
        const client = await pool.connect();
        await client.query('SET search_path TO lms, public');

        const email = 'admin@lms.com';
        const password = 'admin123';

        console.log(`Testing login for ${email}...`);

        const res = await client.query('SELECT * FROM users WHERE email = $1', [email]);
        const user = res.rows[0];

        if (!user) {
            console.log('User NOT FOUND in DB');
            return;
        }

        console.log(`User found. Role: ${user.role}, Hash: ${user.password_hash.substring(0, 10)}...`);

        const isMatch = await comparePassword(password, user.password_hash);
        console.log(`Password match result: ${isMatch}`);

        client.release();
        await pool.end();
    } catch (err) {
        console.error(err);
    }
}

testLogin();
