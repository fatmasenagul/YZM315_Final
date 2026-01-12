export enum ContentType {
    VIDEO = 'video',
    PDF = 'pdf',
    SCORM = 'scorm',
    HTML = 'html',
    AUDIO = 'audio',
    INTERACTIVE = 'interactive',
    QUIZ = 'quiz',
    ASSIGNMENT = 'assignment',
}

export enum CourseLevel {
    BEGINNER = 'beginner',
    INTERMEDIATE = 'intermediate',
    ADVANCED = 'advanced',
}

export interface Category {
    id: string;
    name: string;
    slug: string;
    description?: string;
    parentId?: string;
    icon?: string;
    color?: string;
    sortOrder: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface Course {
    id: string;
    code: string;
    title: string;
    slug: string;
    description?: string;
    shortDescription?: string;
    thumbnailUrl?: string;
    previewVideoUrl?: string;
    categoryId?: string;
    instructorId: string;
    level: CourseLevel;
    language: string;
    durationHours?: number;
    creditPoints: number;
    isFree: boolean;
    price: number;
    discountPrice?: number;
    isPublished: boolean;
    publishedAt?: Date;
    isFeatured: boolean;
    enrollmentCount: number;
    ratingAverage: number;
    ratingCount: number;
    metaKeywords?: string[];
    metaDescription?: string;
    createdAt: Date;
    updatedAt: Date;
    deletedAt?: Date;
}

export interface CourseModule {
    id: string;
    courseId: string;
    title: string;
    description?: string;
    sortOrder: number;
    durationMinutes: number;
    isPublished: boolean;
    unlockAfterDays: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface CourseContent {
    id: string;
    moduleId: string;
    title: string;
    description?: string;
    contentType: ContentType;
    contentUrl?: string;
    contentData?: Record<string, unknown>;
    durationSeconds?: number;
    fileSizeBytes?: number;
    sortOrder: number;
    isPreview: boolean;
    isMandatory: boolean;
    minimumWatchPercentage: number;
    isPublished: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CoursePrerequisite {
    id: string;
    courseId: string;
    requiredCourseId: string;
    minimumGrade?: number;
    isMandatory: boolean;
    createdAt: Date;
}

export interface Enrollment {
    id: string;
    userId: string;
    courseId: string;
    enrolledAt: Date;
    expiresAt?: Date;
    progressPercentage: number;
    completedAt?: Date;
    lastAccessedAt?: Date;
    certificateIssuedAt?: Date;
    certificateUrl?: string;
    paymentId?: string;
    amountPaid?: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface ContentProgress {
    id: string;
    userId: string;
    contentId: string;
    progressPercentage: number;
    watchTimeSeconds: number;
    completedAt?: Date;
    scormData?: Record<string, unknown>;
    lastPositionSeconds: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateCourseDto {
    code: string;
    title: string;
    description?: string;
    shortDescription?: string;
    categoryId?: string;
    level?: CourseLevel;
    language?: string;
    isFree?: boolean;
    price?: number;
}

export interface UpdateCourseDto {
    title?: string;
    description?: string;
    shortDescription?: string;
    thumbnailUrl?: string;
    previewVideoUrl?: string;
    categoryId?: string;
    level?: CourseLevel;
    language?: string;
    durationHours?: number;
    creditPoints?: number;
    isFree?: boolean;
    price?: number;
    discountPrice?: number;
    metaKeywords?: string[];
    metaDescription?: string;
}

export interface CreateModuleDto {
    title: string;
    description?: string;
    sortOrder?: number;
    unlockAfterDays?: number;
}

export interface CreateContentDto {
    title: string;
    description?: string;
    contentType: ContentType;
    contentUrl?: string;
    contentData?: Record<string, unknown>;
    durationSeconds?: number;
    sortOrder?: number;
    isPreview?: boolean;
    isMandatory?: boolean;
    minimumWatchPercentage?: number;
}
