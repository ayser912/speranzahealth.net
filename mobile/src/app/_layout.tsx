import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { AuthProvider, useAuth } from '@/lib/auth';
import { ContentProvider } from '@/lib/content';
import { ReportProvider } from '@/lib/report';
import { C, F } from '@/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Tapping a "request status" notification opens My requests. */
function useNotificationTaps(signedIn: boolean) {
  const last = Platform.OS === 'web' ? undefined : Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!signedIn || !last) return;
    if (last.notification.request.content.data?.screen === 'requests') router.push('/requests');
    Notifications.clearLastNotificationResponseAsync?.().catch(() => {});
  }, [last, signedIn]);
}

function Navigator() {
  const { ready, user } = useAuth();
  const signedIn = !!user;
  useNotificationTaps(signedIn);
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  if (!ready) return null;
  return (
    <Stack
      screenOptions={{
        headerTintColor: C.emerald,
        headerTitleStyle: { fontFamily: F.semi, color: C.noir, fontSize: 17 },
        headerStyle: { backgroundColor: C.ivory },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: C.ivory },
      }}>
      <Stack.Protected guard={signedIn} redirectTo="/sign-in">
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Speranza Health' }} />
        <Stack.Screen name="course/[id]" options={{ title: 'Free course' }} />
        <Stack.Screen name="advanced/[id]" options={{ title: 'Advanced course' }} />
        <Stack.Screen name="enrol/[id]" options={{ title: 'Request enrolment', presentation: 'modal' }} />
        <Stack.Screen name="requests" options={{ title: 'My requests' }} />
        <Stack.Screen name="topic/[id]" options={{ title: 'Educational videos' }} />
        <Stack.Screen name="player" options={{ title: 'Video', presentation: 'fullScreenModal', headerStyle: { backgroundColor: C.noir }, headerTintColor: C.white, headerTitleStyle: { fontFamily: F.semi, color: C.white } }} />
        <Stack.Screen name="abwm" options={{ title: 'ABWM exam preparation' }} />
        <Stack.Screen name="community" options={{ title: 'Wound-care community' }} />
        <Stack.Screen name="interest" options={{ title: 'Send your request', presentation: 'modal' }} />
        <Stack.Screen name="report-builder" options={{ title: 'New wound report', presentation: 'fullScreenModal' }} />
        <Stack.Screen name="account" options={{ title: 'Account' }} />
        <Stack.Screen name="room/[id]" options={{ title: 'Chat room' }} />
        <Stack.Screen name="profile" options={{ title: 'Account details' }} />
        <Stack.Screen name="delete-account" options={{ title: 'Delete account' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn} redirectTo="/">
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        <Stack.Screen name="sign-up" options={{ title: 'Create account' }} />
        <Stack.Screen name="forgot" options={{ title: 'Reset password' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  if (!fontsLoaded && !fontError) return null;
  return (
    <SafeAreaProvider>
      <ContentProvider>
        <AuthProvider>
          <ReportProvider>
            <StatusBar style="dark" />
            <Navigator />
          </ReportProvider>
        </AuthProvider>
      </ContentProvider>
    </SafeAreaProvider>
  );
}
