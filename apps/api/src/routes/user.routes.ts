import { Router } from 'express';
import { asyncHandler, authenticate, authorize, adminOnly, ownerOrAdmin } from '../middlewares';

const router = Router();

router.get('/', authenticate, adminOnly, asyncHandler(async (req, res) => {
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

router.get('/me', authenticate, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: {
            id: req.user?.id,
            email: req.user?.email,
            firstName: req.user?.firstName,
            lastName: req.user?.lastName,
            role: req.user?.role,
        },
    });
}));

router.put('/me', authenticate, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Profile updated successfully',
    });
}));

router.put('/me/password', authenticate, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Password changed successfully',
    });
}));

router.get('/:id', authenticate, ownerOrAdmin((req) => req.params.id), asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: {
            id: req.params.id,
        },
    });
}));

router.put('/:id', authenticate, adminOnly, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'User updated successfully',
    });
}));

router.delete('/:id', authenticate, adminOnly, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'User deleted successfully',
    });
}));

router.put('/:id/status', authenticate, adminOnly, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'User status updated successfully',
    });
}));

router.put('/:id/role', authenticate, authorize('super_admin'), asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'User role updated successfully',
    });
}));

router.get('/:id/enrollments', authenticate, ownerOrAdmin((req) => req.params.id), asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: [],
    });
}));

export default router;
