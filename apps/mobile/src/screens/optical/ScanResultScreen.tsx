import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import type { OMRResult } from '../../services/omrProcessor';

export default function ScanResultScreen() {
    const route = useRoute();
    const navigation = useNavigation();
    const { scanData } = route.params as { scanData: OMRResult };

    const getConfidenceColor = (confidence: number) => {
        if (confidence >= 0.8) return '#22c55e';
        if (confidence >= 0.6) return '#eab308';
        return '#ef4444';
    };

    const answeredCount = scanData.answers.filter(a => a.selectedOption !== null).length;
    const multipleMarksCount = scanData.answers.filter(a => a.multipleMarks).length;

    return (
        <View style={styles.container}>
            <ScrollView style={styles.scrollView}>
                <View style={styles.summaryCard}>
                    <View style={styles.summaryHeader}>
                        <Ionicons
                            name={scanData.success ? 'checkmark-circle' : 'warning'}
                            size={48}
                            color={scanData.success ? '#22c55e' : '#ef4444'}
                        />
                        <Text style={styles.summaryTitle}>
                            {scanData.success ? 'Tarama Başarılı' : 'Tarama Hatası'}
                        </Text>
                    </View>

                    <View style={styles.statsRow}>
                        <View style={styles.stat}>
                            <Text style={styles.statValue}>{answeredCount}</Text>
                            <Text style={styles.statLabel}>Yanıtlanan</Text>
                        </View>
                        <View style={styles.stat}>
                            <Text style={styles.statValue}>{scanData.answers.length - answeredCount}</Text>
                            <Text style={styles.statLabel}>Boş</Text>
                        </View>
                        <View style={styles.stat}>
                            <Text style={styles.statValue}>{multipleMarksCount}</Text>
                            <Text style={styles.statLabel}>Çoklu İşaret</Text>
                        </View>
                    </View>

                    <View style={styles.confidenceBar}>
                        <Text style={styles.confidenceLabel}>Güven Oranı</Text>
                        <View style={styles.progressBar}>
                            <View
                                style={[
                                    styles.progressFill,
                                    {
                                        width: `${scanData.confidence * 100}%`,
                                        backgroundColor: getConfidenceColor(scanData.confidence),
                                    },
                                ]}
                            />
                        </View>
                        <Text style={[styles.confidenceValue, { color: getConfidenceColor(scanData.confidence) }]}>
                            %{Math.round(scanData.confidence * 100)}
                        </Text>
                    </View>

                    <Text style={styles.processingTime}>
                        İşlem Süresi: {scanData.processingTime}ms
                    </Text>
                </View>

                <View style={styles.answersCard}>
                    <Text style={styles.sectionTitle}>Cevaplar</Text>
                    <View style={styles.answersGrid}>
                        {scanData.answers.slice(0, 50).map((answer) => (
                            <View
                                key={answer.questionNumber}
                                style={[
                                    styles.answerItem,
                                    answer.multipleMarks && styles.answerMultiple,
                                    !answer.selectedOption && styles.answerEmpty,
                                ]}
                            >
                                <Text style={styles.questionNumber}>{answer.questionNumber}</Text>
                                <Text style={styles.answerValue}>
                                    {answer.selectedOption || '-'}
                                </Text>
                            </View>
                        ))}
                    </View>
                    {scanData.answers.length > 50 && (
                        <Text style={styles.moreText}>
                            +{scanData.answers.length - 50} soru daha
                        </Text>
                    )}
                </View>

                {scanData.errors.length > 0 && (
                    <View style={styles.errorsCard}>
                        <Text style={styles.sectionTitle}>Uyarılar</Text>
                        {scanData.errors.map((error, index) => (
                            <View key={index} style={styles.errorItem}>
                                <Ionicons name="warning" size={16} color="#f59e0b" />
                                <Text style={styles.errorText}>{error}</Text>
                            </View>
                        ))}
                    </View>
                )}
            </ScrollView>

            <View style={styles.actions}>
                <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={() => navigation.goBack()}
                >
                    <Ionicons name="camera" size={20} color="#4f46e5" />
                    <Text style={styles.secondaryButtonText}>Yeni Tarama</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.primaryButton}>
                    <Ionicons name="cloud-upload" size={20} color="#fff" />
                    <Text style={styles.primaryButtonText}>Kaydet</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f3f4f6',
    },
    scrollView: {
        flex: 1,
        padding: 16,
    },
    summaryCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
    },
    summaryHeader: {
        alignItems: 'center',
        marginBottom: 20,
    },
    summaryTitle: {
        fontSize: 20,
        fontWeight: '600',
        marginTop: 10,
        color: '#111827',
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 20,
    },
    stat: {
        alignItems: 'center',
    },
    statValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#111827',
    },
    statLabel: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 4,
    },
    confidenceBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    confidenceLabel: {
        fontSize: 14,
        color: '#6b7280',
        width: 80,
    },
    progressBar: {
        flex: 1,
        height: 8,
        backgroundColor: '#e5e7eb',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 4,
    },
    confidenceValue: {
        fontSize: 14,
        fontWeight: '600',
        width: 40,
        textAlign: 'right',
    },
    processingTime: {
        fontSize: 12,
        color: '#9ca3af',
        textAlign: 'center',
        marginTop: 15,
    },
    answersCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
        marginBottom: 15,
    },
    answersGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    answerItem: {
        width: 48,
        height: 48,
        borderRadius: 8,
        backgroundColor: '#f3f4f6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    answerMultiple: {
        backgroundColor: '#fef3c7',
        borderWidth: 1,
        borderColor: '#f59e0b',
    },
    answerEmpty: {
        backgroundColor: '#fee2e2',
    },
    questionNumber: {
        fontSize: 10,
        color: '#6b7280',
    },
    answerValue: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
    },
    moreText: {
        textAlign: 'center',
        color: '#6b7280',
        marginTop: 15,
    },
    errorsCard: {
        backgroundColor: '#fffbeb',
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
    },
    errorItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 8,
    },
    errorText: {
        fontSize: 14,
        color: '#92400e',
        flex: 1,
    },
    actions: {
        flexDirection: 'row',
        padding: 16,
        gap: 12,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#e5e7eb',
    },
    secondaryButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 14,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#4f46e5',
    },
    secondaryButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#4f46e5',
    },
    primaryButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: '#4f46e5',
    },
    primaryButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
});
