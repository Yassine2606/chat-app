import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { ScreenLayout } from '@/components';
import { useRealtimeMessages, useMarkConversationAsRead } from '@/hooks';
import { useMessages, useSendMessage, useSendImage, useSendAudio } from '@/hooks';
import { MessageList, ChatInput } from '@/components/ui';
import type { Message } from '@/models';
import { useAuthStore } from '@/lib';
import { realtimeService } from '@/services';

export default function ChatScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { id } = useLocalSearchParams();
  const { user } = useAuthStore();

  // Note: NOT using useKeyboardDismissOnBack() here because we want keyboard to persist
  // Keyboard is only dismissed when user taps on MessageList

  // Normalize chatId (it's called 'id' in the route params)
  const conversationId = Array.isArray(id) ? id[0] : id || '';

  // Reply state
  const [replyTo, setReplyTo] = useState<Message | undefined>();

  // Data fetching with realtime updates
  const { data: messagesData, isLoading, isFetching, error } = useMessages(conversationId);
  useRealtimeMessages(conversationId); // Subscribe to realtime updates

  const sendMessage = useSendMessage(conversationId);
  const sendImage = useSendImage(conversationId);
  const sendAudio = useSendAudio(conversationId);
  const markAsReadMutation = useMarkConversationAsRead();

  // Track if screen is focused for automatic read marking
  const [isFocused, setIsFocused] = React.useState(false);
  
  // Prevent concurrent mark-as-read operations
  const markingAsReadRef = React.useRef(false);
  const lastMarkedTimestampRef = React.useRef<number>(0);

  /**
   * Mark conversation as read when screen is focused
   * Ensures fresh data when returning to conversation
   */
  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      setIsFocused(true);

      // Refetch messages when screen comes back into focus to get fresh data
      // This ensures we get any messages that arrived while screen was unmounted
      queryClient.refetchQueries({
        queryKey: ['messages', conversationId],
      });

      const markAsRead = async () => {
        // Prevent race condition
        if (markingAsReadRef.current) return;
        
        try {
          markingAsReadRef.current = true;
          if (isMounted) {
            await markAsReadMutation.mutateAsync(conversationId);
            lastMarkedTimestampRef.current = Date.now();
          }
        } catch (error) {
          console.error('[ChatScreen] Failed to mark conversation as read:', error);
        } finally {
          markingAsReadRef.current = false;
        }
      };

      markAsRead();

      return () => {
        isMounted = false;
        setIsFocused(false);
      };
    }, [conversationId, queryClient, markAsReadMutation])
  );

  /**
   * Automatically mark new messages as read when they arrive while screen is focused
   * This ensures real-time read status updates when both users are in the chat
   */
  React.useEffect(() => {
    if (!isFocused || !conversationId || !user?.id) return;

    const markNewMessagesAsRead = async () => {
      // Prevent race condition
      if (markingAsReadRef.current) return;
      
      // Throttle: Don't mark as read if we just did it less than 1 second ago
      if (Date.now() - lastMarkedTimestampRef.current < 1000) return;
      
      try {
        // Get the latest message
        const latestMessage = messagesData?.messages?.[0];
        
        // Only mark as read if the latest message is from someone else
        if (latestMessage && latestMessage.senderId !== user.id) {
          markingAsReadRef.current = true;
          await markAsReadMutation.mutateAsync(conversationId);
          lastMarkedTimestampRef.current = Date.now();
        }
      } catch (error) {
        console.error('[ChatScreen] Failed to auto-mark messages as read:', error);
      } finally {
        markingAsReadRef.current = false;
      }
    };

    // Mark messages as read whenever a new message arrives while focused
    if (messagesData?.messages && messagesData.messages.length > 0) {
      // Longer delay to prevent excessive calls
      const timeoutId = setTimeout(markNewMessagesAsRead, 500);
      return () => clearTimeout(timeoutId);
    }
  }, [messagesData?.messages, isFocused, conversationId, user?.id]);

  /**
   * Handle send text message
   */
  const handleSendMessage = useCallback(
    async (text: string) => {
      try {
        await sendMessage.mutateAsync({
          text,
          replyToId: replyTo?.id,
        });
        setReplyTo(undefined);
      } catch (error) {
        console.error('Failed to send message:', error);
      }
    },
    [sendMessage, replyTo]
  );

  /**
   * Handle send image
   */
  const handleSendImage = useCallback(
    async (imageUri: string) => {
      try {
        await sendImage.mutateAsync({
          imageUri,
          mimeType: 'image/jpeg',
          replyToId: replyTo?.id,
        });
        setReplyTo(undefined);
      } catch (error) {
        console.error('Failed to send image:', error);
      }
    },
    [sendImage, replyTo]
  );

  /**
   * Handle send audio
   */
  const handleSendAudio = useCallback(
    async (audioUri: string, duration: number) => {
      try {
        await sendAudio.mutateAsync({
          audioUri,
          duration,
          replyToId: replyTo?.id,
        });
        setReplyTo(undefined);
      } catch (error) {
        console.error('Failed to send audio:', error);
      }
    },
    [sendAudio, replyTo]
  );

  /**
   * Handle reply action (from gesture or tap)
   */
  const handleReply = useCallback((message: Message) => {
    setReplyTo(message);
  }, []);

  /**
   * Handle cancel reply
   */
  const handleCancelReply = useCallback(() => {
    setReplyTo(undefined);
  }, []);

  /**
   * Handle dismiss keyboard when tapping on message list
   */
  const handleDismissKeyboard = useCallback(() => {
    Keyboard.dismiss();
  }, []);

  // Deduplicate messages by ID to prevent duplicate key errors
  const messages = (messagesData?.messages || []).reduce((acc: Message[], msg: Message) => {
    const exists = acc.some(m => m.id === msg.id);
    return exists ? acc : [...acc, msg];
  }, []);

  /**
   * Header section with back button and actions
   */
  const header = (
    <View className="px-4 py-3 flex-row items-center justify-between border-b border-gray-200">
      <View className="flex-row items-center gap-3 flex-1">
        <Pressable
          onPress={() => router.back()}
          className="p-2 active:bg-gray-100 rounded-full"
          accessible={true}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#000" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-lg font-bold">Chat</Text>
          <Text className="text-xs text-gray-500">
            {realtimeService.isConnected() ? 'Connected' : 'Connecting...'}
          </Text>
        </View>
      </View>

      {/* Header actions */}
      <View className="flex-row gap-1">
        <Pressable
          className="p-2 active:bg-gray-100 rounded-full"
          accessible={true}
          accessibilityLabel="Call"
          accessibilityRole="button"
        >
          <MaterialCommunityIcons name="phone" size={24} color="#000" />
        </Pressable>
        <Pressable
          className="p-2 active:bg-gray-100 rounded-full"
          accessible={true}
          accessibilityLabel="Video call"
          accessibilityRole="button"
        >
          <MaterialCommunityIcons name="video" size={24} color="#000" />
        </Pressable>
        <Pressable
          className="p-2 active:bg-gray-100 rounded-full"
          accessible={true}
          accessibilityLabel="Information"
          accessibilityRole="button"
        >
          <MaterialCommunityIcons name="information-outline" size={24} color="#000" />
        </Pressable>
      </View>
    </View>
  );

  /**
   * Render content based on state
   */
  let content;

  if (error) {
    content = (
      <View className="flex-1 items-center justify-center bg-white">
        <MaterialCommunityIcons name="alert-circle-outline" size={40} color="#ef4444" />
        <Text className="text-red-600 mt-2 font-semibold">Failed to load messages</Text>
      </View>
    );
  } else if (isLoading) {
    content = (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#007AFF" />
        <Text className="text-gray-500 mt-2">Loading messages...</Text>
      </View>
    );
  } else if (messages.length === 0) {
    content = (
      <View className="flex-1 items-center justify-center bg-white">
        <MaterialCommunityIcons name="chat-outline" size={40} color="#ddd" />
        <Text className="text-gray-400 mt-2">No messages yet</Text>
        <Text className="text-gray-500 text-sm mt-1">Start the conversation!</Text>
      </View>
    );
  } else {
    content = (
      <MessageList
        messages={messages}
        isLoading={isFetching}
        onReply={handleReply}
        onDismissKeyboard={handleDismissKeyboard}
      />
    );
  }

  /**
   * Footer with input composer - memoized to prevent recreation on every render
   */
  const footer = useMemo(
    () => (
      <ChatInput
        onSendMessage={handleSendMessage}
        onSendImage={handleSendImage}
        onSendAudio={handleSendAudio}
        replyTo={replyTo}
        onCancelReply={handleCancelReply}
      />
    ),
    [handleSendMessage, handleSendImage, handleSendAudio, replyTo, handleCancelReply]
  );

  return (
    <ScreenLayout header={header} footer={footer} avoidKeyboard>
      {content}
    </ScreenLayout>
  );
}
