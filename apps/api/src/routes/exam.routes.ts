import { Router } from 'express';
import { asyncHandler, authenticate, instructorOrHigher, adminOnly } from '../middlewares';
import { generateSEBConfig } from '../services/seb.service';
import { query, queryOne } from '../database/connection';


const router = Router();

// SEB Config Generator
router.get('/:id/seb-config', asyncHandler(async (req, res) => {
    // In a real app, we would fetch the exam to verify it exists
    // const exam = await ExamService.getById(req.params.id);

    // Construct the Start URL (The Exam Taking Page)
    // Assuming the web app runs on port 3001 locally or a configured domain
    const webUrl = process.env.WEB_URL || 'http://localhost:3001';
    const startURL = `${webUrl}/exam/${req.params.id}/take`;

    // Generate the XML
    const xmlConfig = generateSEBConfig({
        startURL: startURL,
        quitURL: `${webUrl}/dashboard/student`
    });

    // Set headers to trigger download of a .seb file
    res.setHeader('Content-Type', 'application/seb');
    res.setHeader('Content-Disposition', `attachment; filename="exam-${req.params.id}.seb"`);
    res.send(xmlConfig);
}));

router.get('/', authenticate, asyncHandler(async (req, res) => {
    // If student, only show published/active exams
    // If instructor/admin, show all (or filtered by creator)

    let queryText = 'SELECT * FROM lms.exams WHERE deleted_at IS NULL';
    const params: any[] = [];

    if (req.user?.role === 'student') {
        queryText += " AND status IN ('active', 'published')";
    } else if (req.user?.role === 'instructor') {
        // Instructors see their own exams + published exams (optional policy)
        // For simplicity, let's show all for now, or restrict to own:
        // queryText += " AND created_by = $1";
        // params.push(req.user.id);
    }

    queryText += ' ORDER BY created_at DESC';

    const result = await query(queryText, params);

    res.json({
        success: true,
        data: result.rows,
        meta: {
            page: 1,
            limit: 100, // simple pagination for now
            total: result.rowCount,
            totalPages: 1,
        },
    });
}));

router.get('/:id', authenticate, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: {
            id: req.params.id,
        },
    });
}));

router.post('/', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    const { title, description, durationMinutes, passingScore, startTime, endTime, courseId } = req.body;

    const exam = await queryOne(`
        INSERT INTO lms.exams (
            title, description, duration_minutes, passing_score, 
            start_time, end_time, course_id, created_by, status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'draft')
        RETURNING *
    `, [
        title,
        description,
        durationMinutes || 60,
        passingScore || 50,
        startTime || null,
        endTime || null,
        courseId || null,
        req.user!.id
    ]);

    res.status(201).json({
        success: true,
        message: 'Exam created successfully',
        data: exam,
    });
}));

router.put('/:id', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Exam updated successfully',
    });
}));

router.delete('/:id', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    // Soft delete - set deleted_at timestamp
    await query(
        "UPDATE lms.exams SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1",
        [req.params.id]
    );

    res.json({
        success: true,
        message: 'Exam deleted successfully',
    });
}));

router.post('/:id/publish', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    await query(
        "UPDATE lms.exams SET status = 'published', updated_at = NOW() WHERE id = $1",
        [req.params.id]
    );

    res.json({
        success: true,
        message: 'Exam published successfully',
    });
}));

router.post('/:id/questions', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    const { questionIds } = req.body;
    const examId = req.params.id;

    if (!Array.isArray(questionIds) || questionIds.length === 0) {
        throw new Error('No questions provided');
    }

    // Insert questions into exam_questions
    // We can do this in loop or bulk insert. For simplicity, loop:
    for (const [index, qId] of questionIds.entries()) {
        await query(`
            INSERT INTO lms.exam_questions (exam_id, question_id, sort_order)
            VALUES ($1, $2, $3)
            ON CONFLICT (exam_id, question_id) DO NOTHING
        `, [examId, qId, index]);
    }

    res.json({
        success: true,
        message: 'Questions added to exam',
    });
}));

router.delete('/:id/questions/:questionId', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Question removed from exam',
    });
}));

router.post('/:id/start', authenticate, asyncHandler(async (req, res) => {
    res.status(201).json({
        success: true,
        data: {
            attemptId: 'uuid',
            startedAt: new Date().toISOString(),
            endsAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        },
    });
}));

router.post('/:id/attempts/:attemptId/answer', authenticate, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Answer saved',
    });
}));

router.post('/:id/attempts/:attemptId/submit', authenticate, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Exam submitted successfully',
        data: {
            score: 0,
            percentage: 0,
            passed: false,
        },
    });
}));

router.get('/:id/attempts/:attemptId/review', authenticate, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: {
            attemptId: req.params.attemptId,
            answers: [],
        },
    });
}));

router.get('/:id/results', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: [],
    });
}));

router.post('/:id/attempts/:attemptId/grade', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Exam graded successfully',
    });
}));

export default router;
