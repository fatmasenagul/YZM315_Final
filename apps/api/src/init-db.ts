
import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';

dotenv.config({ path: path.join(__dirname, '../.env') });

const pool = new Pool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function init() {
    try {
        console.log('Connecting to DB...');
        const client = await pool.connect();

        console.log('Reading schema...');
        const schemaPath = path.join(__dirname, '../../../infrastructure/database/schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf8');

        console.log('Executing schema...');
        await client.query(schema);
        console.log('Schema applied!');

        // Create test user
        const email = 'ogrenci@lms.com';
        const password = '123456';
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(password, salt);

        console.log('Creating test user...');
        // user_role cast might be needed if using parameterized query with string for enum
        // BUT schema defines user_role as ENUM. 
        // Let's check if user exists first
        const checkUser = await client.query('SELECT id FROM users WHERE email = $1', [email]);

        if (checkUser.rowCount === 0) {
            await client.query(`
                INSERT INTO users (email, password_hash, first_name, last_name, role, status, email_verified_at)
                VALUES ($1, $2, 'Test', 'Ogrenci', 'student', 'active', NOW())
            `, [email, hash]);
            console.log(`User created: ${email} / ${password}`);
        } else {
            console.log('Test user already exists.');
        }

        client.release();
        await pool.end();
        console.log('Done.');
        process.exit(0);
    } catch (err) {
        console.error('Init Error:', err);
        process.exit(1);
    }
}

init();
