import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import config from '../config';

const SALT_ROUNDS = 12;

export async function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
}

export async function comparePassword(
    password: string,
    hash: string
): Promise<boolean> {
    return bcrypt.compare(password, hash);
}

export function generateAccessToken(payload: object): string {
    return jwt.sign(payload, config.jwt.secret, {
        expiresIn: config.jwt.accessExpire,
        issuer: config.jwt.issuer,
    } as jwt.SignOptions);
}

export function generateRefreshToken(payload: object): string {
    return jwt.sign(payload, config.jwt.secret, {
        expiresIn: config.jwt.refreshExpire,
        issuer: config.jwt.issuer,
    } as jwt.SignOptions);
}

export function verifyToken(token: string): jwt.JwtPayload {
    return jwt.verify(token, config.jwt.secret) as jwt.JwtPayload;
}

export function generateRandomToken(length = 32): string {
    return crypto.randomBytes(length).toString('hex');
}

export function hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
}

export function validatePasswordPolicy(password: string): {
    valid: boolean;
    errors: string[];
} {
    const errors: string[] = [];
    const minLength = config.passwordPolicy.minLength;

    if (password.length < minLength) {
        errors.push(`Şifre en az ${minLength} karakter olmalıdır`);
    }

    if (!/[A-Z]/.test(password)) {
        errors.push('Şifre en az bir büyük harf içermelidir');
    }

    if (!/[a-z]/.test(password)) {
        errors.push('Şifre en az bir küçük harf içermelidir');
    }

    if (!/[0-9]/.test(password)) {
        errors.push('Şifre en az bir rakam içermelidir');
    }

    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        errors.push('Şifre en az bir özel karakter içermelidir');
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

export function getPasswordExpirationDate(): Date {
    const date = new Date();
    date.setDate(date.getDate() + config.passwordPolicy.expireDays);
    return date;
}
