/**
 * ScannerCamera.tsx
 * 
 * Gerçek zamanlı frame işleme için kamera bileşeni.
 * react-native-vision-camera v3+ kullanır.
 * 
 * Entegrasyon:
 * - Frame Processor: 60 FPS (Native/Worklet)
 * - Belge Algılama: ~5 FPS (JS Thread via runOnJS)
 * - Algoritma: documentDetector.ts
 */

/**
 * ScannerCamera.tsx
 * 
 * Gerçek zamanlı frame işleme için kamera bileşeni.
 * react-native-vision-camera v3+ kullanır.
 * 
 * NOT: Expo Go uyumluluğu için Vision Camera geçici olarak devre dışı bırakıldı.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Point } from '../services/documentDetector';
import { Ionicons } from '@expo/vector-icons';

// import {
//     Camera,
//     useCameraDevice,
//     useCameraPermission,
//     useFrameProcessor,
//     useCameraFormat,
//     Frame,
// } from 'react-native-vision-camera';
// import { useResizePlugin } from 'vision-camera-resize-plugin';
// import Reanimated, { ... } from 'react-native-reanimated';
// import Svg, { ... } from 'react-native-svg';

export interface ScannerCameraProps {
    onCornersDetected?: (corners: Point[] | null) => void;
    onCapture?: (imagePath: string) => void;
    autoCapture?: boolean;
    autoCaptureDelay?: number;
    showOverlay?: boolean;
    flashMode?: 'off' | 'on' | 'auto';
}

export default function ScannerCamera(props: ScannerCameraProps) {
    return (
        <View style={styles.container}>
            <Ionicons name="camera-off-outline" size={64} color="#6b7280" />
            <Text style={styles.text}>Kamera özelliği Expo Go'da desteklenmemektedir.</Text>
            <Text style={styles.subText}>Lütfen 'Development Build' kullanın veya cihazınızda derleyin.</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
    text: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
        marginTop: 20,
        textAlign: 'center',
    },
    subText: {
        color: '#9ca3af',
        fontSize: 14,
        marginTop: 10,
        textAlign: 'center',
    },
});
