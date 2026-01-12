/**
 * Offline Sync Manager
 * 
 * Çevrimdışı kaydedilen verileri sunucu ile senkronize eder.
 * Queue-based yaklaşım ile retry logic içerir.
 */

import {
    getPendingScans,
    markScanAsSynced,
    getSyncQueue,
    clearSyncQueue,
    getCachedCourses,
    saveCourseOffline,
    saveModuleOffline,
    saveContentOffline,
    addToSyncQueue
} from './database';
import { opticalApi, courseApi, api } from './api';

export interface SyncProgress {
    total: number;
    completed: number;
    failed: number;
    currentItem: string;
    isRunning: boolean;
}

export interface SyncResult {
    success: boolean;
    syncedCount: number;
    failedCount: number;
    errors: string[];
}

type SyncProgressListener = (progress: SyncProgress) => void;

class OfflineSyncManager {
    private isRunning: boolean = false;
    private progress: SyncProgress = {
        total: 0,
        completed: 0,
        failed: 0,
        currentItem: '',
        isRunning: false,
    };
    private listeners: Set<SyncProgressListener> = new Set();
    private maxRetries: number = 3;
    private retryDelayMs: number = 1000;

    /**
     * Tüm bekleyen verileri senkronize et
     */
    async syncAll(): Promise<SyncResult> {
        if (this.isRunning) {
            console.log('⚠️ Senkronizasyon zaten devam ediyor');
            return { success: false, syncedCount: 0, failedCount: 0, errors: ['Sync already in progress'] };
        }

        this.isRunning = true;
        this.progress.isRunning = true;
        const errors: string[] = [];
        let syncedCount = 0;
        let failedCount = 0;

        try {
            // 1. Bekleyen taramaları senkronize et
            console.log('📤 Taramalar senkronize ediliyor...');
            const scanResult = await this.syncPendingScans();
            syncedCount += scanResult.synced;
            failedCount += scanResult.failed;
            errors.push(...scanResult.errors);

            // 2. Sync queue'daki işlemleri gerçekleştir
            console.log('📤 Sync queue işleniyor...');
            const queueResult = await this.processSyncQueue();
            syncedCount += queueResult.synced;
            failedCount += queueResult.failed;
            errors.push(...queueResult.errors);

            console.log(`✅ Senkronizasyon tamamlandı: ${syncedCount} başarılı, ${failedCount} başarısız`);

            return {
                success: failedCount === 0,
                syncedCount,
                failedCount,
                errors,
            };
        } catch (error) {
            const errorMsg = `Senkronizasyon hatası: ${error}`;
            console.error('❌', errorMsg);
            errors.push(errorMsg);

            return {
                success: false,
                syncedCount,
                failedCount: failedCount + 1,
                errors,
            };
        } finally {
            this.isRunning = false;
            this.progress.isRunning = false;
            this.notifyListeners();
        }
    }

    /**
     * Bekleyen taramaları sunucuya gönder
     */
    async syncPendingScans(): Promise<{ synced: number; failed: number; errors: string[] }> {
        const pendingScans = await getPendingScans();
        let synced = 0;
        let failed = 0;
        const errors: string[] = [];

        this.progress.total = pendingScans.length;
        this.progress.completed = 0;
        this.progress.failed = 0;

        for (const scan of pendingScans) {
            this.progress.currentItem = `Tarama: ${scan.id}`;
            this.notifyListeners();

            try {
                const scanResult = scan.scan_result ? JSON.parse(scan.scan_result) : null;

                if (scanResult) {
                    await this.retryOperation(async () => {
                        await opticalApi.uploadResult(scan.session_id || 'default', scanResult);
                    });

                    await markScanAsSynced(scan.id);
                    synced++;
                    console.log(`✓ Tarama senkronize edildi: ${scan.id}`);
                }

                this.progress.completed++;
            } catch (error) {
                failed++;
                this.progress.failed++;
                const errorMsg = `Tarama ${scan.id} gönderilemedi: ${error}`;
                errors.push(errorMsg);
                console.error(`✗ ${errorMsg}`);
            }

            this.notifyListeners();
        }

        return { synced, failed, errors };
    }

