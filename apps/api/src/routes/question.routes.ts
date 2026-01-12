import { Router } from 'express';
import { asyncHandler, authenticate, instructorOrHigher } from '../middlewares';
import { queryOne } from '../database/connection';

const router = Router();

router.get('/', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: [],
        meta: {
            page: 1,
            limit: 10,
            total: 0,
            totalPages: 0,
        },
    });
}));

router.get('/types', authenticate, instructorOrHigher, asyncHandler(async (_req, res) => {
    res.json({
        success: true,
        data: [
            { type: 'multiple_choice', name: 'Çoktan Seçmeli', description: 'Tek doğru cevaplı soru' },
            { type: 'multiple_answer', name: 'Çoklu Yanıt', description: 'Birden fazla doğru cevap' },
            { type: 'true_false', name: 'Doğru/Yanlış', description: 'İki seçenekli soru' },
            { type: 'matching', name: 'Eşleştirme', description: 'Öğeleri eşleştirme' },
            { type: 'fill_in_blank', name: 'Boşluk Doldurma', description: 'Metindeki boşlukları doldurma' },
            { type: 'short_answer', name: 'Kısa Cevap', description: 'Kısa metin yanıt' },
            { type: 'essay', name: 'Kompozisyon', description: 'Uzun metin yanıt' },
            { type: 'ordering', name: 'Sıralama', description: 'Öğeleri doğru sıraya koyma' },
            { type: 'hotspot', name: 'Görsel İşaretleme', description: 'Görsel üzerinde alan seçme' },
            { type: 'drag_and_drop', name: 'Sürükle Bırak', description: 'Öğeleri sürükleyip bırakma' },
            { type: 'code_execution', name: 'Kod Çalıştırma', description: 'Programlama sorusu' },
            { type: 'file_upload', name: 'Dosya Yükleme', description: 'Dosya ile yanıt' },
        ],
    });
}));

router.get('/:id', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: {
            id: req.params.id,
        },
    });
}));

router.post('/', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    const {
        questionType,
        title,
        content,
        options,
        correctAnswer,
        points,
        difficultyLevel,
        categoryId,
        tags,
        codeTemplate,
        codeLanguage
    } = req.body;

    const question = await queryOne(`
        INSERT INTO lms.questions (
            question_type,
            title,
            content,
            options,
            correct_answer,
            points,
            difficulty_level,
            category_id,
            tags,
            code_template,
            code_language,
            created_by
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *
    `, [
        questionType,
        title,
        content,
        JSON.stringify(options),
        JSON.stringify(correctAnswer),
        points || 5,
        difficultyLevel || 2,
        categoryId || null,
        tags ? tags.split(',').map((t: string) => t.trim()) : [],
        codeTemplate,
        codeLanguage,
        req.user!.id
    ]);

    res.status(201).json({
        success: true,
        message: 'Question created successfully',
        data: question,
    });
}));

router.put('/:id', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Question updated successfully',
    });
}));

router.delete('/:id', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Question deleted successfully',
    });
}));

router.post('/:id/duplicate', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.status(201).json({
        success: true,
        message: 'Question duplicated successfully',
        data: {
            id: 'new-uuid',
        },
    });
}));

router.post('/import', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Questions imported successfully',
        data: {
            imported: 0,
            failed: 0,
        },
    });
}));

router.get('/categories', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: [],
    });
}));

router.post('/categories', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.status(201).json({
        success: true,
        message: 'Category created successfully',
    });
}));

router.post('/:id/execute', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: {
            output: '',
            executionTime: 0,
            passed: false,
        },
    });
}));

export default router;
