/**
 * Electron Main Process
 * 
 * LMS Secure Exam Browser - Ana süreç
 */

import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import { kioskMode } from './security/kioskMode';
import { processMonitor } from './security/processMonitor';
import { sebIntegration } from './security/sebIntegration';

// Singleton BrowserWindow instance
let mainWindow: BrowserWindow | null = null;

// Uygulama konfigürasyonu
const APP_CONFIG = {
    width: 1280,
    height: 800,
    examMode: true, // Sınav modu aktif mi
    apiUrl: process.env.API_URL || 'http://localhost:3000',
};

/**
 * Ana pencereyi oluşturur
 */
function createMainWindow(): BrowserWindow {
    mainWindow = new BrowserWindow({
        width: APP_CONFIG.width,
        height: APP_CONFIG.height,
        minWidth: 800,
        minHeight: 600,
        webPreferences: {
            preload: path.join(__dirname, '../renderer/preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true,
            webSecurity: true,
            allowRunningInsecureContent: false,
        },
        // Kiosk modu için pencere ayarları
        frame: !APP_CONFIG.examMode, // Sınav modunda çerçeve yok
        autoHideMenuBar: true,
        show: false, // Hazır olunca göster
    });

    // Pencere hazır olduğunda göster
    mainWindow.once('ready-to-show', () => {
        mainWindow?.show();
        console.log('📺 Ana pencere gösterildi');
    });

    // Ana sayfayı yükle
    const indexPath = path.join(__dirname, '../renderer/index.html');
    mainWindow.loadFile(indexPath);

    // Pencere kapandığında temizlik
    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    return mainWindow;
}

/**
 * Güvenlik modüllerini başlatır
 */
async function initializeSecurity(): Promise<void> {
    console.log('🔐 Güvenlik modülleri başlatılıyor...');

    if (APP_CONFIG.examMode) {
        // Kiosk modunu aktifleştir
        if (mainWindow) {
            kioskMode.activate(mainWindow);
        }

        // Process monitörü başlat
        processMonitor.start();

        // İhlal tespit edildiğinde
        processMonitor.on('violation', (violation) => {
            console.log('🚨 Güvenlik ihlali:', violation);
            mainWindow?.webContents.send('security-violation', violation);
        });
    }

    // SEB entegrasyonunu başlat
    await sebIntegration.initialize();

    console.log('✅ Güvenlik modülleri aktif');
}

/**
 * IPC handler'larını kaydeder
 */
function setupIpcHandlers(): void {
    // Güvenlik durumunu sorgula
    ipcMain.handle('get-security-status', () => {
        return {
            kioskActive: kioskMode.isKioskActive(),
            processMonitorActive: processMonitor.isMonitoring(),
            sebActive: sebIntegration.isActive(),
            clientId: sebIntegration.getClientId(),
            violations: processMonitor.getViolations(),
        };
    });

    // Sınav başlat
    ipcMain.handle('start-exam', async (_, examUrl: string) => {
        console.log('📝 Sınav başlatılıyor:', examUrl);

        if (mainWindow) {
            // Kiosk modunu aktifleştir
            kioskMode.activate(mainWindow);

            // Sınav URL'ine git
            await mainWindow.loadURL(examUrl);
        }

        return { success: true };
    });

    // Sınav bitir
    ipcMain.handle('end-exam', () => {
        console.log('📝 Sınav bitiriliyor');

        kioskMode.deactivate();

        // Ana sayfaya dön
        const indexPath = path.join(__dirname, '../renderer/index.html');
        mainWindow?.loadFile(indexPath);

        return { success: true };
    });

    // Process listesini al
    ipcMain.handle('get-running-processes', async () => {
        return processMonitor.getLastScanResults();
    });

    // SEB bilgilerini al
    ipcMain.handle('get-seb-info', () => {
        return sebIntegration.getVerificationData();
    });

    console.log('📡 IPC handler\'ları kayıtlı');
}

/**
 * Uygulama hazır olduğunda
 */
app.whenReady().then(async () => {
    console.log('🚀 LMS Secure Exam Browser başlatılıyor...');

    // Ana pencereyi oluştur
    createMainWindow();

    // IPC handler'larını kur
    setupIpcHandlers();

    // Güvenlik modüllerini başlat
    await initializeSecurity();

    // macOS için: tüm pencereler kapandığında yeniden oluştur
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createMainWindow();
        }
    });
});

/**
 * Tüm pencereler kapandığında
 */
app.on('window-all-closed', () => {
    // Temizlik
    kioskMode.deactivate();
    processMonitor.stop();

    // macOS dışında uygulamayı kapat
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

/**
 * Uygulama kapanırken
 */
app.on('before-quit', () => {
    console.log('👋 Uygulama kapatılıyor...');
    kioskMode.deactivate();
    processMonitor.stop();
});

// Güvenlik önlemleri
app.on('web-contents-created', (_, contents) => {
    // Yeni pencere açmayı engelle
    contents.setWindowOpenHandler(() => {
        return { action: 'deny' };
    });

    // Dış sitelere navigasyonu engelle (isteğe bağlı)
    contents.on('will-navigate', (event, url) => {
        const allowedDomains = ['localhost', '127.0.0.1', APP_CONFIG.apiUrl];
        const urlObj = new URL(url);

        const isAllowed = allowedDomains.some((domain) =>
            urlObj.hostname.includes(domain) || url.startsWith('file://')
        );

        if (!isAllowed && APP_CONFIG.examMode) {
            event.preventDefault();
            console.log(`🚫 Dış site engellendi: ${url}`);
        }
    });
});
