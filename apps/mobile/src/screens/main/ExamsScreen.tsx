import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';

interface Exam {
    id: string;
    title: string;
    course: string;
    startTime: string;
    duration: number;
    status: 'upcoming' | 'active' | 'completed';
}

const mockExams: Exam[] = [
    {
        id: '1',
        title: 'Ara Sınav',
        course: 'Programlama Temelleri',
        startTime: '2025-01-15 10:00',
        duration: 60,
        status: 'upcoming',
    },
    {
        id: '2',
        title: 'Quiz 3',
        course: 'Veritabanı Yönetimi',
        startTime: '2025-01-10 14:00',
        duration: 30,
        status: 'active',
    },
    {
        id: '3',
        title: 'Final Sınavı',
        course: 'Algoritmalar',
        startTime: '2024-12-20 09:00',
        duration: 90,
        status: 'completed',
    },
];

export default function ExamsScreen() {
    const [activeTab, setActiveTab] = useState<'upcoming' | 'completed'>('upcoming');

    const filteredExams = mockExams.filter((exam) =>
        activeTab === 'upcoming'
            ? exam.status === 'upcoming' || exam.status === 'active'
            : exam.status === 'completed'
    );

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'active':
                return (
                    <View style={[styles.badge, styles.badgeActive]}>
                        <Text style={styles.badgeActiveText}>Aktif</Text>
                    </View>
                );
            case 'upcoming':
                return (
                    <View style={[styles.badge, styles.badgeUpcoming]}>
                        <Text style={styles.badgeUpcomingText}>Yaklaşan</Text>
                    </View>
                );
            case 'completed':
                return (
                    <View style={[styles.badge, styles.badgeCompleted]}>
                        <Text style={styles.badgeCompletedText}>Tamamlandı</Text>
                    </View>
                );
            default:
                return null;
        }
    };

    const renderExam = ({ item }: { item: Exam }) => (
        <TouchableOpacity style={styles.examCard}>
            <View style={styles.examInfo}>
                <View style={styles.examHeader}>
                    <Text style={styles.examTitle}>{item.title}</Text>
                    {getStatusBadge(item.status)}
                </View>
                <Text style={styles.examCourse}>{item.course}</Text>
                <View style={styles.examMeta}>
                    <View style={styles.metaItem}>
                        <Ionicons name="calendar-outline" size={14} color="#6b7280" />
                        <Text style={styles.metaText}>{item.startTime}</Text>
                    </View>
                    <View style={styles.metaItem}>
                        <Ionicons name="time-outline" size={14} color="#6b7280" />
                        <Text style={styles.metaText}>{item.duration} dk</Text>
                    </View>
                </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Sınavlar</Text>
            </View>

            <View style={styles.tabs}>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'upcoming' && styles.tabActive]}
                    onPress={() => setActiveTab('upcoming')}
                >
                    <Text style={[styles.tabText, activeTab === 'upcoming' && styles.tabTextActive]}>
                        Yaklaşan
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'completed' && styles.tabActive]}
                    onPress={() => setActiveTab('completed')}
                >
                    <Text style={[styles.tabText, activeTab === 'completed' && styles.tabTextActive]}>
                        Tamamlanan
                    </Text>
                </TouchableOpacity>
            </View>

            <FlatList
                data={filteredExams}
                renderItem={renderExam}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons name="clipboard-outline" size={48} color="#9ca3af" />
                        <Text style={styles.emptyText}>Sınav bulunamadı</Text>
                    </View>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f3f4f6',
    },
    header: {
        padding: 20,
        paddingTop: 60,
        backgroundColor: '#fff',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#111827',
    },
    tabs: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        paddingHorizontal: 20,
        paddingBottom: 12,
        gap: 12,
    },
    tab: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        backgroundColor: '#f3f4f6',
    },
    tabActive: {
        backgroundColor: '#4f46e5',
    },
    tabText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#6b7280',
    },
    tabTextActive: {
        color: '#fff',
    },
    listContent: {
        padding: 20,
    },
    examCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
    },
    examInfo: {
        flex: 1,
    },
    examHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    examTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
    },
    examCourse: {
        fontSize: 13,
        color: '#6b7280',
        marginTop: 4,
    },
    examMeta: {
        flexDirection: 'row',
        gap: 16,
        marginTop: 8,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    metaText: {
        fontSize: 12,
        color: '#6b7280',
    },
    badge: {
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 6,
    },
    badgeActive: {
        backgroundColor: '#dcfce7',
    },
    badgeActiveText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#16a34a',
    },
    badgeUpcoming: {
        backgroundColor: '#fef3c7',
    },
    badgeUpcomingText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#d97706',
    },
    badgeCompleted: {
        backgroundColor: '#e5e7eb',
    },
    badgeCompletedText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#6b7280',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 60,
    },
    emptyText: {
        fontSize: 16,
        color: '#6b7280',
        marginTop: 16,
    },
});
