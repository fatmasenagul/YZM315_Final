export enum QuestionType {
    MULTIPLE_CHOICE = 'multiple_choice',
    MULTIPLE_ANSWER = 'multiple_answer',
    TRUE_FALSE = 'true_false',
    MATCHING = 'matching',
    FILL_IN_BLANK = 'fill_in_blank',
    SHORT_ANSWER = 'short_answer',
    ESSAY = 'essay',
    ORDERING = 'ordering',
    HOTSPOT = 'hotspot',
    DRAG_AND_DROP = 'drag_and_drop',
    CODE_EXECUTION = 'code_execution',
    FILE_UPLOAD = 'file_upload',
}

export enum ExamStatus {
    DRAFT = 'draft',
    PUBLISHED = 'published',
    ACTIVE = 'active',
    COMPLETED = 'completed',
    ARCHIVED = 'archived',
}

export interface QuestionCategory {
    id: string;
    name: string;
    description?: string;
    parentId?: string;
    courseId?: string;
    color?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface MultipleChoiceOption {
    id: string;
    text: string;
    isCorrect: boolean;
    feedback?: string;
}

export interface MatchingPair {
    id: string;
    left: string;
    right: string;
}

export interface CodeTestCase {
    id: string;
    input: string;
    expectedOutput: string;
    points: number;
    isHidden: boolean;
    description?: string;
}

export interface Question {
    id: string;
    categoryId?: string;
    createdBy: string;
    questionType: QuestionType;
    title?: string;
    content: string;
    contentHtml?: string;
    imageUrl?: string;
    audioUrl?: string;
    videoUrl?: string;
    options?: MultipleChoiceOption[] | MatchingPair[];
    correctAnswer?: unknown;
    answerExplanation?: string;
    codeTemplate?: string;
    codeLanguage?: string;
    testCases?: CodeTestCase[];
    points: number;
    partialCredit: boolean;
    negativeMarking: number;
    difficultyLevel: number;
    estimatedTimeSeconds?: number;
    tags?: string[];
    usageCount: number;
    correctRate?: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    deletedAt?: Date;
}

export interface Exam {
    id: string;
    courseId?: string;
    createdBy: string;
    title: string;
    description?: string;
    instructions?: string;
    startTime?: Date;
    endTime?: Date;
    durationMinutes: number;
    passingScore: number;
    maxAttempts: number;
    shuffleQuestions: boolean;
    shuffleOptions: boolean;
    showResultsImmediately: boolean;
    showCorrectAnswers: boolean;
    allowReview: boolean;
    requireWebcam: boolean;
    requireLockdownBrowser: boolean;
    ipRestriction?: string[];
    status: ExamStatus;
    totalPoints: number;
    questionCount: number;
    createdAt: Date;
    updatedAt: Date;
    deletedAt?: Date;
}

export interface ExamQuestion {
    id: string;
    examId: string;
    questionId: string;
    sortOrder: number;
    pointsOverride?: number;
    isMandatory: boolean;
    createdAt: Date;
}

export interface ExamAttempt {
    id: string;
    examId: string;
    userId: string;
    attemptNumber: number;
    startedAt: Date;
    submittedAt?: Date;
    score?: number;
    percentage?: number;
    passed?: boolean;
    timeSpentSeconds?: number;
    securityLogs?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
    isSubmitted: boolean;
    isGraded: boolean;
    gradedBy?: string;
    gradedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

export interface ExamAnswer {
    id: string;
    attemptId: string;
    questionId: string;
    answerData?: unknown;
    answerText?: string;
    fileUrl?: string;
    codeSubmitted?: string;
    codeOutput?: string;
    codeExecutionTimeMs?: number;
    pointsEarned?: number;
    isCorrect?: boolean;
    autoGraded: boolean;
    feedback?: string;
    gradedBy?: string;
    gradedAt?: Date;
    answeredAt: Date;
    timeSpentSeconds?: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateQuestionDto {
    categoryId?: string;
    questionType: QuestionType;
    title?: string;
    content: string;
    contentHtml?: string;
    imageUrl?: string;
    options?: MultipleChoiceOption[] | MatchingPair[];
    correctAnswer?: unknown;
    answerExplanation?: string;
    codeTemplate?: string;
    codeLanguage?: string;
    testCases?: CodeTestCase[];
    points?: number;
    partialCredit?: boolean;
    negativeMarking?: number;
    difficultyLevel?: number;
    estimatedTimeSeconds?: number;
    tags?: string[];
}

export interface CreateExamDto {
    courseId?: string;
    title: string;
    description?: string;
    instructions?: string;
    startTime?: Date;
    endTime?: Date;
    durationMinutes: number;
    passingScore?: number;
    maxAttempts?: number;
    shuffleQuestions?: boolean;
    shuffleOptions?: boolean;
    showResultsImmediately?: boolean;
    showCorrectAnswers?: boolean;
    allowReview?: boolean;
}

export interface SubmitAnswerDto {
    questionId: string;
    answerData?: unknown;
    answerText?: string;
    codeSubmitted?: string;
}
