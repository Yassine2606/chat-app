import React, { useCallback, useMemo } from 'react';
import { View, Text, Pressable, ActivityIndicator, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { ChatListItem } from '@/components/ChatListItem';
import { ScreenLayout } from '@/components';
import { useChats } from '@/hooks';
import { useAuthStore, useTheme } from '@/lib';
import { Chat } from '@/models';

export default function ChatsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { data: chats = [], isLoading, error } = useChats(user?.id || '');

  const handleChatPress = useCallback(
    (chatId: string) => {
      // Optimistically clear unread count for better UX
      queryClient.setQueryData(['chats'], (old: any) => {
        const chats = old || [];
        return chats.map((chat: Chat) =>
          chat.id === chatId
            ? { ...chat, unreadCount: 0, isRead: true }
            : chat
        );
      });

      // Navigate to chat - marking as read will happen in chat screen
      router.push(`/(app)/chat/${chatId}`);
    },
    [router, queryClient]
  );

  const handleCreateConversation = useCallback(() => {
    router.push('/(app)/conversation/select-users');
  }, [router]);

  const handleLogout = useCallback(() => {
    useAuthStore.getState().logout();
    router.replace('../auth/login');
  }, [router]);

  /**
   * Memoized render function - prevents unnecessary re-renders
   * Only called when item data changes
   */
  const renderChatItem = useCallback(
    ({ item }: { item: Chat }) => (
      <ChatListItem item={item} onPress={handleChatPress} currentUserId={user?.id} />
    ),
    [handleChatPress, user?.id]
  );

  /**
   * Stable key extractor for FlatList performance
   */
  const keyExtractor = useCallback((item: Chat) => item.id, []);

  /**
   * Header with title and action buttons
   */
  const header = (
    <View className="px-4 py-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-1">
          <Text
            className="text-3xl font-bold"
            style={{ color: theme.text.primary }}
          >
            Messenger
          </Text>
          {user && (
            <Text
              className="text-xs mt-1"
              style={{ color: theme.text.tertiary }}
            >
              Hi, {user.name}
            </Text>
          )}
        </View>
        <View className="flex-row gap-2">
          <Pressable className="p-2 rounded-full active:opacity-70">
            <MaterialCommunityIcons
              name="magnify"
              size={24}
              color={theme.text.primary}
            />
          </Pressable>
          <Pressable
            onPress={handleLogout}
            className="p-2 rounded-full active:opacity-70"
          >
            <MaterialCommunityIcons
              name="logout"
              size={24}
              color={theme.text.primary}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );

  /**
   * Content state: loading, error, empty, or chat list
   */
  let content;

  if (error) {
    content = (
      <View className="flex-1 items-center justify-center">
        <MaterialCommunityIcons
          name="alert-circle-outline"
          size={48}
          color={theme.error}
        />
        <Text
          className="mt-4 font-semibold text-center px-6"
          style={{ color: theme.error }}
        >
          {error instanceof Error ? error.message : 'Failed to load conversations'}
        </Text>
      </View>
    );
  } else if (isLoading) {
    content = (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color={theme.accent} />
        <Text className="mt-4" style={{ color: theme.text.secondary }}>
          Loading conversations...
        </Text>
      </View>
    );
  } else if (!chats || chats.length === 0) {
    content = (
      <View className="flex-1 items-center justify-center">
        <MaterialCommunityIcons
          name="chat-outline"
          size={48}
          color={theme.text.tertiary}
        />
        <Text
          className="mt-4 font-medium"
          style={{ color: theme.text.secondary }}
        >
          No conversations yet
        </Text>
        <Text
          className="text-sm mt-2 px-6 text-center"
          style={{ color: theme.text.tertiary }}
        >
          Start a new conversation by tapping the compose button
        </Text>
      </View>
    );
  } else {
    content = (
      <FlashList
        data={chats}
        renderItem={renderChatItem}
        keyExtractor={keyExtractor}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          backgroundColor: theme.bg.primary,
        }}
      />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg.primary }}>
      <ScreenLayout header={header}>{content}</ScreenLayout>

      {/* Floating Action Button with safe area awareness */}
      <Pressable
        onPress={handleCreateConversation}
        className="absolute w-16 h-16 rounded-full items-center justify-center active:opacity-80"
        style={{
          backgroundColor: theme.accent,
          right: 24,
          bottom: 24 + insets.bottom,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.25,
          shadowRadius: 3.84,
          elevation: 5,
        }}
      >
        <MaterialCommunityIcons name="pencil-plus" size={28} color="white" />
      </Pressable>
    </View>
  );
}
