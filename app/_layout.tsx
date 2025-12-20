import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import 'react-native-reanimated';
import { theme } from '../src/constants/theme';
import { useAppStore } from '../src/store/appStore';
import { useAuthStore } from '../src/store/authStore';

function SplashScreen() {
  return (
    <View style={styles.splashContainer}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
    </View>
  );
}

export default function RootLayout() {
  const initializeLanguage = useAppStore((state) => state.initializeLanguage);
  const { user, loading, loadUserFromStorage } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  // Initialize app
  useEffect(() => {
    initializeLanguage();
    loadUserFromStorage();
  }, []);

  // Handle navigation based on auth state
  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === 'auth';
    const inTabsGroup = segments[0] === '(tabs)';

    if (!user && !inAuthGroup) {
      // User not logged in, redirect to auth
      router.replace('/auth/phone');
    } else if (user && inAuthGroup) {
      // User logged in but in auth screens, redirect to tabs
      router.replace('/(tabs)');
    }
  }, [user, loading, segments]);

  if (loading) {
    return <SplashScreen />;
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="auth/phone" />
        <Stack.Screen name="auth/verify-otp" />
        <Stack.Screen name="language" />
        <Stack.Screen name="location" />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="calendar" />
        <Stack.Screen name="profile" />
      </Stack>
      <StatusBar style="dark" />
    </>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
});
