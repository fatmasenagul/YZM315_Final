import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/main/HomeScreen';
import CoursesScreen from '../screens/main/CoursesScreen';
import CourseDetailScreen from '../screens/main/CourseDetailScreen';
import ExamsScreen from '../screens/main/ExamsScreen';
import OpticalScannerScreen from '../screens/optical/OpticalScannerScreen';
import ScannerScreen from '../screens/optical/ScannerScreen';
import ScanResultScreen from '../screens/optical/ScanResultScreen';
import ProfileScreen from '../screens/main/ProfileScreen';

export type MainTabParamList = {
    HomeTab: undefined;
    CoursesTab: undefined;
    ScannerTab: undefined;
    ExamsTab: undefined;
    ProfileTab: undefined;
};

export type MainStackParamList = {
    MainTabs: undefined;
    CourseDetail: { courseId: string };
    ScanResult: { scanData: object };
};

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<MainStackParamList>();

function MainTabs() {
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                tabBarIcon: ({ focused, color, size }) => {
                    let iconName: keyof typeof Ionicons.glyphMap = 'home';

                    if (route.name === 'HomeTab') {
                        iconName = focused ? 'home' : 'home-outline';
                    } else if (route.name === 'CoursesTab') {
                        iconName = focused ? 'book' : 'book-outline';
                    } else if (route.name === 'ScannerTab') {
                        iconName = focused ? 'scan' : 'scan-outline';
                    } else if (route.name === 'ExamsTab') {
                        iconName = focused ? 'clipboard' : 'clipboard-outline';
                    } else if (route.name === 'ProfileTab') {
                        iconName = focused ? 'person' : 'person-outline';
                    }

                    return <Ionicons name={iconName} size={size} color={color} />;
                },
                tabBarActiveTintColor: '#4f46e5',
                tabBarInactiveTintColor: 'gray',
                headerShown: false,
            })}
        >
            <Tab.Screen name="HomeTab" component={HomeScreen} options={{ title: 'Ana Sayfa' }} />
            <Tab.Screen name="CoursesTab" component={CoursesScreen} options={{ title: 'Dersler' }} />
            <Tab.Screen
                name="ScannerTab"
                component={ScannerScreen}
                options={{
                    title: 'Tara',
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons name="scan-circle" size={size + 10} color="#4f46e5" />
                    ),
                }}
            />
            <Tab.Screen name="ExamsTab" component={ExamsScreen} options={{ title: 'Sınavlar' }} />
            <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Profil' }} />
        </Tab.Navigator>
    );
}

export default function MainNavigator() {
    return (
        <Stack.Navigator>
            <Stack.Screen
                name="MainTabs"
                component={MainTabs}
                options={{ headerShown: false }}
            />
            <Stack.Screen
                name="CourseDetail"
                component={CourseDetailScreen}
                options={{ title: 'Ders Detayı' }}
            />
            <Stack.Screen
                name="ScanResult"
                component={ScanResultScreen}
                options={{ title: 'Tarama Sonucu' }}
            />
        </Stack.Navigator>
    );
}
