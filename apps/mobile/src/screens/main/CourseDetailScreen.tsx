import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

export default function CourseDetailScreen() {
    const route = useRoute();
    const { courseId } = route.params as { courseId: string };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <View style={styles.courseThumb}>
                    <Text style={styles.courseCode}>CS101</Text>
                </View>
                <Text style={styles.title}>Programlama Temelleri</Text>
                <Text style={styles.instructor}>Dr. Ahmet Yılmaz</Text>
            </View>

            <View style={styles.statsRow}>
                <View style={styles.stat}>
                    <Text style={styles.statValue}>8</Text>
                    <Text style={styles.statLabel}>Modül</Text>
                </View>
                <View style={styles.stat}>
                    <Text style={styles.statValue}>24</Text>
                    <Text style={styles.statLabel}>İçerik</Text>
                </View>
                <View style={styles.stat}>
                    <Text style={styles.statValue}>65%</Text>
                    <Text style={styles.statLabel}>İlerleme</Text>
                </View>
            </View>

            <Text style={styles.sectionTitle}>Modüller</Text>
            {[1, 2, 3].map((module) => (
                <View key={module} style={styles.moduleCard}>
                    <View style={styles.moduleHeader}>
                        <View style={styles.moduleIcon}>
                            <Ionicons name="folder" size={20} color="#4f46e5" />
                        </View>
                        <View style={styles.moduleContent}>
                            <Text style={styles.moduleTitle}>Modül {module}: Başlık</Text>
                            <Text style={styles.moduleSubtitle}>4 içerik</Text>
                        </View>
                        <Ionicons name="chevron-down" size={20} color="#9ca3af" />
                    </View>
                </View>
            ))}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f3f4f6',
    },
    header: {
        backgroundColor: '#4f46e5',
        padding: 20,
        paddingTop: 20,
        alignItems: 'center',
    },
    courseThumb: {
        width: 80,
        height: 80,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    courseCode: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#fff',
        marginTop: 16,
        textAlign: 'center',
    },
    instructor: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.8)',
        marginTop: 8,
    },
    statsRow: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        marginHorizontal: 20,
        marginTop: -20,
        borderRadius: 16,
        padding: 16,
    },
    stat: {
        flex: 1,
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
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#111827',
        marginHorizontal: 20,
        marginTop: 24,
        marginBottom: 12,
    },
    moduleCard: {
        backgroundColor: '#fff',
        marginHorizontal: 20,
        marginBottom: 12,
        borderRadius: 12,
        overflow: 'hidden',
    },
    moduleHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    moduleIcon: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: '#eef2ff',
        alignItems: 'center',
        justifyContent: 'center',
    },
    moduleContent: {
        flex: 1,
        marginLeft: 12,
    },
    moduleTitle: {
        fontSize: 16,
        fontWeight: '500',
        color: '#111827',
    },
    moduleSubtitle: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 2,
    },
});
