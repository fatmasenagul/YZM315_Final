/**
 * Kiosk Mode Tests
 * 
 * Kiosk modu güvenlik özellikleri için birim testleri
 */

import { KioskModeManager, DEFAULT_KIOSK_CONFIG, KioskModeConfig } from '../main/security/kioskMode';

// Mock Electron modules
jest.mock('electron', () => ({
    globalShortcut: {
        register: jest.fn().mockReturnValue(true),
        unregister: jest.fn(),
        isRegistered: jest.fn().mockReturnValue(false),
    },
    app: {
        quit: jest.fn(),
    },
    BrowserWindow: jest.fn(),
}));

describe('KioskModeManager', () => {
    let kioskManager: KioskModeManager;

    beforeEach(() => {
        jest.clearAllMocks();
        kioskManager = new KioskModeManager();
    });

    describe('Initialization', () => {
        it('should create instance with default config', () => {
            expect(kioskManager).toBeDefined();
            expect(kioskManager.getConfig()).toEqual(DEFAULT_KIOSK_CONFIG);
        });

        it('should create instance with custom config', () => {
            const customConfig: Partial<KioskModeConfig> = {
                enableFullscreen: false,
                blockPrintScreen: false,
            };
            const customManager = new KioskModeManager(customConfig);

            expect(customManager.getConfig().enableFullscreen).toBe(false);
            expect(customManager.getConfig().blockPrintScreen).toBe(false);
            expect(customManager.getConfig().blockDevTools).toBe(true); // default
        });

        it('should not be active initially', () => {
            expect(kioskManager.isKioskActive()).toBe(false);
        });
    });

    describe('Blocked Shortcuts', () => {
        it('should return list of blocked shortcuts', () => {
            const shortcuts = kioskManager.getBlockedShortcuts();

            expect(Array.isArray(shortcuts)).toBe(true);
            expect(shortcuts.length).toBeGreaterThan(0);
            expect(shortcuts).toContain('Alt+Tab');
            expect(shortcuts).toContain('Alt+F4');
            expect(shortcuts).toContain('PrintScreen');
        });

        it('should include critical shortcuts in block list', () => {
            const shortcuts = kioskManager.getBlockedShortcuts();

            // Critical security shortcuts
            expect(shortcuts).toContain('Ctrl+Shift+I'); // DevTools
            expect(shortcuts).toContain('F12'); // DevTools
            expect(shortcuts).toContain('Alt+Escape');
        });
    });

    describe('Activation/Deactivation', () => {
        it('should handle activation without window gracefully', () => {
            // Should not throw when no window provided
            expect(() => kioskManager.activate(null as any)).not.toThrow();
        });

        it('should prevent double activation', () => {
            const mockWindow = createMockBrowserWindow();

            kioskManager.activate(mockWindow);
            expect(kioskManager.isKioskActive()).toBe(true);

            // Second activation should log warning but not error
            kioskManager.activate(mockWindow);
            expect(kioskManager.isKioskActive()).toBe(true);
        });

        it('should deactivate properly', () => {
            const mockWindow = createMockBrowserWindow();

            kioskManager.activate(mockWindow);
            expect(kioskManager.isKioskActive()).toBe(true);

            kioskManager.deactivate();
            expect(kioskManager.isKioskActive()).toBe(false);
        });

        it('should handle deactivation when not active', () => {
            expect(kioskManager.isKioskActive()).toBe(false);

            // Should not throw
            expect(() => kioskManager.deactivate()).not.toThrow();
            expect(kioskManager.isKioskActive()).toBe(false);
        });
    });

    describe('Fullscreen Mode', () => {
        it('should set fullscreen when enabled', () => {
            const mockWindow = createMockBrowserWindow();

            kioskManager.activate(mockWindow);

            expect(mockWindow.setKiosk).toHaveBeenCalledWith(true);
            expect(mockWindow.setFullScreen).toHaveBeenCalledWith(true);
        });

        it('should set window properties for security', () => {
            const mockWindow = createMockBrowserWindow();

            kioskManager.activate(mockWindow);

            expect(mockWindow.setResizable).toHaveBeenCalledWith(false);
            expect(mockWindow.setMinimizable).toHaveBeenCalledWith(false);
            expect(mockWindow.setMaximizable).toHaveBeenCalledWith(false);
            expect(mockWindow.setAlwaysOnTop).toHaveBeenCalled();
        });

        it('should restore window on deactivation', () => {
            const mockWindow = createMockBrowserWindow();

            kioskManager.activate(mockWindow);
            kioskManager.deactivate();

            expect(mockWindow.setFullScreen).toHaveBeenCalledWith(false);
            expect(mockWindow.setKiosk).toHaveBeenCalledWith(false);
        });
    });

    describe('DevTools Blocking', () => {
        it('should block DevTools when enabled', () => {
            const mockWindow = createMockBrowserWindow();

            kioskManager.activate(mockWindow);

            expect(mockWindow.webContents.on).toHaveBeenCalledWith(
                'devtools-opened',
                expect.any(Function)
            );
        });

        it('should not block DevTools when disabled', () => {
            const customManager = new KioskModeManager({ blockDevTools: false });
            const mockWindow = createMockBrowserWindow();

            customManager.activate(mockWindow);

            // Should not add devtools-opened listener
            const calls = (mockWindow.webContents.on as jest.Mock).mock.calls;
            const devtoolsCall = calls.find((c) => c[0] === 'devtools-opened');
            expect(devtoolsCall).toBeUndefined();
        });
    });

    describe('Right Click Blocking', () => {
        it('should block right click when enabled', () => {
            const mockWindow = createMockBrowserWindow();

            kioskManager.activate(mockWindow);

            expect(mockWindow.webContents.on).toHaveBeenCalledWith(
                'context-menu',
                expect.any(Function)
            );
        });
    });

    describe('Admin Exit Key', () => {
        it('should register admin exit key', () => {
            const { globalShortcut } = require('electron');
            const mockWindow = createMockBrowserWindow();

            kioskManager.activate(mockWindow);

            expect(globalShortcut.register).toHaveBeenCalledWith(
                'CommandOrControl+Shift+Q',
                expect.any(Function)
            );
        });

        it('should use custom exit key when provided', () => {
            const { globalShortcut } = require('electron');
            const customManager = new KioskModeManager({
                allowExitKey: 'Ctrl+Alt+X',
            });
            const mockWindow = createMockBrowserWindow();

            customManager.activate(mockWindow);

            expect(globalShortcut.register).toHaveBeenCalledWith(
                'Ctrl+Alt+X',
                expect.any(Function)
            );
        });
    });

    describe('Configuration', () => {
        it('should return immutable config copy', () => {
            const config = kioskManager.getConfig();
            config.enableFullscreen = false;

            // Original should not be affected
            expect(kioskManager.getConfig().enableFullscreen).toBe(true);
        });
    });
});

// Helper function to create mock BrowserWindow
function createMockBrowserWindow(): any {
    return {
        setKiosk: jest.fn(),
        setFullScreen: jest.fn(),
        setResizable: jest.fn(),
        setMinimizable: jest.fn(),
        setMaximizable: jest.fn(),
        setAlwaysOnTop: jest.fn(),
        isDestroyed: jest.fn().mockReturnValue(false),
        on: jest.fn(),
        webContents: {
            on: jest.fn(),
            closeDevTools: jest.fn(),
        },
    };
}
