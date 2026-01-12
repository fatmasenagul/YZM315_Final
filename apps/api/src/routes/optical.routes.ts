import { Router } from 'express';
import multer from 'multer';
import { asyncHandler, authenticate, instructorOrHigher, adminOnly, uploadLimiter } from '../middlewares';
import { ocrService } from '../services/ocr.service';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/templates', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: [],
    });
}));

router.get('/templates/:id', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: {
            id: req.params.id,
        },
    });
}));

router.post('/templates', authenticate, adminOnly, asyncHandler(async (req, res) => {
    res.status(201).json({
        success: true,
        message: 'Template created successfully',
        data: {
            id: 'uuid',
            ...req.body,
        },
    });
}));

router.put('/templates/:id', authenticate, adminOnly, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Template updated successfully',
    });
}));

router.get('/sessions', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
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

router.get('/sessions/:id', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: {
            id: req.params.id,
        },
    });
}));

router.post('/sessions', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.status(201).json({
        success: true,
        message: 'Session created successfully',
        data: {
            id: 'uuid',
            ...req.body,
        },
    });
}));

router.put('/sessions/:id', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Session updated successfully',
    });
}));

router.post('/sessions/:id/upload', authenticate, instructorOrHigher, uploadLimiter, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Scans uploaded successfully',
        data: {
            uploaded: 0,
            queued: 0,
        },
    });
}));

router.post('/sessions/:id/process', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Processing started',
        data: {
            jobId: 'uuid',
        },
    });
}));

router.get('/sessions/:id/results', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: [],
        meta: {
            total: 0,
            successful: 0,
            failed: 0,
            needsReview: 0,
        },
    });
}));

router.get('/results/:id', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: {
            id: req.params.id,
            rawJsonOutput: {},
            processedAnswers: [],
        },
    });
}));

router.put('/results/:id', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Result updated successfully',
    });
}));

router.post('/results/:id/match-student', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Student matched successfully',
    });
}));

router.get('/results/:id/issues', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: [],
    });
}));

router.put('/issues/:id/resolve', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Issue resolved successfully',
    });
}));

router.get('/sessions/:id/export', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: {
            downloadUrl: '/downloads/results.xlsx',
        },
    });
}));

router.post('/sessions/:id/sync-exam', authenticate, instructorOrHigher, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Results synced to exam system',
        data: {
            synced: 0,
            failed: 0,
        },
    });
}));

// OCR Scan endpoint
router.post('/scan', authenticate, instructorOrHigher, uploadLimiter, upload.single('image'), asyncHandler(async (req, res) => {
    if (!req.file) {
        res.status(400).json({
            success: false,
            message: 'Lütfen bir resim dosyası yükleyin',
        });
        return;
    }

    try {
        const result = await ocrService.processExamImage(req.file.buffer, req.file.originalname);
        res.json({
            success: true,
            data: result,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'OCR işlemi başarısız oldu',
        });
    }
}));

export default router;
