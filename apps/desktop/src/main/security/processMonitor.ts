/**
 * Process Monitor Security Module
 * 
 * Bu modül arka planda çalışan uygulamaları izler ve
 * yasaklı uygulamaları tespit eder:
 * - Blacklist kontrol
 * - Whitelist kontrol
 * - Periyodik tarama
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import { EventEmitter } from 'events';

const execAsync = promisify(exec);

export interface ProcessInfo {
    pid: number;
    name: string;
    path?: string;
}

export interface ProcessMonitorConfig {
    scanIntervalMs: number;
    blacklist: string[];
    whitelist: string[];
    useWhitelistMode: boolean; // true: sadece whitelist'e izin ver, false: sadece blacklist'i engelle
    autoKillBlacklistedProcesses: boolean;
    notifyOnViolation: boolean;
}

export const DEFAULT_PROCESS_MONITOR_CONFIG: ProcessMonitorConfig = {
    scanIntervalMs: 5000, // 5 saniye
    blacklist: [
        // Yasaklı uygulamalar
        'discord',
        'telegram',
        'whatsapp',
        'slack',
        'skype',
        'zoom',
        'teams',
        'teamviewer',
        'anydesk',
        'parsec',
        'obs',
        'snagit',
        'camtasia',
        'screenrec',
        'sharex',
        'lightshot',
        'greenshot',
        'snipping',
        'voicemeeter',
        'cheatengine',
        'artmoney',
    ],
    whitelist: [
        // İzin verilen uygulamalar
        'explorer',
        'dwm',
        'csrss',
        'svchost',
        'system',
        'wininit',
        'services',
        'lsass',
        'audiodg',
        'fontdrvhost',
        'chrome',
        'msedge',
        'firefox',
    ],
    useWhitelistMode: false,
    autoKillBlacklistedProcesses: false,
    notifyOnViolation: true,
};

export interface ProcessViolation {
    process: ProcessInfo;
    reason: 'blacklisted' | 'not_whitelisted';
    timestamp: Date;
}

export class ProcessMonitor extends EventEmitter {
    private config: ProcessMonitorConfig;
    private isRunning: boolean = false;
    private scanInterval: NodeJS.Timeout | null = null;
    private violations: ProcessViolation[] = [];
    private lastScanResults: ProcessInfo[] = [];

    constructor(config: Partial<ProcessMonitorConfig> = {}) {
        super();
        this.config = { ...DEFAULT_PROCESS_MONITOR_CONFIG, ...config };
    }

    /**
     * Process izlemeyi başlatır
     */
    start(): void {
        if (this.isRunning) {
            console.log('⚠️ Process monitor zaten çalışıyor');
            return;
        }

        this.isRunning = true;
        console.log('🔍 Process monitor başlatıldı');

        // İlk taramayı hemen yap
        this.scan();

        // Periyodik tarama başlat
        this.scanInterval = setInterval(() => {
            this.scan();
        }, this.config.scanIntervalMs);
    }

    /**
     * Process izlemeyi durdurur
     */
    stop(): void {
        if (!this.isRunning) {
            return;
        }

        if (this.scanInterval) {
            clearInterval(this.scanInterval);
            this.scanInterval = null;
        }

        this.isRunning = false;
        console.log('🔍 Process monitor durduruldu');
    }

    /**
     * Tek seferlik tarama yapar
     */
    async scan(): Promise<ProcessViolation[]> {
        try {
            const processes = await this.getRunningProcesses();
            this.lastScanResults = processes;

            const newViolations: ProcessViolation[] = [];

            for (const proc of processes) {
                const violation = this.checkProcess(proc);
                if (violation) {
                    newViolations.push(violation);
                    this.violations.push(violation);

                    if (this.config.notifyOnViolation) {
                        this.emit('violation', violation);
                        console.log(`🚨 Yasaklı uygulama tespit edildi: ${proc.name} (${violation.reason})`);
                    }

                    if (this.config.autoKillBlacklistedProcesses) {
                        await this.killProcess(proc.pid);
                    }
                }
            }

            this.emit('scan-complete', { processes, violations: newViolations });
            return newViolations;
        } catch (error) {
            console.error('Process tarama hatası:', error);
            this.emit('error', error);
            return [];
        }
    }

    /**
     * Çalışan process'leri listeler
     */
    async getRunningProcesses(): Promise<ProcessInfo[]> {
        const platform = process.platform;

        try {
            if (platform === 'win32') {
                return await this.getWindowsProcesses();
            } else if (platform === 'darwin') {
                return await this.getMacProcesses();
            } else {
                return await this.getLinuxProcesses();
            }
        } catch (error) {
            console.error('Process listesi alınamadı:', error);
            return [];
        }
    }

    /**
     * Windows process listesi
     */
    private async getWindowsProcesses(): Promise<ProcessInfo[]> {
        try {
            const { stdout } = await execAsync('tasklist /FO CSV /NH');
            const lines = stdout.trim().split('\n');
            const processes: ProcessInfo[] = [];

            for (const line of lines) {
                const parts = line.split('","');
                if (parts.length >= 2) {
                    const name = parts[0].replace(/"/g, '').toLowerCase();
                    const pid = parseInt(parts[1].replace(/"/g, ''), 10);
                    if (!isNaN(pid)) {
                        processes.push({ pid, name: name.replace('.exe', '') });
                    }
                }
            }

            return processes;
        } catch (error) {
            return [];
        }
    }

    /**
     * macOS process listesi
     */
    private async getMacProcesses(): Promise<ProcessInfo[]> {
        try {
            const { stdout } = await execAsync('ps -eo pid,comm');
            const lines = stdout.trim().split('\n').slice(1);
            const processes: ProcessInfo[] = [];

            for (const line of lines) {
                const parts = line.trim().split(/\s+/);
                if (parts.length >= 2) {
                    const pid = parseInt(parts[0], 10);
                    const name = parts.slice(1).join(' ').toLowerCase();
                    if (!isNaN(pid)) {
                        processes.push({ pid, name });
                    }
                }
            }

            return processes;
        } catch (error) {
            return [];
        }
    }

    /**
     * Linux process listesi
     */
    private async getLinuxProcesses(): Promise<ProcessInfo[]> {
        return this.getMacProcesses(); // Aynı komut çalışır
    }

    /**
     * Tek bir process'i kontrol eder
     */
    checkProcess(proc: ProcessInfo): ProcessViolation | null {
        const procName = proc.name.toLowerCase();

        if (this.config.useWhitelistMode) {
            // Whitelist modu: sadece izin verilenler çalışabilir
            const isWhitelisted = this.config.whitelist.some((allowed) =>
                procName.includes(allowed.toLowerCase())
            );

            if (!isWhitelisted) {
                return {
                    process: proc,
                    reason: 'not_whitelisted',
                    timestamp: new Date(),
                };
            }
        } else {
            // Blacklist modu: yasaklılar engellensin
            const isBlacklisted = this.config.blacklist.some((blocked) =>
                procName.includes(blocked.toLowerCase())
            );

            if (isBlacklisted) {
                return {
                    process: proc,
                    reason: 'blacklisted',
                    timestamp: new Date(),
                };
            }
        }

        return null;
    }

    /**
     * Bir process'i sonlandırır
     */
    async killProcess(pid: number): Promise<boolean> {
        try {
            const platform = process.platform;
            const command = platform === 'win32' ? `taskkill /PID ${pid} /F` : `kill -9 ${pid}`;
            await execAsync(command);
            console.log(`💀 Process sonlandırıldı: PID ${pid}`);
            return true;
        } catch (error) {
            console.error(`Process sonlandırılamadı: PID ${pid}`, error);
            return false;
        }
    }

    /**
     * Blacklist'e uygulama ekler
     */
    addToBlacklist(processName: string): void {
        if (!this.config.blacklist.includes(processName.toLowerCase())) {
            this.config.blacklist.push(processName.toLowerCase());
        }
    }

    /**
     * Whitelist'e uygulama ekler
     */
    addToWhitelist(processName: string): void {
        if (!this.config.whitelist.includes(processName.toLowerCase())) {
            this.config.whitelist.push(processName.toLowerCase());
        }
    }

    /**
     * Blacklist'ten uygulama kaldırır
     */
    removeFromBlacklist(processName: string): void {
        this.config.blacklist = this.config.blacklist.filter(
            (p) => p.toLowerCase() !== processName.toLowerCase()
        );
    }

    /**
     * Whitelist'ten uygulama kaldırır
     */
    removeFromWhitelist(processName: string): void {
        this.config.whitelist = this.config.whitelist.filter(
            (p) => p.toLowerCase() !== processName.toLowerCase()
        );
    }

    /**
     * Tüm ihlalleri döndürür
     */
    getViolations(): ProcessViolation[] {
        return [...this.violations];
    }

    /**
     * İhlal geçmişini temizler
     */
    clearViolations(): void {
        this.violations = [];
    }

    /**
     * Monitor çalışıyor mu
     */
    isMonitoring(): boolean {
        return this.isRunning;
    }

    /**
     * Son tarama sonuçlarını döndürür
     */
    getLastScanResults(): ProcessInfo[] {
        return [...this.lastScanResults];
    }

    /**
     * Mevcut konfigürasyonu döndürür
     */
    getConfig(): ProcessMonitorConfig {
        return { ...this.config };
    }
}

// Singleton instance
export const processMonitor = new ProcessMonitor();
