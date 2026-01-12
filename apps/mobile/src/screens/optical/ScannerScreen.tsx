import React, { useCallback, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, StatusBar, SafeAreaView, Alert, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ScannerCamera from '../../components/ScannerCamera';
import { Point } from '../../services/documentDetector';
import { omrProcessor } from '../../services/omrProcessor';

/**
 * ScannerScreen
 * 
 * Tam ekran kamera önizlemesi ve optik form tarama ekranı.
 * ScannerCamera bileşenini kullanır.
 */
export default function ScannerScreen() {
    const navigation = useNavigation<any>();
    const [isProcessing, setIsProcessing] = useState(false);
    const [lastDetectedCorners, setLastDetectedCorners] = useState<Point[] | null>(null);

    const handleCornersDetected = useCallback((corners: Point[] | null) => {
        setLastDetectedCorners(corners);
    }, []);

    const handleCapture = useCallback(async (imagePath: string) => {
        setIsProcessing(true);
        try {
            const result = await omrProcessor.processImage(imagePath);

            if (result.success) {
                navigation.navigate('ScanResult', { scanData: result });
            } else {
                Alert.alert('Hata', 'Form okunamadı veya eşleşme bulunamadı.');
            }
        } catch (error) {
            console.error(error);
            Alert.alert('Hata', 'İşlem sırasında bir hata oluştu');
        } finally {
            setIsProcessing(false);
        }
    }, [navigation]);

    const handleClose = useCallback(() => {
        navigation.goBack();
    }, [navigation]);

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

            {/* Kamera Bileşeni */}
            <ScannerCamera
                onCornersDetected={handleCornersDetected}
                onCapture={handleCapture}
                autoCapture={true}
                showOverlay={!isProcessing}
                flashMode="off"
            />

            {isProcessing && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color="#fff" />
                </View>
            )}

            {/* Üst Kontroller (Kapatma butonu vb.) */}
            <SafeAreaView style={styles.topOverlay} pointerEvents="box-none">
                <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
                    <Ionicons name="close" size={28} color="#fff" />
                </TouchableOpacity>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    topOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        padding: 16,
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.7)',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10,
    },
    closeButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(0,0,0,0.5)',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
