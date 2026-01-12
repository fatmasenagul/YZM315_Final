export enum OpticalScanStatus {
    PENDING = 'pending',
    PROCESSING = 'processing',
    COMPLETED = 'completed',
    FAILED = 'failed',
    NEEDS_REVIEW = 'needs_review',
}

export interface FormLayoutConfig {
    studentNumberPosition: {
        x: number;
        y: number;
        width: number;
        height: number;
        digitCount: number;
    };
    questionsGrid: {
        startX: number;
        startY: number;
        columnWidth: number;
        rowHeight: number;
        optionWidth: number;
        questionsPerColumn: number;
    };
    markers: {
        topLeft: { x: number; y: number };
        topRight: { x: number; y: number };
        bottomLeft: { x: number; y: number };
        bottomRight: { x: number; y: number };
    };
}

export interface OpticalFormTemplate {
    id: string;
    name: string;
    description?: string;
    questionCount: number;
    optionsPerQuestion: number;
    layoutConfig: FormLayoutConfig;
    templateImageUrl?: string;
    sampleFilledUrl?: string;
    createdBy: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface AnswerKeyItem {
    questionNumber: number;
    correctOption: string;
    points: number;
}

export interface OpticalScanSession {
    id: string;
    examId?: string;
    templateId: string;
    createdBy: string;
    name: string;
    description?: string;
    answerKey: AnswerKeyItem[];
    totalScans: number;
    successfulScans: number;
    failedScans: number;
    status: OpticalScanStatus;
    startedAt?: Date;
    completedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

export interface ProcessedAnswer {
    questionNumber: number;
    markedOption?: string;
    confidence: number;
    isMultipleMarked: boolean;
    isBlank: boolean;
    isCorrect?: boolean;
}

export interface RawScanOutput {
    imageId: string;
    processedAt: string;
    studentNumber?: string;
    studentNumberConfidence?: number;
    answers: {
        questionNumber: number;
        detectedMarks: {
            option: string;
            confidence: number;
            position: { x: number; y: number; width: number; height: number };
        }[];
    }[];
    quality: {
        brightness: number;
        contrast: number;
        skewAngle: number;
        overallScore: number;
    };
    warnings: string[];
}

export interface OpticalScanResult {
    id: string;
    sessionId: string;
    studentId?: string;
    studentNumber?: string;
    matchedConfidence?: number;
    scanImageUrl?: string;
    rawJsonOutput: RawScanOutput;
    processedAnswers?: ProcessedAnswer[];
    correctCount?: number;
    wrongCount?: number;
    blankCount?: number;
    score?: number;
    percentage?: number;
    status: OpticalScanStatus;
    needsManualReview: boolean;
    reviewNotes?: string;
    reviewedBy?: string;
    reviewedAt?: Date;
    scannedAt: Date;
    createdAt: Date;
    updatedAt: Date;
}

export enum OpticalIssueType {
    UNREADABLE = 'unreadable',
    MULTIPLE_MARKS = 'multiple_marks',
    STUDENT_NOT_FOUND = 'student_not_found',
    LOW_CONFIDENCE = 'low_confidence',
    SKEWED_IMAGE = 'skewed_image',
    POOR_QUALITY = 'poor_quality',
}

export interface OpticalScanIssue {
    id: string;
    resultId: string;
    issueType: OpticalIssueType;
    questionNumber?: number;
    description?: string;
    confidenceScore?: number;
    suggestedValue?: string;
    resolved: boolean;
    resolvedBy?: string;
    resolvedAt?: Date;
    resolutionNotes?: string;
    createdAt: Date;
}

export interface CreateTemplateDto {
    name: string;
    description?: string;
    questionCount: number;
    optionsPerQuestion: number;
    layoutConfig: FormLayoutConfig;
}

export interface CreateScanSessionDto {
    examId?: string;
    templateId: string;
    name: string;
    description?: string;
    answerKey: AnswerKeyItem[];
}

export interface ProcessScanResultDto {
    sessionId: string;
    scanImageUrl: string;
    rawJsonOutput: RawScanOutput;
}

export interface ResolveIssueDto {
    resolvedValue?: string;
    resolutionNotes?: string;
}
