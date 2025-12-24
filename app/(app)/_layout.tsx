import { useEffect, useCallback } from 'react';
import { Stack, useRouter } from 'expo-router';
import { useAuthStore } from '@/lib';
import { realtimeService } from '@/services';
import { useRealtimeChats, useUnreadMessages } from '@/hooks';
import * as SecureStore from 'expo-secure-store';

export default function AppLayout() {
  const { user } = useAuthStore();
  const router = useRouter();
  const { refreshSubscriptions } = useRealtimeChats();
  
  // Initialize real-time listeners
  useUnreadMessages();

  /**
   * Establish socket connection at root level
   * Ensures app is always connected and receiving updates
   */
  useEffect(() => {
    let isMounted = true;

    const initializeRealtime = async () => {
      try {
        if (user?.id) {
          const token = await SecureStore.getItemAsync('authToken');
          if (token && isMounted) {
            // Connect to realtime service
            realtimeService.connect(user.id, token);
            
            // Initialize chat subscriptions
            setTimeout(() => {
              refreshSubscriptions();
            }, 500);
          }
        }
      } catch (error) {
        console.error('[AppLayout] Failed to initialize realtime:', error);
      }
    };

    initializeRealtime();

    return () => {
      isMounted = false;
    };
  }, [user?.id, refreshSubscriptions]);

  /**
   * Cleanup on unmount or logout
   */
  useEffect(() => {
    if (!user?.id) {
      realtimeService.disconnect();
    }
  }, [user?.id]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Messenger' }} />
      <Stack.Screen name="chat" options={{ title: 'Chat' }} />
      <Stack.Screen name="conversation" options={{ title: 'New Conversation' }} />
    </Stack>
  );
}
