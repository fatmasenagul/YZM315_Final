import { Router } from 'express';
import { asyncHandler, authLimiter, passwordResetLimiter } from '../middlewares';
import { authenticate } from '../middlewares/auth';
import { queryOne } from '../database/connection';
import { comparePassword, generateAccessToken, generateRefreshToken } from '../utils/security';

const router = Router();

router.post('/register', authLimiter, asyncHandler(async (req, res) => {
    res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: {
            user: {
                id: 'uuid',
                email: req.body.email,
                firstName: req.body.firstName,
                lastName: req.body.lastName,
                role: 'student',
            },
        },
    });
}));


router.post('/login', authLimiter, asyncHandler(async (req, res) => {
    try {
        const { email, password } = req.body;
        console.log(`Login attempt for: ${email}`);

        const user = await queryOne('SELECT * FROM lms.users WHERE email = $1', [email]);
        console.log('User found:', user ? 'Yes' : 'No', user ? `(Role: ${user.role})` : '');

        if (!user) {
            console.log('Login failed: User not found');
            res.status(401).json({ success: false, message: 'E-posta veya şifre hatalı' });
            return;
        }

        const isMatch = await comparePassword(password, user.password_hash);
        console.log('Password match:', isMatch);

        if (!isMatch) {
            res.status(401).json({ success: false, message: 'E-posta veya şifre hatalı' });
            return;
        }

        if (user.status !== 'active') {
            res.status(403).json({
                success: false,
                message: 'Hesabınız aktif değil. Lütfen yöneticinizle iletişime geçin.',
            });
            return;
        }

        const accessToken = generateAccessToken({ userId: user.id, role: user.role });
        const refreshToken = generateRefreshToken({ userId: user.id });

        // Update last login
        // await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);

        res.json({
            success: true,
            message: 'Giriş başarılı',
            data: {
                user: {
                    id: user.id,
                    email: user.email,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    role: user.role,
                },
                accessToken,
                refreshToken,
                expiresIn: 900, // Should match config
            },
        });
    } catch (error: any) {
        console.error('LOGIN ERROR:', error);
        res.status(500).json({ success: false, message: error.message, stack: error.stack });
    }
}));

router.post('/logout', authenticate, asyncHandler(async (_req, res) => {
    res.json({
        success: true,
        message: 'Logged out successfully',
    });
}));

router.post('/refresh', asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: {
            accessToken: 'new-jwt-access-token',
            expiresIn: 900,
        },
    });
}));

router.post('/forgot-password', passwordResetLimiter, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Password reset email sent if account exists',
    });
}));

router.post('/reset-password', asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Password reset successfully',
    });
}));

router.post('/verify-email', asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Email verified successfully',
    });
}));

router.post('/2fa/enable', authenticate, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        data: {
            secret: 'base32-secret',
            qrCode: 'data:image/png;base64,...',
        },
    });
}));

router.post('/2fa/verify', authenticate, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: '2FA enabled successfully',
        data: {
            backupCodes: ['code1', 'code2', 'code3'],
        },
    });
}));

router.post('/2fa/disable', authenticate, asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: '2FA disabled successfully',
    });
}));

export default router;
