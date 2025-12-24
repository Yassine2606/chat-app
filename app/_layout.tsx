import '../global.css';

import { useEffect } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useAuthStore } from '@/lib';

SplashScreen.preventAutoHideAsync();

// Create React Query client with optimistic updates
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 60 * 5, // 5 minutes
    },
  },
});

function RootLayoutNav() {
  const { token, isLoading, initializeAuth } = useAuthStore();

  useEffect(() => {
    // Initialize auth on app startup - load persisted token
    initializeAuth().finally(() => {
      SplashScreen.hideAsync();
    });
  }, [initializeAuth]);

  if (isLoading) {
    return null; // Show splash screen while loading auth state
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      {token ? (
        // Authenticated screens
        <Stack.Screen name="(app)" />
      ) : (
        // Auth screens
        <Stack.Screen name="auth"  />
      )}
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <KeyboardProvider>
          <QueryClientProvider client={queryClient}>
            <RootLayoutNav />
          </QueryClientProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
