export enum UserRole {
    SUPER_ADMIN = 'super_admin',
    MANAGER = 'manager',
    INSTRUCTOR = 'instructor',
    ASSISTANT = 'assistant',
    STUDENT = 'student',
    GUEST = 'guest',
}

export enum UserStatus {
    ACTIVE = 'active',
    INACTIVE = 'inactive',
    SUSPENDED = 'suspended',
    PENDING_VERIFICATION = 'pending_verification',
}

export interface User {
    id: string;
    email: string;
    username?: string;
    passwordHash: string;
    firstName: string;
    lastName: string;
    phone?: string;
    avatarUrl?: string;
    role: UserRole;
    status: UserStatus;
    twoFactorEnabled: boolean;
    twoFactorSecret?: string;
    twoFactorBackupCodes?: string[];
    passwordChangedAt?: Date;
    passwordExpiresAt?: Date;
    failedLoginAttempts: number;
    lockedUntil?: Date;
    emailVerifiedAt?: Date;
    lastLoginAt?: Date;
    createdAt: Date;
    updatedAt: Date;
    deletedAt?: Date;
}

export interface UserProfile {
    id: string;
    userId: string;
    studentNumber?: string;
    department?: string;
    faculty?: string;
    birthDate?: Date;
    address?: string;
    city?: string;
    country: string;
    bio?: string;
    socialLinks: Record<string, string>;
    preferences: Record<string, unknown>;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateUserDto {
    email: string;
    username?: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    role?: UserRole;
}

export interface UpdateUserDto {
    email?: string;
    username?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    avatarUrl?: string;
}

export interface LoginDto {
    email: string;
    password: string;
    twoFactorCode?: string;
}

export interface AuthResponse {
    user: Omit<User, 'passwordHash' | 'twoFactorSecret' | 'twoFactorBackupCodes'>;
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
}

export interface RefreshToken {
    id: string;
    userId: string;
    tokenHash: string;
    deviceInfo?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
    expiresAt: Date;
    revokedAt?: Date;
    createdAt: Date;
}
