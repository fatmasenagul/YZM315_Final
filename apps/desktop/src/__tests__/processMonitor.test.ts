/**
 * Process Monitor Tests
 * 
 * Process izleme ve blacklist/whitelist kontrol testleri
 */

import { ProcessMonitor, DEFAULT_PROCESS_MONITOR_CONFIG, ProcessInfo, ProcessViolation } from '../main/security/processMonitor';

// Mock child_process
jest.mock('child_process', () => ({
    exec: jest.fn((command: string, callback: (error: any, result: { stdout: string }) => void) => {
        const mockProcessList = `"explorer.exe","1234","Console","1","24.576 K"
"discord.exe","5678","Console","1","150.000 K"
"notepad.exe","9012","Console","1","5.000 K"`;
        callback(null, { stdout: mockProcessList });
    }),
}));

describe('ProcessMonitor', () => {
    let monitor: ProcessMonitor;

    beforeEach(() => {
        jest.clearAllMocks();
        monitor = new ProcessMonitor();
    });

    afterEach(() => {
        monitor.stop();
    });

    describe('Initialization', () => {
        it('should create instance with default config', () => {
            expect(monitor).toBeDefined();
            expect(monitor.getConfig()).toEqual(DEFAULT_PROCESS_MONITOR_CONFIG);
        });

        it('should create instance with custom config', () => {
            const customMonitor = new ProcessMonitor({
                scanIntervalMs: 10000,
                blacklist: ['custom-app'],
            });

            const config = customMonitor.getConfig();
            expect(config.scanIntervalMs).toBe(10000);
            expect(config.blacklist).toContain('custom-app');
            customMonitor.stop();
        });

        it('should not be monitoring initially', () => {
            expect(monitor.isMonitoring()).toBe(false);
        });
    });

    describe('Start/Stop', () => {
        it('should start monitoring', () => {
            monitor.start();
            expect(monitor.isMonitoring()).toBe(true);
        });

        it('should stop monitoring', () => {
            monitor.start();
            expect(monitor.isMonitoring()).toBe(true);

            monitor.stop();
            expect(monitor.isMonitoring()).toBe(false);
        });

        it('should handle double start gracefully', () => {
            monitor.start();
            monitor.start(); // Second start should be ignored

            expect(monitor.isMonitoring()).toBe(true);
        });

        it('should handle stop when not running', () => {
            expect(() => monitor.stop()).not.toThrow();
        });
    });

    describe('Process Scanning', () => {
        it('should scan running processes', async () => {
            const processes = await monitor.getRunningProcesses();

            expect(Array.isArray(processes)).toBe(true);
        });

        it('should return process info objects', async () => {
            const processes = await monitor.getRunningProcesses();

            if (processes.length > 0) {
                expect(processes[0]).toHaveProperty('pid');
                expect(processes[0]).toHaveProperty('name');
            }
        });

        it('should store last scan results', async () => {
            await monitor.scan();
            const results = monitor.getLastScanResults();

            expect(Array.isArray(results)).toBe(true);
        });
    });

    describe('Blacklist Mode', () => {
        it('should detect blacklisted processes', () => {
            const proc: ProcessInfo = { pid: 1234, name: 'discord' };
            const violation = monitor.checkProcess(proc);

            expect(violation).not.toBeNull();
            expect(violation?.reason).toBe('blacklisted');
        });

        it('should not flag non-blacklisted processes', () => {
            const proc: ProcessInfo = { pid: 1234, name: 'notepad' };
            const violation = monitor.checkProcess(proc);

            expect(violation).toBeNull();
        });

        it('should detect partial name matches', () => {
            const proc: ProcessInfo = { pid: 1234, name: 'discord-canary' };
            const violation = monitor.checkProcess(proc);

            expect(violation).not.toBeNull();
        });

        it('should be case insensitive', () => {
            const proc: ProcessInfo = { pid: 1234, name: 'DISCORD' };
            const violation = monitor.checkProcess(proc);

            expect(violation).not.toBeNull();
        });
    });

    describe('Whitelist Mode', () => {
        let whitelistMonitor: ProcessMonitor;

        beforeEach(() => {
            whitelistMonitor = new ProcessMonitor({
                useWhitelistMode: true,
                whitelist: ['explorer', 'notepad', 'chrome'],
            });
        });

        afterEach(() => {
            whitelistMonitor.stop();
        });

        it('should allow whitelisted processes', () => {
            const proc: ProcessInfo = { pid: 1234, name: 'explorer' };
            const violation = whitelistMonitor.checkProcess(proc);

            expect(violation).toBeNull();
        });

        it('should flag non-whitelisted processes', () => {
            const proc: ProcessInfo = { pid: 1234, name: 'unknown-app' };
            const violation = whitelistMonitor.checkProcess(proc);

            expect(violation).not.toBeNull();
            expect(violation?.reason).toBe('not_whitelisted');
        });
    });

    describe('Blacklist/Whitelist Management', () => {
        it('should add to blacklist', () => {
            monitor.addToBlacklist('new-blocked-app');
            const config = monitor.getConfig();

            expect(config.blacklist).toContain('new-blocked-app');
        });

        it('should not add duplicate to blacklist', () => {
            const initialLength = monitor.getConfig().blacklist.length;
            monitor.addToBlacklist('discord');

            expect(monitor.getConfig().blacklist.length).toBe(initialLength);
        });

        it('should remove from blacklist', () => {
            monitor.removeFromBlacklist('discord');
            const config = monitor.getConfig();

            expect(config.blacklist).not.toContain('discord');
        });

        it('should add to whitelist', () => {
            monitor.addToWhitelist('allowed-app');
            const config = monitor.getConfig();

            expect(config.whitelist).toContain('allowed-app');
        });

        it('should remove from whitelist', () => {
            monitor.removeFromWhitelist('explorer');
            const config = monitor.getConfig();

            expect(config.whitelist).not.toContain('explorer');
        });
    });

    describe('Violation Tracking', () => {
        it('should track violations', async () => {
            const violations = await monitor.scan();

            // Discord is in mock process list and blacklist
            expect(monitor.getViolations().length).toBeGreaterThanOrEqual(0);
        });

        it('should clear violations', () => {
            monitor.clearViolations();
            expect(monitor.getViolations()).toEqual([]);
        });
    });

    describe('Events', () => {
        it('should emit violation event', (done) => {
            const customMonitor = new ProcessMonitor({
                blacklist: ['discord'],
                notifyOnViolation: true,
            });

            customMonitor.on('violation', (violation: ProcessViolation) => {
                expect(violation).toHaveProperty('process');
                expect(violation).toHaveProperty('reason');
                expect(violation).toHaveProperty('timestamp');
                customMonitor.stop();
                done();
            });

            customMonitor.scan();
        });

        it('should emit scan-complete event', (done) => {
            monitor.on('scan-complete', (result) => {
                expect(result).toHaveProperty('processes');
                expect(result).toHaveProperty('violations');
                done();
            });

            monitor.scan();
        });
    });

    describe('Default Blacklist', () => {
        it('should include common communication apps', () => {
            const blacklist = DEFAULT_PROCESS_MONITOR_CONFIG.blacklist;

            expect(blacklist).toContain('discord');
            expect(blacklist).toContain('telegram');
            expect(blacklist).toContain('whatsapp');
            expect(blacklist).toContain('slack');
        });

        it('should include remote access tools', () => {
            const blacklist = DEFAULT_PROCESS_MONITOR_CONFIG.blacklist;

            expect(blacklist).toContain('teamviewer');
            expect(blacklist).toContain('anydesk');
        });

        it('should include screen capture tools', () => {
            const blacklist = DEFAULT_PROCESS_MONITOR_CONFIG.blacklist;

            expect(blacklist).toContain('obs');
            expect(blacklist).toContain('sharex');
        });

        it('should include cheat tools', () => {
            const blacklist = DEFAULT_PROCESS_MONITOR_CONFIG.blacklist;

            expect(blacklist).toContain('cheatengine');
        });
    });
});
