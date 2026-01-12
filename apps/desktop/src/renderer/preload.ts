/**
 * Preload Script
 * 
 * Main ve Renderer arasında güvenli köprü sağlar
 */

import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods to renderer
contextBridge.exposeInMainWorld('electronAPI', {
    // Güvenlik durumunu al
    getSecurityStatus: () => ipcRenderer.invoke('get-security-status'),

    // Sınav işlemleri
    startExam: (examUrl: string) => ipcRenderer.invoke('start-exam', examUrl),
    endExam: () => ipcRenderer.invoke('end-exam'),

    // Process bilgileri
    getRunningProcesses: () => ipcRenderer.invoke('get-running-processes'),

    // SEB bilgileri
    getSebInfo: () => ipcRenderer.invoke('get-seb-info'),

    // Event listener'lar
    onSecurityViolation: (callback: (violation: any) => void) => {
        ipcRenderer.on('security-violation', (_, violation) => callback(violation));
    },

    // Platform bilgisi
    platform: process.platform,
});

// TypeScript tip tanımları
declare global {
    interface Window {
        electronAPI: {
            getSecurityStatus: () => Promise<{
                kioskActive: boolean;
                processMonitorActive: boolean;
                sebActive: boolean;
                clientId: string;
                violations: any[];
            }>;
            startExam: (examUrl: string) => Promise<{ success: boolean }>;
            endExam: () => Promise<{ success: boolean }>;
            getRunningProcesses: () => Promise<any[]>;
            getSebInfo: () => Promise<{
                isValid: boolean;
                clientId: string;
                fingerprint: string;
                timestamp: number;
                errors: string[];
            }>;
            onSecurityViolation: (callback: (violation: any) => void) => void;
            platform: string;
        };
    }
}
