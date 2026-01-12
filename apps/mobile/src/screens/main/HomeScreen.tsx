import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useState, useCallback } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/authStore';

export default function HomeScreen() {
    const [refreshing, setRefreshing] = useState(false);
    const user = useAuthStore((state) => state.user);
    const navigation = useNavigation();

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        setTimeout(() => setRefreshing(false), 1000);
    }, []);

    const stats = [
        { label: 'Kayıtlı Ders', value: '5', icon: 'book', color: '#4f46e5' },
        { label: 'Tamamlanan', value: '12', icon: 'checkmark-circle', color: '#22c55e' },
        { label: 'Bekleyen Sınav', value: '2', icon: 'clipboard', color: '#f59e0b' },
    ];

    const quickActions = [
        { label: 'Form Tara', icon: 'scan', screen: 'ScannerTab', color: '#4f46e5' },
        { label: 'Derslerim', icon: 'book', screen: 'CoursesTab', color: '#22c55e' },
        { label: 'Sınavlar', icon: 'clipboard', screen: 'ExamsTab', color: '#f59e0b' },
    ];

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
            <View style={styles.header}>
                <View>
                    <Text style={styles.greeting}>Merhaba,</Text>
                    <Text style={styles.userName}>
                        {user?.firstName || 'Kullanıcı'} {user?.lastName || ''}
                    </Text>
                </View>
                <TouchableOpacity style={styles.notificationButton}>
                    <Ionicons name="notifications-outline" size={24} color="#111827" />
                    <View style={styles.notificationBadge} />
                </TouchableOpacity>
            </View>

            <View style={styles.statsContainer}>
                {stats.map((stat, index) => (
                    <View key={index} style={styles.statCard}>
                        <Ionicons name={stat.icon as any} size={24} color={stat.color} />
                        <Text style={styles.statValue}>{stat.value}</Text>
                        <Text style={styles.statLabel}>{stat.label}</Text>
                    </View>
                ))}
            </View>

            <Text style={styles.sectionTitle}>Hızlı İşlemler</Text>
            <View style={styles.quickActionsContainer}>
                {quickActions.map((action, index) => (
                    <TouchableOpacity
                        key={index}
                        style={styles.quickAction}
                        onPress={() => navigation.navigate(action.screen as never)}
                    >
                        <View style={[styles.quickActionIcon, { backgroundColor: action.color + '20' }]}>
                            <Ionicons name={action.icon as any} size={28} color={action.color} />
                        </View>
                        <Text style={styles.quickActionLabel}>{action.label}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            <Text style={styles.sectionTitle}>Devam Et</Text>
            <View style={styles.continueCard}>
                <View style={styles.courseThumb}>
                    <Text style={styles.courseThumbText}>CS101</Text>
                </View>
                <View style={styles.continueContent}>
                    <Text style={styles.continueTitle}>Programlama Temelleri</Text>
                    <Text style={styles.continueSubtitle}>Modül 3: Döngüler</Text>
                    <View style={styles.progressBar}>
                        <View style={[styles.progressFill, { width: '65%' }]} />
                    </View>
                </View>
                <TouchableOpacity style={styles.playButton}>
                    <Ionicons name="play" size={20} color="#fff" />
                </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>Yaklaşan Sınavlar</Text>
            <View style={styles.examCard}>
                <View style={styles.examDate}>
                    <Text style={styles.examDay}>15</Text>
                    <Text style={styles.examMonth}>Oca</Text>
                </View>
                <View style={styles.examContent}>
                    <Text style={styles.examTitle}>Ara Sınav</Text>
                    <Text style={styles.examSubtitle}>Programlama Temelleri</Text>
                    <Text style={styles.examTime}>10:00 - 11:30</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f3f4f6',
    },
    content: {
        padding: 20,
        paddingTop: 60,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    greeting: {
        fontSize: 14,
        color: '#6b7280',
    },
    userName: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#111827',
    },
    notificationButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
    },
    notificationBadge: {
        position: 'absolute',
        top: 10,
        right: 10,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#ef4444',
    },
    statsContainer: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 24,
    },
    statCard: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
    },
    statValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#111827',
        marginTop: 8,
    },
    statLabel: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 4,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#111827',
        marginBottom: 12,
    },
    quickActionsContainer: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 24,
    },
    quickAction: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
    },
    quickActionIcon: {
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
    },
    quickActionLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: '#111827',
        marginTop: 8,
    },
    continueCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },
    courseThumb: {
        width: 56,
        height: 56,
        borderRadius: 12,
        backgroundColor: '#4f46e5',
        alignItems: 'center',
        justifyContent: 'center',
    },
    courseThumbText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 12,
    },
    continueContent: {
        flex: 1,
        marginLeft: 12,
    },
    continueTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
    },
    continueSubtitle: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 2,
    },
    progressBar: {
        height: 4,
        backgroundColor: '#e5e7eb',
        borderRadius: 2,
        marginTop: 8,
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#4f46e5',
        borderRadius: 2,
    },
    playButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#4f46e5',
        alignItems: 'center',
        justifyContent: 'center',
    },
    examCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
    },
    examDate: {
        width: 56,
        height: 56,
        borderRadius: 12,
        backgroundColor: '#fef3c7',
        alignItems: 'center',
        justifyContent: 'center',
    },
    examDay: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#92400e',
    },
    examMonth: {
        fontSize: 12,
        color: '#92400e',
    },
    examContent: {
        flex: 1,
        marginLeft: 12,
    },
    examTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
    },
    examSubtitle: {
        fontSize: 12,
        color: '#6b7280',
    },
    examTime: {
        fontSize: 12,
        color: '#4f46e5',
        marginTop: 4,
    },
});
