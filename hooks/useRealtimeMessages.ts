import { useEffect, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  MessageNewEvent,
  MessageUpdatedEvent,
  MessageDeletedEvent,
  MessageStatusEvent,
  Message,
} from '@/models';
import { realtimeService, readReceiptService } from '@/services';

const MESSAGES_QUERY_KEY = (conversationId: string) => ['messages', conversationId];

/**
 * Deduplicate messages array by ID
 */
const deduplicateMessages = (messages: Message[]): Message[] => {
  const seen = new Set<string>();
  return messages.filter((msg) => {
    if (seen.has(msg.id)) return false;
    seen.add(msg.id);
    return true;
  });
};

/**
 * Hook that subscribes to realtime message updates for a conversation
 * Automatically syncs with React Query cache
 * 
 * Features:
 * - Appends new messages to cache
 * - Updates message status in real time
 * - Handles out-of-order events via message ID deduplication
 * - Prevents duplicate listeners on re-render
 * - Automatic cleanup on unmount
 */
export function useRealtimeMessages(conversationId: string) {
  const queryClient = useQueryClient();
  const listenerIdsRef = useRef<string[]>([]);

  // Handle new messages
  const handleNewMessage = useCallback(
    (event: MessageNewEvent) => {
      queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), (old: any) => {
        // If no cache exists, create initial structure
        if (!old) {
          return {
            messages: [event.payload],
          };
        }

        const messages = old?.messages || [];

        // Prevent duplicates - check if message already exists by ID
        const exists = messages.some((msg: Message) => msg.id === event.payload.id);
        if (exists) {
          return old; // Message already in cache, skip
        }

        const updated = [event.payload, ...messages];
        return {
          ...old,
          messages: deduplicateMessages(updated),
        };
      });
    },
    [queryClient, conversationId]
  );

  // Handle message status updates (sent → delivered → read)
  // Prevents status regression by only updating to "newer" statuses
  const handleMessageStatus = useCallback(
    (event: MessageStatusEvent) => {
      const statusHierarchy: Record<string, number> = {
        'pending': 0,
        'sending': 1,
        'sent': 2,
        'delivered': 3,
        'read': 4,
      };

      queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), (old: any) => {
        const messages = old?.messages || [];

        return {
          ...old,
          messages: messages.map((msg: Message) => {
            if (msg.id === event.payload.messageId) {
              // Only update status if new status is "higher" in hierarchy
              const currentStatusLevel = statusHierarchy[msg.status || 'pending'] ?? 0;
              const newStatusLevel = statusHierarchy[event.payload.status] ?? 0;
              
              if (newStatusLevel >= currentStatusLevel) {
                return { ...msg, status: event.payload.status };
              }
              // Don't downgrade status
              return msg;
            }
            return msg;
          }),
        };
      });
    },
    [queryClient, conversationId]
  );

  // Handle message updates (edits)
  const handleMessageUpdate = useCallback(
    (event: MessageUpdatedEvent) => {
      queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), (old: any) => {
        const messages = old?.messages || [];

        return {
          ...old,
          messages: messages.map((msg: Message) =>
            msg.id === event.payload.id ? event.payload : msg
          ),
        };
      });
    },
    [queryClient, conversationId]
  );

  // Handle message deletions
  const handleMessageDelete = useCallback(
    (event: MessageDeletedEvent) => {
      queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), (old: any) => {
        const messages = old?.messages || [];

        return {
          ...old,
          messages: messages.filter(
            (msg: Message) => msg.id !== event.payload.messageId
          ),
        };
      });
    },
    [queryClient, conversationId]
  );

  // Handle read receipts
  const handleReadReceipt = useCallback(
    (event: any) => {
      const { messageId, userId, userName, userAvatar, readAt } = event.payload;
      
      queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), (old: any) => {
        const messages = old?.messages || [];

        return {
          ...old,
          messages: messages.map((msg: Message) => {
            if (msg.id === messageId) {
              // Add read receipt for this user if not already present
              const readBy = msg.readBy || [];
              const alreadyRead = readBy.some((r) => r.userId === userId);
              
              return {
                ...msg,
                status: 'read',
                readBy: alreadyRead 
                  ? readBy 
                  : [...readBy, { userId, userName, userAvatar, readAt }],
              };
            }
            return msg;
          }),
        };
      });
    },
    [queryClient, conversationId]
  );

  // Handle bulk read receipts (when entire conversation is marked as read)
  const handleConversationRead = useCallback(
    (event: any) => {
      const { conversationId: eventConversationId, userId, userName, userAvatar, readAt } = event.payload;
      
      // Only process if this is our conversation
      if (eventConversationId !== conversationId) return;
      
      queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), (old: any) => {
        const messages = old?.messages || [];

        return {
          ...old,
          messages: messages.map((msg: Message) => {
            // Mark all messages that don't belong to this user as read
            if (msg.senderId !== userId) {
              const readBy = msg.readBy || [];
              const alreadyRead = readBy.some((r) => r.userId === userId);
              
              return {
                ...msg,
                status: 'read',
                readBy: alreadyRead 
                  ? readBy 
                  : [...readBy, { userId, userName, userAvatar, readAt }],
              };
            }
            return msg;
          }),
        };
      });
    },
    [queryClient, conversationId]
  );

  // Setup listeners
  useEffect(() => {
    // Subscribe to this conversation on the realtime service
    const subscriptionId = realtimeService.subscribe(conversationId, {
      eventTypes: ['message:new', 'message:updated', 'message:deleted', 'message:status', 'read-receipt:new', 'conversation:read', 'unread-count:updated'],
    });

    // Add event listeners with proper type casting
    const newMessageId = realtimeService.addEventListener('message:new', handleNewMessage as any);
    const statusId = realtimeService.addEventListener('message:status', handleMessageStatus as any);
    const updateId = realtimeService.addEventListener('message:updated', handleMessageUpdate as any);
    const deleteId = realtimeService.addEventListener('message:deleted', handleMessageDelete as any);
    const readReceiptId = realtimeService.addEventListener('read-receipt:new', handleReadReceipt as any);
    const conversationReadId = realtimeService.addEventListener('conversation:read' as any, handleConversationRead as any);

    listenerIdsRef.current = [newMessageId, statusId, updateId, deleteId, readReceiptId, conversationReadId];

    // Cleanup on unmount
    return () => {
      realtimeService.unsubscribe(subscriptionId);
      listenerIdsRef.current.forEach((id) => {
        realtimeService.removeEventListener(id);
      });
      listenerIdsRef.current = [];
    };
  }, [conversationId, handleNewMessage, handleMessageStatus, handleMessageUpdate, handleMessageDelete, handleReadReceipt, handleConversationRead]);
}

/**
 * Hook to manually update a message status in the cache
 * Used by local components when they want to update UI immediately
 */
export function useUpdateMessageStatus(conversationId: string) {
  const queryClient = useQueryClient();

  return useCallback(
    (messageId: string, status: Message['status']) => {
      queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), (old: any) => {
        const messages = old?.messages || [];

        return {
          ...old,
          messages: messages.map((msg: Message) =>
            msg.id === messageId ? { ...msg, status } : msg
          ),
        };
      });
    },
    [queryClient, conversationId]
  );
}
