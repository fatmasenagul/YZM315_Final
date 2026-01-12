import React, { useRef } from 'react';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet, StatusBar } from 'react-native';
import { WebView } from 'react-native-webview';

// LAN IP: Web uygulamasının çalıştığı adres
const WEB_URL = 'http://10.243.124.35:80';

export default function App() {
    const webViewRef = useRef<WebView>(null);

    return (
        <SafeAreaProvider>
            <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
                <StatusBar barStyle="dark-content" />
                <WebView
                    ref={webViewRef}
                    source={{ uri: WEB_URL }}
                    style={styles.webview}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                    startInLoadingState={true}
                    scalesPageToFit={true}
                    // Kamera ve medya izinleri (Optik okuyucu için önemli)
                    allowsInlineMediaPlayback={true}
                    mediaPlaybackRequiresUserAction={false}
                    originWhitelist={['*']}
                    onPermissionRequest={(event: any) => {
                        // Kamera izni istendiğinde otomatik onayla (Android için)
                        event.grant();
                    }}
                />
            </SafeAreaView>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    webview: {
        flex: 1,
    },
});
