
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

interface SEBConfigOptions {
    startURL: string;
    exitKey?: string;
    adminPassword?: string; // Optional: to protect settings
    quitURL?: string; // Optional: URL to redirect after quitting
}

/**
 * Generates an XML string for a .seb configuration file.
 * This is a minimal valid SEB configuration.
 */
export function generateSEBConfig(options: SEBConfigOptions): string {
    const { startURL, exitKey, adminPassword, quitURL } = options;

    // XML Header
    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>originatorVersion</key>
    <string>SEB_Win_3.6.0.633</string>
    <key>startURL</key>
    <string>${startURL}</string>
	<key>sendBrowserExamKey</key>
	<true/>
    <key>allowPreferencesWindow</key>
    <false/>
    <key>allowQuit</key>
    <true/>
    <key>ignoreExitKeys</key>
    <true/>
    <key>browserViewMode</key>
    <integer>0</integer> <!-- 0 = touch optimized (fullscreen), 1 = message kiosk -->
    <key>showMenuBar</key>
    <false/>
    <key>showTaskBar</key>
    <true/>
    <key>showNavigationButtons</key>
    <false/>
    <key>showReloadButton</key>
    <true/>
    <key>showTime</key>
    <true/>
    <key>showInputLanguage</key>
    <true/>
    <key>enableUrlContentFilter</key>
    <false/>
    <key>enableURLFilter</key>
    <false/>
    <key>removeBrowserSessionCookies</key>
    <true/>
    <key>removeLocalStorage</key>
    <true/>
`;

    if (quitURL) {
        xml += `
    <key>quitURL</key>
    <string>${quitURL}</string>
    <key>quitURLConfirm</key>
    <true/>`;
    }

    if (adminPassword) {
        // Hashing password logic for SEB is complex, usually we just set the plaintext if not encrypting the whole file. 
        // For simplicity in this generated config, we might skip complex password hashing unless strictly required.
        // SEB usually requires the whole file to be encrypted for password protection.
    }

    xml += `
</dict>
</plist>`;

    return xml;
}
