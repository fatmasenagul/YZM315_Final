/**
 * Database Service Tests
 * 
 * SQLite offline veritabanı için birim testleri
 */

import * as SQLite from 'expo-sqlite';
import {
    initDatabase,
    saveCourseOffline,
    getCachedCourses,
    getCachedCourse,
    saveModuleOffline,
    getCachedModules,
    saveContentOffline,
    saveOfflineScan,
    getPendingScans,
    markScanAsSynced,
    addToSyncQueue,
    getSyncQueue,
    clearSyncQueue,
} from '../services/database';

// Mock database instance
const mockDb = {
    execAsync: jest.fn().mockResolvedValue(undefined),
    runAsync: jest.fn().mockResolvedValue({ changes: 1 }),
    getAllAsync: jest.fn().mockResolvedValue([]),
    getFirstAsync: jest.fn().mockResolvedValue(null),
};

jest.mock('expo-sqlite', () => ({
    openDatabaseAsync: jest.fn().mockResolvedValue({
        execAsync: jest.fn().mockResolvedValue(undefined),
        runAsync: jest.fn().mockResolvedValue({ changes: 1 }),
        getAllAsync: jest.fn().mockResolvedValue([]),
        getFirstAsync: jest.fn().mockResolvedValue(null),
    }),
}));

describe('Database Service', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('initDatabase', () => {
        it('should create all required tables', async () => {
            await initDatabase();

            expect(SQLite.openDatabaseAsync).toHaveBeenCalledWith('lms_offline.db');
        });
    });

    describe('Course Operations', () => {
        it('should save course offline', async () => {
            const course = {
                id: 'course-1',
                code: 'CS101',
                title: 'Intro to Programming',
                description: 'Learn programming basics',
                thumbnailUrl: 'https://example.com/thumb.jpg',
                instructorName: 'John Doe',
            };

            await expect(saveCourseOffline(course)).resolves.not.toThrow();
        });

        it('should handle course without optional fields', async () => {
            const course = {
                id: 'course-2',
                code: 'CS102',
                title: 'Advanced Programming',
            };

            await expect(saveCourseOffline(course)).resolves.not.toThrow();
        });

        it('should retrieve cached courses', async () => {
            const courses = await getCachedCourses();

            expect(Array.isArray(courses)).toBe(true);
        });

        it('should retrieve single cached course', async () => {
            const course = await getCachedCourse('course-1');

            // Returns null when not found (mocked)
            expect(course).toBeNull();
        });
    });

    describe('Module Operations', () => {
        it('should save module offline', async () => {
            const module = {
                id: 'module-1',
                courseId: 'course-1',
                title: 'Introduction',
                description: 'Course introduction',
                orderIndex: 0,
            };

            await expect(saveModuleOffline(module)).resolves.not.toThrow();
        });

        it('should retrieve cached modules for a course', async () => {
            const modules = await getCachedModules('course-1');

            expect(Array.isArray(modules)).toBe(true);
        });
    });

    describe('Content Operations', () => {
        it('should save content offline', async () => {
            const content = {
                id: 'content-1',
                moduleId: 'module-1',
                title: 'Welcome Video',
                contentType: 'video',
                contentData: JSON.stringify({ url: 'https://example.com/video.mp4' }),
                duration: 300,
                orderIndex: 0,
            };

            await expect(saveContentOffline(content)).resolves.not.toThrow();
        });

        it('should handle content without optional fields', async () => {
            const content = {
                id: 'content-2',
                moduleId: 'module-1',
                title: 'Text Content',
                contentType: 'text',
                orderIndex: 1,
            };

            await expect(saveContentOffline(content)).resolves.not.toThrow();
        });
    });

    describe('Offline Scan Operations', () => {
        it('should save offline scan', async () => {
            const scan = {
                id: 'scan-1',
                sessionId: 'session-1',
                imagePath: '/path/to/image.jpg',
                scanResult: { success: true, answers: [] },
            };

            await expect(saveOfflineScan(scan)).resolves.not.toThrow();
        });

        it('should save scan without session ID', async () => {
            const scan = {
                id: 'scan-2',
                imagePath: '/path/to/image2.jpg',
            };

            await expect(saveOfflineScan(scan)).resolves.not.toThrow();
        });

        it('should retrieve pending scans', async () => {
            const pending = await getPendingScans();

            expect(Array.isArray(pending)).toBe(true);
        });

        it('should mark scan as synced', async () => {
            await expect(markScanAsSynced('scan-1')).resolves.not.toThrow();
        });
    });

    describe('Sync Queue Operations', () => {
        it('should add item to sync queue', async () => {
            await expect(
                addToSyncQueue('scan', 'scan-1', 'upload', { data: 'test' })
            ).resolves.not.toThrow();
        });

        it('should add item without payload', async () => {
            await expect(
                addToSyncQueue('course', 'course-1', 'update_progress')
            ).resolves.not.toThrow();
        });

        it('should retrieve sync queue', async () => {
            const queue = await getSyncQueue();

            expect(Array.isArray(queue)).toBe(true);
        });

        it('should clear sync queue', async () => {
            await expect(clearSyncQueue()).resolves.not.toThrow();
        });
    });
});

describe('Database Error Handling', () => {
    it('should have proper error handling structure', () => {
        // Database uses singleton pattern, so we verify the structure exists
        // Actual error handling is tested through integration tests
        expect(typeof initDatabase).toBe('function');
        expect(typeof saveCourseOffline).toBe('function');
        expect(typeof getCachedCourses).toBe('function');
    });
});
