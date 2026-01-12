import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
    if (!db) {
        db = await SQLite.openDatabaseAsync('lms_offline.db');
    }
    return db;
}

export async function initDatabase(): Promise<void> {
    const database = await getDatabase();

    await database.execAsync(`
        CREATE TABLE IF NOT EXISTS courses (
            id TEXT PRIMARY KEY,
            code TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            thumbnail_url TEXT,
            instructor_name TEXT,
            progress REAL DEFAULT 0,
            is_enrolled INTEGER DEFAULT 0,
            synced_at TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS course_modules (
            id TEXT PRIMARY KEY,
            course_id TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            order_index INTEGER DEFAULT 0,
            FOREIGN KEY (course_id) REFERENCES courses(id)
        );

        CREATE TABLE IF NOT EXISTS course_contents (
            id TEXT PRIMARY KEY,
            module_id TEXT NOT NULL,
            title TEXT NOT NULL,
            content_type TEXT NOT NULL,
            content_data TEXT,
            duration INTEGER,
            order_index INTEGER DEFAULT 0,
            is_completed INTEGER DEFAULT 0,
            FOREIGN KEY (module_id) REFERENCES course_modules(id)
        );

        CREATE TABLE IF NOT EXISTS offline_scans (
            id TEXT PRIMARY KEY,
            session_id TEXT,
            image_path TEXT NOT NULL,
            scan_result TEXT,
            status TEXT DEFAULT 'pending',
            synced INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS sync_queue (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            entity_type TEXT NOT NULL,
            entity_id TEXT NOT NULL,
            action TEXT NOT NULL,
            payload TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
    `);
}

export async function saveCourseOffline(course: {
    id: string;
    code: string;
    title: string;
    description?: string;
    thumbnailUrl?: string;
    instructorName?: string;
}): Promise<void> {
    const database = await getDatabase();
    await database.runAsync(
        `INSERT OR REPLACE INTO courses (id, code, title, description, thumbnail_url, instructor_name, synced_at)
         VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`,
        [course.id, course.code, course.title, course.description || null, course.thumbnailUrl || null, course.instructorName || null]
    );
}

export async function getCachedCourses(): Promise<any[]> {
    const database = await getDatabase();
    return await database.getAllAsync('SELECT * FROM courses ORDER BY title');
}

export async function getCachedCourse(courseId: string): Promise<any> {
    const database = await getDatabase();
    return await database.getFirstAsync('SELECT * FROM courses WHERE id = ?', [courseId]);
}

export async function saveModuleOffline(module: {
    id: string;
    courseId: string;
    title: string;
    description?: string;
    orderIndex: number;
}): Promise<void> {
    const database = await getDatabase();
    await database.runAsync(
        `INSERT OR REPLACE INTO course_modules (id, course_id, title, description, order_index)
         VALUES (?, ?, ?, ?, ?)`,
        [module.id, module.courseId, module.title, module.description || null, module.orderIndex]
    );
}

export async function getCachedModules(courseId: string): Promise<any[]> {
    const database = await getDatabase();
    return await database.getAllAsync(
        'SELECT * FROM course_modules WHERE course_id = ? ORDER BY order_index',
        [courseId]
    );
}

export async function saveContentOffline(content: {
    id: string;
    moduleId: string;
    title: string;
    contentType: string;
    contentData?: string;
    duration?: number;
    orderIndex: number;
}): Promise<void> {
    const database = await getDatabase();
    await database.runAsync(
        `INSERT OR REPLACE INTO course_contents (id, module_id, title, content_type, content_data, duration, order_index)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [content.id, content.moduleId, content.title, content.contentType, content.contentData || null, content.duration || null, content.orderIndex]
    );
}

export async function saveOfflineScan(scan: {
    id: string;
    sessionId?: string;
    imagePath: string;
    scanResult?: object;
}): Promise<void> {
    const database = await getDatabase();
    await database.runAsync(
        `INSERT INTO offline_scans (id, session_id, image_path, scan_result, status)
         VALUES (?, ?, ?, ?, 'pending')`,
        [scan.id, scan.sessionId || null, scan.imagePath, scan.scanResult ? JSON.stringify(scan.scanResult) : null]
    );
}

export async function getPendingScans(): Promise<any[]> {
    const database = await getDatabase();
    return await database.getAllAsync(
        'SELECT * FROM offline_scans WHERE synced = 0 ORDER BY created_at'
    );
}

export async function markScanAsSynced(scanId: string): Promise<void> {
    const database = await getDatabase();
    await database.runAsync(
        'UPDATE offline_scans SET synced = 1 WHERE id = ?',
        [scanId]
    );
}

export async function addToSyncQueue(entityType: string, entityId: string, action: string, payload?: object): Promise<void> {
    const database = await getDatabase();
    await database.runAsync(
        `INSERT INTO sync_queue (entity_type, entity_id, action, payload)
         VALUES (?, ?, ?, ?)`,
        [entityType, entityId, action, payload ? JSON.stringify(payload) : null]
    );
}

export async function getSyncQueue(): Promise<any[]> {
    const database = await getDatabase();
    return await database.getAllAsync('SELECT * FROM sync_queue ORDER BY created_at');
}

export async function clearSyncQueue(): Promise<void> {
    const database = await getDatabase();
    await database.runAsync('DELETE FROM sync_queue');
}

export { getDatabase as db };
