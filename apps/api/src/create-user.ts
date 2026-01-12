
import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import bcrypt from 'bcryptjs';

dotenv.config({ path: path.join(__dirname, '../.env') });

const pool = new Pool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function createUser() {
    try {
        console.log('Connecting to DB...');
        const client = await pool.connect();

        await client.query('SET search_path TO lms, public');

        const email = 'ogrenci@lms.com';
        const password = '123456';
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(password, salt);

        console.log(`Creating user ${email}...`);

        const checkUser = await client.query('SELECT id FROM users WHERE email = $1', [email]);

        if (checkUser.rowCount === 0) {
            await client.query(`
                INSERT INTO users (email, password_hash, first_name, last_name, role, status, email_verified_at)
                VALUES ($1, $2, 'Test', 'Ogrenci', 'student', 'active', NOW())
            `, [email, hash]);
            console.log(`Student created: ${email} / ${password}`);
        } else {
            await client.query(`UPDATE users SET password_hash = $1, status = 'active' WHERE email = $2`, [hash, email]);
            console.log('Student updated.');
        }

        // Create Admin User
        const adminEmail = 'admin@lms.com';
        const adminPassword = 'admin123';
        const adminHash = await bcrypt.hash(adminPassword, salt);

        const checkAdmin = await client.query('SELECT id FROM users WHERE email = $1', [adminEmail]);
        if (checkAdmin.rowCount === 0) {
            await client.query(`
                INSERT INTO users (email, password_hash, first_name, last_name, role, status, email_verified_at)
                VALUES ($1, $2, 'System', 'Admin', 'instructor', 'active', NOW())
            `, [adminEmail, adminHash]);
            console.log(`Admin created: ${adminEmail} / ${adminPassword}`);
        } else {
            await client.query(`UPDATE users SET password_hash = $1, status = 'active', role = 'instructor' WHERE email = $2`, [adminHash, adminEmail]);
            console.log('Admin updated.');
        }

        client.release();
        await pool.end();
        process.exit(0);
    } catch (err) {
        console.error('Error creating user:', err);
        process.exit(1);
    }
}

createUser();
