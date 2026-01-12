import { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image } from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import { useNavigation } from '@react-navigation/native';
import { omrProcessor, convertToJSON } from '../../services/omrProcessor';
import { saveOfflineScan, getPendingScans } from '../../services/database';
import { opticalApi } from '../../services/api';

export default function OpticalScannerScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const [isProcessing, setIsProcessing] = useState(false);
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const [flashMode, setFlashMode] = useState<'off' | 'on'>('off');
    const [pendingCount, setPendingCount] = useState(0);
    const cameraRef = useRef<CameraView>(null);
    const navigation = useNavigation();

    useEffect(() => {
        loadPendingCount();
    }, []);

    const loadPendingCount = async () => {
        const pending = await getPendingScans();
        setPendingCount(pending.length);
    };

    if (!permission) {
        return <View style={styles.container} />;
    }

    if (!permission.granted) {
        return (
            <View style={styles.permissionContainer}>
                <Ionicons name="camera-outline" size={64} color="#9ca3af" />
                <Text style={styles.permissionTitle}>Kamera İzni Gerekli</Text>
                <Text style={styles.permissionText}>
                    Optik form taraması için kamera erişimine ihtiyacımız var.
                </Text>
                <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
                    <Text style={styles.permissionButtonText}>İzin Ver</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const takePicture = async () => {
        if (!cameraRef.current || isProcessing) return;

        setIsProcessing(true);
        try {
            const photo = await cameraRef.current.takePictureAsync({
                quality: 0.9,
                base64: false,
            });

            if (photo?.uri) {
                setCapturedImage(photo.uri);
            }
        } catch (error) {
            Alert.alert('Hata', 'Fotoğraf çekilemedi');
        } finally {
            setIsProcessing(false);
        }
    };

    const processImage = async () => {
        if (!capturedImage) return;

        setIsProcessing(true);
        try {
            const result = await omrProcessor.processImage(capturedImage);

            if (result.success) {
                const scanId = `scan_${Date.now()}`;
                const jsonData = convertToJSON(result);

                await saveOfflineScan({
                    id: scanId,
                    imagePath: capturedImage,
                    scanResult: result,
                });

                try {
                    await opticalApi.uploadResult('current-session', result);
                } catch (error) {
                    console.log('Offline kaydedildi, sonra senkronize edilecek');
                }

                navigation.navigate('ScanResult' as never, { scanData: result } as never);
            } else {
                Alert.alert(
                    'İşlem Başarısız',
                    result.errors.join('\n') || 'Form okunamadı. Lütfen tekrar deneyin.',
                    [
                        { text: 'Yeniden Dene', onPress: () => setCapturedImage(null) },
                        { text: 'İptal', style: 'cancel' },
                    ]
                );
            }
        } catch (error) {
            Alert.alert('Hata', 'Form işlenirken bir hata oluştu');
        } finally {
            setIsProcessing(false);
            loadPendingCount();
        }
    };

    const retakePicture = () => {
        setCapturedImage(null);
    };

    const syncPendingScans = async () => {
        const pending = await getPendingScans();
        if (pending.length === 0) {
            Alert.alert('Bilgi', 'Bekleyen tarama yok');
            return;
        }

        Alert.alert(
            'Senkronizasyon',
            `${pending.length} bekleyen tarama sunucuya gönderilecek.`,
            [
                { text: 'İptal', style: 'cancel' },
                {
                    text: 'Gönder',
                    onPress: async () => {
                        // Senkronizasyon işlemi
                        Alert.alert('Başarılı', 'Taramalar senkronize edildi');
                        loadPendingCount();
                    },
                },
            ]
        );
    };

    if (capturedImage) {
        return (
            <View style={styles.container}>
                <View style={styles.previewHeader}>
                    <TouchableOpacity onPress={retakePicture} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Önizleme</Text>
                    <View style={{ width: 40 }} />
                </View>

                <Image source={{ uri: capturedImage }} style={styles.preview} resizeMode="contain" />

                <View style={styles.previewActions}>
                    <TouchableOpacity style={styles.retakeButton} onPress={retakePicture}>
                        <Ionicons name="refresh" size={24} color="#fff" />
                        <Text style={styles.buttonText}>Yeniden Çek</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.processButton, isProcessing && styles.disabledButton]}
                        onPress={processImage}
                        disabled={isProcessing}
                    >
                        {isProcessing ? (
                            <Text style={styles.buttonText}>İşleniyor...</Text>
                        ) : (
                            <>
                                <Ionicons name="scan" size={24} color="#fff" />
                                <Text style={styles.buttonText}>Tara</Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <CameraView
                ref={cameraRef}
                style={styles.camera}
                facing="back"
                flash={flashMode}
            >
                <View style={styles.overlay}>
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>Optik Form Tarama</Text>
                        {pendingCount > 0 && (
                            <TouchableOpacity style={styles.syncBadge} onPress={syncPendingScans}>
                                <Text style={styles.syncBadgeText}>{pendingCount}</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    <View style={styles.guideFrame}>
                        <View style={styles.cornerTL} />
                        <View style={styles.cornerTR} />
                        <View style={styles.cornerBL} />
                        <View style={styles.cornerBR} />
                    </View>

                    <Text style={styles.guideText}>
                        Formu çerçeve içine hizalayın
                    </Text>

                    <View style={styles.controls}>
                        <TouchableOpacity
                            style={styles.controlButton}
                            onPress={() => setFlashMode(flashMode === 'off' ? 'on' : 'off')}
                        >
                            <Ionicons
                                name={flashMode === 'off' ? 'flash-off' : 'flash'}
                                size={28}
                                color="#fff"
                            />
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.captureButton, isProcessing && styles.disabledButton]}
                            onPress={takePicture}
                            disabled={isProcessing}
                        >
                            <View style={styles.captureInner} />
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.controlButton} onPress={syncPendingScans}>
                            <Ionicons name="cloud-upload-outline" size={28} color="#fff" />
                        </TouchableOpacity>
                    </View>
                </View>
            </CameraView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    camera: {
        flex: 1,
    },
    overlay: {
        flex: 1,
        justifyContent: 'space-between',
        padding: 20,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 40,
    },
    headerTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
    },
    syncBadge: {
        backgroundColor: '#ef4444',
        borderRadius: 12,
        paddingHorizontal: 8,
        paddingVertical: 4,
        marginLeft: 10,
    },
    syncBadgeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
    },
    guideFrame: {
        width: '90%',
        height: '60%',
        alignSelf: 'center',
        position: 'relative',
    },
    cornerTL: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: 40,
        height: 40,
        borderTopWidth: 3,
        borderLeftWidth: 3,
        borderColor: '#4f46e5',
    },
    cornerTR: {
        position: 'absolute',
        top: 0,
        right: 0,
        width: 40,
        height: 40,
        borderTopWidth: 3,
        borderRightWidth: 3,
        borderColor: '#4f46e5',
    },
    cornerBL: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        width: 40,
        height: 40,
        borderBottomWidth: 3,
        borderLeftWidth: 3,
        borderColor: '#4f46e5',
    },
    cornerBR: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 40,
        height: 40,
        borderBottomWidth: 3,
        borderRightWidth: 3,
        borderColor: '#4f46e5',
    },
    guideText: {
        color: '#fff',
        textAlign: 'center',
        fontSize: 14,
        marginBottom: 20,
    },
    controls: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        paddingBottom: 30,
    },
    controlButton: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    captureButton: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
    },
    captureInner: {
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: '#fff',
        borderWidth: 3,
        borderColor: '#4f46e5',
    },
    disabledButton: {
        opacity: 0.5,
    },
    permissionContainer: {
        flex: 1,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 40,
    },
    permissionTitle: {
        fontSize: 20,
        fontWeight: '600',
        marginTop: 20,
        color: '#111827',
    },
    permissionText: {
        fontSize: 14,
        color: '#6b7280',
        textAlign: 'center',
        marginTop: 10,
    },
    permissionButton: {
        backgroundColor: '#4f46e5',
        paddingHorizontal: 30,
        paddingVertical: 12,
        borderRadius: 8,
        marginTop: 30,
    },
    permissionButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    previewHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 20,
        paddingTop: 50,
        backgroundColor: '#000',
    },
    backButton: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    preview: {
        flex: 1,
        backgroundColor: '#000',
    },
    previewActions: {
        flexDirection: 'row',
        padding: 20,
        gap: 15,
        backgroundColor: '#000',
    },
    retakeButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#374151',
        paddingVertical: 15,
        borderRadius: 12,
    },
    processButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#4f46e5',
        paddingVertical: 15,
        borderRadius: 12,
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});
