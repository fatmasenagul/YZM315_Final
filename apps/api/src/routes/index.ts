import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import courseRoutes from './course.routes';
import examRoutes from './exam.routes';
import questionRoutes from './question.routes';
import opticalRoutes from './optical.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/courses', courseRoutes);
router.use('/exams', examRoutes);
router.use('/questions', questionRoutes);
router.use('/optical', opticalRoutes);

router.get('/', (_req, res) => {
    res.json({
        name: 'LMS-2025 API',
        version: '1.0.0',
        description: 'Öğrenim Yönetim Sistemi Backend API',
        endpoints: {
            auth: '/api/v1/auth',
            users: '/api/v1/users',
            courses: '/api/v1/courses',
            exams: '/api/v1/exams',
            questions: '/api/v1/questions',
            optical: '/api/v1/optical',
        },
    });
});

export default router;