    /**
     * Sync queue'daki işlemleri gerçekleştir
     */
    async processSyncQueue(): Promise<{ synced: number; failed: number; errors: string[] }> {
        const queue = await getSyncQueue();
        let synced = 0;
        let failed = 0;
        const errors: string[] = [];

        for (const item of queue) {
            try {
                const payload = item.payload ? JSON.parse(item.payload) : {};

                switch (item.action) {
                    case 'upload_scan':
                        await opticalApi.uploadResult(item.entity_id, payload);
                        break;
                    case 'submit_exam':
                        await api.post(`/exams/${item.entity_id}/submit`, payload);
                        break;
                    case 'update_progress':
                        await api.put(`/courses/${item.entity_id}/progress`, payload);
                        break;
                    default:
                        console.warn(`Bilinmeyen sync action: ${item.action}`);
                }

                synced++;
            } catch (error) {
                failed++;
                errors.push(`Queue item ${item.id} başarısız: ${error}`);
            }
        }

        // Başarılı olanları temizle
        if (synced > 0 && failed === 0) {
            await clearSyncQueue();
        }

        return { synced, failed, errors };
    }

    /**
     * Sunucudan ders içeriklerini indir ve offline kaydet
     */
    async downloadCoursesForOffline(): Promise<void> {
        console.log('📥 Ders içerikleri indiriliyor...');

        try {
            const response = await courseApi.getCourses();
            const courses = (response as any).data || response;

            for (const course of courses) {
                // Dersi kaydet
                await saveCourseOffline({
                    id: course.id,
                    code: course.code,
                    title: course.title,
                    description: course.description,
                    thumbnailUrl: course.thumbnailUrl,
                    instructorName: course.instructor?.name,
                });

                // Modülleri indir
                try {
                    const modulesResponse = await courseApi.getModules(course.id);
                    const modules = (modulesResponse as any).data || modulesResponse;

                    for (const module of modules) {
                        await saveModuleOffline({
                            id: module.id,
                            courseId: course.id,
                            title: module.title,
                            description: module.description,
                            orderIndex: module.orderIndex || 0,
                        });

                        // İçerikleri kaydet
                        if (module.contents) {
                            for (const content of module.contents) {
                                await saveContentOffline({
                                    id: content.id,
                                    moduleId: module.id,
                                    title: content.title,
                                    contentType: content.type,
                                    contentData: JSON.stringify(content.data),
                                    duration: content.duration,
                                    orderIndex: content.orderIndex || 0,
                                });
                            }
                        }
                    }
                } catch (error) {
                    console.warn(`Modüller indirilemedi (${course.id}):`, error);
                }
            }

            console.log('✅ Ders içerikleri indirildi');
        } catch (error) {
            console.error('❌ Ders indirme hatası:', error);
            throw error;
        }
    }

    /**
     * Senkronizasyon durumunu izle
     */
    subscribe(listener: SyncProgressListener): () => void {
        this.listeners.add(listener);
        listener(this.progress);

        return () => {
            this.listeners.delete(listener);
        };
    }

    /**
     * Mevcut ilerlemeyi döndür
     */
    getProgress(): SyncProgress {
        return { ...this.progress };
    }

    /**
     * Senkronizasyon çalışıyor mu?
     */
    isSyncing(): boolean {
        return this.isRunning;
    }

    /**
     * Retry logic ile işlem çalıştır
     */
    private async retryOperation(operation: () => Promise<void>): Promise<void> {
        let lastError: Error | null = null;

        for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
            try {
                await operation();
                return;
            } catch (error) {
                lastError = error as Error;
                console.warn(`Deneme ${attempt}/${this.maxRetries} başarısız:`, error);

                if (attempt < this.maxRetries) {
                    await this.delay(this.retryDelayMs * attempt);
                }
            }
        }

        throw lastError;
    }

    private delay(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    private notifyListeners(): void {
        this.listeners.forEach((listener) => {
            listener(this.progress);
        });
    }
}

export const syncManager = new OfflineSyncManager();

/**
 * React Hook: Senkronizasyon durumunu izle
 */
import { useState, useEffect } from 'react';

export function useSyncProgress(): SyncProgress {
    const [progress, setProgress] = useState<SyncProgress>(syncManager.getProgress());

    useEffect(() => {
        const unsubscribe = syncManager.subscribe(setProgress);
        return unsubscribe;
    }, []);

    return progress;
}
