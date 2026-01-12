/**
 * Kiosk Mode Security Module
 * 
 * Bu modül güvenli sınav ortamı için kiosk modu özelliklerini sağlar:
 * - Tam ekran modu
 * - Tuş engellemeleri (Alt-Tab, Alt-F4, PrintScreen, Windows tuşu)
 * - DevTools erişim engeli
 */

import { BrowserWindow, globalShortcut, app } from 'electron';

export interface KioskModeConfig {
    enableFullscreen: boolean;
    blockKeyboardShortcuts: boolean;
    blockPrintScreen: boolean;
    blockDevTools: boolean;
    blockRightClick: boolean;
    allowExitKey?: string; // Admin çıkış tuşu (örn: 'Ctrl+Shift+Q')
}

export const DEFAULT_KIOSK_CONFIG: KioskModeConfig = {
    enableFullscreen: true,
    blockKeyboardShortcuts: true,
    blockPrintScreen: true,
    blockDevTools: true,
    blockRightClick: true,
    allowExitKey: 'CommandOrControl+Shift+Q',
};

// Engellenecek tuş kombinasyonları
const BLOCKED_SHORTCUTS = [
    'Alt+Tab',
    'Alt+F4',
    'Alt+Escape',
    'Ctrl+Alt+Delete',
    'Super', // Windows tuşu
    'Meta',  // macOS Command tuşu (tek başına)
    'Ctrl+Shift+I', // DevTools
    'Ctrl+Shift+J', // DevTools Console
    'F12', // DevTools
    'Ctrl+R', // Refresh
    'Ctrl+Shift+R', // Hard Refresh
    'Ctrl+W', // Close tab
    'Ctrl+Q', // Quit (macOS)
];

// PrintScreen tuşları
const PRINT_SCREEN_SHORTCUTS = [
    'PrintScreen',
    'Alt+PrintScreen',
    'Ctrl+PrintScreen',
    'Super+PrintScreen', // Windows + PrintScreen
];

export class KioskModeManager {
    private window: BrowserWindow | null = null;
    private config: KioskModeConfig;
    private isActive: boolean = false;
    private registeredShortcuts: string[] = [];

    constructor(config: Partial<KioskModeConfig> = {}) {
        this.config = { ...DEFAULT_KIOSK_CONFIG, ...config };
    }

    /**
     * Kiosk modunu aktif hale getirir
     */
    activate(window: BrowserWindow): void {
        if (this.isActive) {
            console.log('⚠️ Kiosk modu zaten aktif');
            return;
        }

        this.window = window;
        this.isActive = true;

        console.log('🔒 Kiosk modu aktifleştiriliyor...');

        if (this.config.enableFullscreen) {
            this.enableFullscreen();
        }

        if (this.config.blockKeyboardShortcuts) {
            this.registerKeyboardBlocks();
        }

        if (this.config.blockPrintScreen) {
            this.blockPrintScreen();
        }

        if (this.config.blockDevTools) {
            this.blockDevTools();
        }

        if (this.config.blockRightClick) {
            this.blockRightClick();
        }

        if (this.config.allowExitKey) {
            this.registerExitKey();
        }

        console.log('✅ Kiosk modu aktif');
    }

    /**
     * Kiosk modunu deaktif eder
     */
    deactivate(): void {
        if (!this.isActive) {
            return;
        }

        console.log('🔓 Kiosk modu kapatılıyor...');

        // Tüm kayıtlı kısayolları kaldır
        this.registeredShortcuts.forEach((shortcut) => {
            try {
                globalShortcut.unregister(shortcut);
            } catch (error) {
                // Ignore unregister errors
            }
        });
        this.registeredShortcuts = [];

        // Tam ekrandan çık
        if (this.window && !this.window.isDestroyed()) {
            this.window.setFullScreen(false);
            this.window.setKiosk(false);
        }

        this.isActive = false;
        this.window = null;

        console.log('✅ Kiosk modu kapatıldı');
    }

