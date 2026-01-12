import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { getCachedCourses, saveCourseOffline } from '../../services/database';
import { courseApi } from '../../services/api';

interface Course {
    id: string;
    code: string;
    title: string;
    description?: string;
    progress: number;
    moduleCount: number;
}

export default function CoursesScreen() {
    const [courses, setCourses] = useState<Course[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const navigation = useNavigation();

    useEffect(() => {
        loadCourses();
    }, []);

    const loadCourses = async () => {
        try {
            const response = await courseApi.getCourses();
            setCourses(response.data || []);

            for (const course of response.data || []) {
                await saveCourseOffline(course);
            }
        } catch (error) {
            const cached = await getCachedCourses();
            setCourses(cached);
        } finally {
            setIsLoading(false);
        }
    };

    const filteredCourses = courses.filter(
        (course) =>
            course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            course.code.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const renderCourse = ({ item }: { item: Course }) => (
        <TouchableOpacity
            style={styles.courseCard}
            onPress={() => navigation.navigate('CourseDetail' as never, { courseId: item.id } as never)}
        >
            <View style={styles.courseThumb}>
                <Text style={styles.courseThumbText}>{item.code}</Text>
            </View>
            <View style={styles.courseContent}>
                <Text style={styles.courseTitle}>{item.title}</Text>
                <Text style={styles.courseSubtitle} numberOfLines={1}>
                    {item.description || 'Açıklama yok'}
                </Text>
                <View style={styles.progressContainer}>
                    <View style={styles.progressBar}>
                        <View style={[styles.progressFill, { width: `${item.progress || 0}%` }]} />
                    </View>
                    <Text style={styles.progressText}>{item.progress || 0}%</Text>
                </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Derslerim</Text>
                <TouchableOpacity>
                    <Ionicons name="filter" size={24} color="#111827" />
                </TouchableOpacity>
            </View>

            <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color="#9ca3af" />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Ders ara..."
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>

            <FlatList
                data={filteredCourses}
                renderItem={renderCourse}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons name="book-outline" size={48} color="#9ca3af" />
                        <Text style={styles.emptyText}>
                            {isLoading ? 'Yükleniyor...' : 'Kayıtlı ders bulunamadı'}
                        </Text>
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
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        paddingTop: 60,
        backgroundColor: '#fff',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#111827',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        marginHorizontal: 20,
        marginVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 12,
        height: 48,
    },
    searchInput: {
        flex: 1,
        marginLeft: 12,
        fontSize: 16,
        color: '#111827',
    },
    listContent: {
        padding: 20,
        paddingTop: 8,
    },
    courseCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    courseThumb: {
        width: 60,
        height: 60,
        borderRadius: 12,
        backgroundColor: '#4f46e5',
        alignItems: 'center',
        justifyContent: 'center',
    },
    courseThumbText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
    courseContent: {
        flex: 1,
        marginLeft: 16,
    },
    courseTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
    },
    courseSubtitle: {
        fontSize: 13,
        color: '#6b7280',
        marginTop: 2,
    },
    progressContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
    },
    progressBar: {
        flex: 1,
        height: 4,
        backgroundColor: '#e5e7eb',
        borderRadius: 2,
        marginRight: 8,
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#4f46e5',
        borderRadius: 2,
    },
    progressText: {
        fontSize: 12,
        color: '#6b7280',
        width: 35,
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
