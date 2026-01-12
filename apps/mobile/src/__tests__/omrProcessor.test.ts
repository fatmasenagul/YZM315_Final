/**
 * OMR Processor Tests
 * 
 * Optik Okuyucu modülü için birim testleri
 */

import { OMRProcessor, convertToJSON, DEFAULT_TEMPLATE } from '../services/omrProcessor';

describe('OMRProcessor', () => {
    let processor: OMRProcessor;

    beforeEach(() => {
        processor = new OMRProcessor();
    });

    describe('Initialization', () => {
        it('should create processor with default template', () => {
            expect(processor).toBeDefined();
        });

        it('should create processor with custom template', () => {
            const customTemplate = {
                ...DEFAULT_TEMPLATE,
                rows: 50,
                cols: 4,
                optionLabels: ['A', 'B', 'C', 'D'],
            };
            const customProcessor = new OMRProcessor(customTemplate);
            expect(customProcessor).toBeDefined();
        });
    });

    describe('Image Processing Pipeline', () => {
        it('should process image and return OMRResult', async () => {
            const result = await processor.processImage('/mock/path/to/image.jpg');

            expect(result).toHaveProperty('success');
            expect(result).toHaveProperty('answers');
            expect(result).toHaveProperty('confidence');
            expect(result).toHaveProperty('processingTime');
            expect(result).toHaveProperty('errors');
        });

        it('should return error when form corners cannot be detected', async () => {
            // Mock scenario where corners are not found
            const result = await processor.processImage('/invalid/image.jpg');

            // Result should have error handling
            expect(Array.isArray(result.errors)).toBe(true);
        });
    });

    describe('Answer Analysis', () => {
        it('should identify single marked bubble correctly', () => {
            // Simulated bubble data with one filled option
            const bubbleData = [[0.1, 0.8, 0.1, 0.05, 0.1]]; // B is marked

            // Access private method through reflection for testing
            const answers = (processor as any).analyzeAnswers(bubbleData);

            expect(answers[0].selectedOption).toBe('B');
            expect(answers[0].multipleMarks).toBe(false);
        });

        it('should detect multiple marks', () => {
            // Simulated bubble data with multiple filled options
            const bubbleData = [[0.7, 0.6, 0.1, 0.05, 0.1]]; // A and B are marked

            const answers = (processor as any).analyzeAnswers(bubbleData);

            expect(answers[0].multipleMarks).toBe(true);
        });

        it('should handle empty answer (no marks)', () => {
            // Simulated bubble data with no filled options
            const bubbleData = [[0.1, 0.1, 0.1, 0.1, 0.1]];

            const answers = (processor as any).analyzeAnswers(bubbleData);

            expect(answers[0].selectedOption).toBeNull();
        });
    });

    describe('Confidence Calculation', () => {
        it('should calculate overall confidence correctly', () => {
            const answers = [
                { questionNumber: 1, selectedOption: 'A', confidence: 0.9, multipleMarks: false },
                { questionNumber: 2, selectedOption: 'B', confidence: 0.8, multipleMarks: false },
                { questionNumber: 3, selectedOption: null, confidence: 0, multipleMarks: false },
            ];

            const confidence = (processor as any).calculateOverallConfidence(answers);

            // Only valid answers (1 and 2) should be counted: (0.9 + 0.8) / 2 = 0.85
            expect(confidence).toBeCloseTo(0.85, 2);
        });

        it('should return 0 confidence when no answers', () => {
            const answers: any[] = [];

            const confidence = (processor as any).calculateOverallConfidence(answers);

            expect(confidence).toBe(0);
        });
    });
});

describe('convertToJSON', () => {
    it('should convert OMRResult to JSON string', () => {
        const result = {
            success: true,
            formId: 'F001',
            studentId: 'S12345',
            answers: [
                { questionNumber: 1, selectedOption: 'A', confidence: 0.95, multipleMarks: false },
                { questionNumber: 2, selectedOption: 'C', confidence: 0.88, multipleMarks: false },
            ],
            confidence: 0.915,
            processingTime: 1250,
            errors: [],
        };

        const jsonString = convertToJSON(result);
        const parsed = JSON.parse(jsonString);

        expect(parsed.success).toBe(true);
        expect(parsed.formId).toBe('F001');
        expect(parsed.studentId).toBe('S12345');
        expect(parsed.answers).toHaveLength(2);
        expect(parsed.answers[0]).toEqual({ q: 1, a: 'A', c: 95, m: false });
        expect(parsed.meta.confidence).toBe(92); // 0.915 * 100 rounded
        expect(parsed.meta.processingTime).toBe(1250);
    });

    it('should handle null answers in JSON conversion', () => {
        const result = {
            success: true,
            answers: [
                { questionNumber: 1, selectedOption: null, confidence: 0, multipleMarks: false },
            ],
            confidence: 0,
            processingTime: 500,
            errors: [],
        };

        const jsonString = convertToJSON(result);
        const parsed = JSON.parse(jsonString);

        expect(parsed.answers[0].a).toBeNull();
    });
});

describe('Image Processing Utilities', () => {
    let processor: OMRProcessor;

    beforeEach(() => {
        processor = new OMRProcessor();
    });

    it('should apply Gaussian blur kernel correctly', () => {
        const testImage = [
            [100, 100, 100],
            [100, 200, 100],
            [100, 100, 100],
        ];

        const blurred = (processor as any).applyGaussianBlur(testImage);

        // Center pixel should be smoothed
        expect(blurred[1][1]).toBeLessThan(200);
    });

    it('should detect edges using Sobel operator', () => {
        const testImage = [
            [0, 0, 0, 255, 255, 255],
            [0, 0, 0, 255, 255, 255],
            [0, 0, 0, 255, 255, 255],
        ];

        const edges = (processor as any).applySobelEdgeDetection(testImage);

        // Edge should be detected at the transition
        expect(edges[1][2]).toBeGreaterThan(0);
    });

    it('should calculate bubble fill ratio', () => {
        // Create a test image with a filled circle
        const size = 30;
        const testImage: number[][] = [];
        for (let y = 0; y < size; y++) {
            testImage[y] = [];
            for (let x = 0; x < size; x++) {
                // Create a dark circle in the center
                const dist = Math.sqrt((x - 15) ** 2 + (y - 15) ** 2);
                testImage[y][x] = dist < 10 ? 0 : 255; // Dark inside, white outside
            }
        }

        const fillRatio = (processor as any).calculateBubbleFillRatio(testImage, 15, 15, 10);

        // Should have high fill ratio for a filled bubble
        expect(fillRatio).toBeGreaterThan(0.7);
    });
});
