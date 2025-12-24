import { useEffect, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { MessageNewEvent, Chat } from '@/models';
import { realtimeService } from '@/services';

const CHATS_QUERY_KEY = ['chats'];

/**
 * Hook that subscribes to realtime conversation updates for chat list
 * 
 * Responsibilities:
 * - Update conversation preview (last message, timestamp)
 * - Move conversations to top when new messages arrive
 * - Maintain correct ordering
 * 
 * Does NOT handle:
 * - Unread counts (handled by useUnreadMessages)
 * - Individual conversation subscriptions (handled by useRealtimeMessages in chat screen)
 */
export function useRealtimeChats() {
  const queryClient = useQueryClient();
  const listenerIdsRef = useRef<string[]>([]);
  const subscriptionsRef = useRef<Set<string>>(new Set());

  // Handle new messages in conversations (updates preview and timestamp only)
  const handleNewMessage = useCallback(
    (event: MessageNewEvent) => {
      const { conversationId, payload: message } = event;

      queryClient.setQueryData(CHATS_QUERY_KEY, (old: any) => {
        const chats = old || [];

        // Find the conversation and update preview only if this message is newer
        const updatedChats = chats.map((chat: Chat) => {
          if (chat.id === conversationId) {
            // Only update if message is newer than current last message
            if (!chat.lastMessageTimestamp || message.timestamp >= chat.lastMessageTimestamp) {
              return {
                ...chat,
                lastMessage: message.text || `[${message.type.toUpperCase()}]`,
                lastMessageTimestamp: message.timestamp,
              };
            }
          }
          return chat;
        });

        // Move updated conversation to top
        const updated = updatedChats.find((c: Chat) => c.id === conversationId);
        if (updated && (!updated.lastMessageTimestamp || message.timestamp >= updated.lastMessageTimestamp)) {
          const others = updatedChats.filter((c: Chat) => c.id !== conversationId);
          return [updated, ...others];
        }

        return updatedChats;
      });
    },
    [queryClient]
  );

  // Subscribe to all conversations for preview updates
  const subscribeToConversations = useCallback(() => {
    const chats = queryClient.getQueryData(CHATS_QUERY_KEY) as Chat[] | undefined;

    if (!chats) return;

    // Clear old subscriptions
    subscriptionsRef.current.forEach((id) => {
      realtimeService.unsubscribe(id);
    });
    subscriptionsRef.current.clear();

    // Subscribe to each conversation for new messages
    chats.forEach((chat) => {
      const subscriptionId = realtimeService.subscribe(chat.id, {
        eventTypes: ['message:new', 'unread-count:updated'],
      });

      subscriptionsRef.current.add(subscriptionId);
    });
  }, [queryClient]);

  // Setup listeners
  useEffect(() => {
    const newMessageId = realtimeService.addEventListener('message:new', handleNewMessage as any);

    listenerIdsRef.current = [newMessageId];

    // Subscribe to initial conversations
    subscribeToConversations();

    return () => {
      // Cleanup listeners
      listenerIdsRef.current.forEach((id) => {
        realtimeService.removeEventListener(id);
      });
      listenerIdsRef.current = [];

      // Cleanup subscriptions
      subscriptionsRef.current.forEach((id) => {
        realtimeService.unsubscribe(id);
      });
      subscriptionsRef.current.clear();
    };
  }, [handleNewMessage, subscribeToConversations]);

  /**
   * Refresh subscriptions when chats list changes
   * Call this when new chats are added or list is refetched
   */
  const refreshSubscriptions = useCallback(() => {
    subscribeToConversations();
  }, [subscribeToConversations]);

  return { refreshSubscriptions };
}
