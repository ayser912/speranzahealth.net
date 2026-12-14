import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { Icon } from '@/ui/kit';
import { C, F } from '@/ui/theme';

/** Five tabs: Home · Courses · Videos · Report tool · Community (chat rooms). Account opens from the photo on Home; ABWM from Home. */
export default function TabsLayout() {
  const icon = (name: string) => ({ color, focused }: { color: unknown; focused: boolean }) => <Icon name={name} size={24} color={String(color)} width={focused ? 2.1 : 1.7} />;
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: C.emerald,
        tabBarInactiveTintColor: C.faint,
        tabBarLabelStyle: { fontFamily: F.semi, fontSize: 11 },
        tabBarStyle: { backgroundColor: C.white, borderTopColor: C.line, ...(Platform.OS === 'android' ? { height: 64, paddingTop: 6 } : null) },
        headerStyle: { backgroundColor: C.ivory },
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: F.bold, fontSize: 18, color: C.noir },
        headerTitleAlign: 'left',
        sceneStyle: { backgroundColor: C.ivory },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Home', headerShown: false, tabBarIcon: icon('home') }} />
      <Tabs.Screen name="courses" options={{ title: 'Courses', tabBarIcon: icon('cap') }} />
      <Tabs.Screen name="videos" options={{ title: 'Videos', tabBarIcon: icon('reel') }} />
      <Tabs.Screen name="report" options={{ title: 'Report tool', tabBarIcon: icon('doc') }} />
      <Tabs.Screen name="rooms" options={{ title: 'Community', tabBarIcon: icon('chat') }} />
    </Tabs>
  );
}
