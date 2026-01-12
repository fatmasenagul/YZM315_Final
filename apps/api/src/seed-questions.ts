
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

async function seedQuestions() {
    try {
        console.log('Connecting to DB...');
        const client = await pool.connect();

        // Ensure we find the admin user ID to assign as creator
        const adminRes = await client.query("SELECT id FROM lms.users WHERE role = 'instructor' OR role = 'super_admin' LIMIT 1");

        if (adminRes.rowCount === 0) {
            console.error('No admin/instructor user found to assign questions to. Please run create-user.ts first.');
            process.exit(1);
        }

        const createdBy = adminRes.rows[0].id;
        console.log(`Using User ID: ${createdBy} as creator.`);

        // Fake Questions
        const questions = [
            {
                title: 'Python Değişken Tanımlama',
                content: '<p>Python programlama dilinde bir değişken tanımlarken aşağıdakilerden hangisi <strong>yanlıştır</strong>?</p>',
                type: 'multiple_choice',
                options: [
                    { id: '1', text: 'Değişken isimleri sayı ile başlayamaz', isCorrect: false },
                    { id: '2', text: 'Değişken isimlerinde boşluk kullanılamaz', isCorrect: false },
                    { id: '3', text: 'Değişken isimleri büyük/küçük harf duyarlıdır', isCorrect: false },
                    { id: '4', text: 'Değişken isimleri rezerve kelimeler (def, class) olabilir', isCorrect: true }
                ],
                difficulty: 1,
                points: 5
            },
            {
                title: 'SQL SELECT Sorgusu',
                content: '<p>Tüm "users" tablosundaki verileri çekmek için kullanılan SQL sorgusu hangisidir?</p>',
                type: 'multiple_choice',
                options: [
                    { id: '1', text: 'GET * FROM users', isCorrect: false },
                    { id: '2', text: 'SELECT ALL FROM users', isCorrect: false },
                    { id: '3', text: 'SELECT * FROM users', isCorrect: true },
                    { id: '4', text: 'FETCH users', isCorrect: false }
                ],
                difficulty: 1,
                points: 5
            },
            {
                title: 'Karmaşıklık Analizi',
                content: '<p>İkili arama (Binary Search) algoritmasının zaman karmaşıklığı nedir?</p>',
                type: 'multiple_choice',
                options: [
                    { id: '1', text: 'O(n)', isCorrect: false },
                    { id: '2', text: 'O(log n)', isCorrect: true },
                    { id: '3', text: 'O(n^2)', isCorrect: false },
                    { id: '4', text: 'O(1)', isCorrect: false }
                ],
                difficulty: 3,
                points: 10
            },
            {
                title: 'React Hook Kullanımı',
                content: '<p>React bileşenlerinde "state" yönetimi için kullanılan hook hangisidir?</p>',
                type: 'multiple_choice',
                options: [
                    { id: '1', text: 'useEffect', isCorrect: false },
                    { id: '2', text: 'useContext', isCorrect: false },
                    { id: '3', text: 'useState', isCorrect: true },
                    { id: '4', text: 'useReducer', isCorrect: false }
                ],
                difficulty: 2,
                points: 10
            }
        ];

        console.log('Seeding questions...');

        for (const q of questions) {
            await client.query(`
                INSERT INTO lms.questions (
                    question_type, 
                    title, 
                    content, 
                    options, 
                    points, 
                    difficulty_level,
                    created_by,
                    is_active
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, true)
            `, [
                q.type,
                q.title,
                q.content,
                JSON.stringify(q.options),
                q.points,
                q.difficulty,
                createdBy
            ]);
        }

        console.log(`Successfully seeded ${questions.length} questions.`);

        client.release();
        await pool.end();
        process.exit(0);

    } catch (err) {
        console.error('Seeding failed:', err);
        process.exit(1);
    }
}

seedQuestions();