    /**
     * Tam ekran modunu aktif eder
     */
    private enableFullscreen(): void {
        if (!this.window) return;

        // Kiosk modu (daha güvenli)
        this.window.setKiosk(true);
        this.window.setFullScreen(true);

        // Pencere boyutlandırmayı engelle
        this.window.setResizable(false);
        this.window.setMinimizable(false);
        this.window.setMaximizable(false);

        // Always on top
        this.window.setAlwaysOnTop(true, 'screen-saver');

        // Pencere kapatma event'ini engelle
        this.window.on('close', (event) => {
            if (this.isActive) {
                event.preventDefault();
                console.log('⚠️ Pencere kapatma engellendi');
            }
        });

        console.log('📺 Tam ekran modu aktif');
    }

    /**
     * Klavye kısayollarını engeller
     */
    private registerKeyboardBlocks(): void {
        BLOCKED_SHORTCUTS.forEach((shortcut) => {
            try {
                const registered = globalShortcut.register(shortcut, () => {
                    console.log(`🚫 Engellendi: ${shortcut}`);
                });
                if (registered) {
                    this.registeredShortcuts.push(shortcut);
                }
            } catch (error) {
                // Bazı kısayollar sistem tarafından engellenebilir
                console.log(`⚠️ Kaydedilemedi: ${shortcut}`);
            }
        });

        console.log(`⌨️ ${this.registeredShortcuts.length} klavye kısayolu engellendi`);
    }

    /**
     * PrintScreen tuşunu engeller
     */
    private blockPrintScreen(): void {
        PRINT_SCREEN_SHORTCUTS.forEach((shortcut) => {
            try {
                const registered = globalShortcut.register(shortcut, () => {
                    console.log('📸 PrintScreen engellendi');
                });
                if (registered) {
                    this.registeredShortcuts.push(shortcut);
                }
            } catch (error) {
                // Ignore
            }
        });

        console.log('📸 Ekran görüntüsü engellendi');
    }

    /**
     * DevTools erişimini engeller
     */
    private blockDevTools(): void {
        if (!this.window) return;

        // DevTools açılmasını engelle
        this.window.webContents.on('devtools-opened', () => {
            if (this.isActive) {
                this.window?.webContents.closeDevTools();
                console.log('🔧 DevTools kapatıldı');
            }
        });

        console.log('🔧 DevTools engellendi');
    }

    /**
     * Sağ tık menüsünü engeller
     */
    private blockRightClick(): void {
        if (!this.window) return;

        this.window.webContents.on('context-menu', (event) => {
            if (this.isActive) {
                event.preventDefault();
                console.log('🖱️ Sağ tık engellendi');
            }
        });

        console.log('🖱️ Sağ tık engellendi');
    }

    /**
     * Admin çıkış tuşunu kaydeder
     */
    private registerExitKey(): void {
        if (!this.config.allowExitKey) return;

        try {
            const registered = globalShortcut.register(this.config.allowExitKey, () => {
                console.log('🔑 Admin çıkış tuşu kullanıldı');
                this.deactivate();
                app.quit();
            });

            if (registered) {
                this.registeredShortcuts.push(this.config.allowExitKey);
                console.log(`🔑 Admin çıkış tuşu kaydedildi: ${this.config.allowExitKey}`);
            }
        } catch (error) {
            console.error('Admin çıkış tuşu kaydedilemedi:', error);
        }
    }

    /**
     * Kiosk modunun aktif olup olmadığını döndürür
     */
    isKioskActive(): boolean {
        return this.isActive;
    }

    /**
     * Mevcut konfigürasyonu döndürür
     */
    getConfig(): KioskModeConfig {
        return { ...this.config };
    }

    /**
     * Engellenen kısayol listesini döndürür
     */
    getBlockedShortcuts(): string[] {
        return [...BLOCKED_SHORTCUTS, ...PRINT_SCREEN_SHORTCUTS];
    }
}

// Singleton instance
export const kioskMode = new KioskModeManager();
