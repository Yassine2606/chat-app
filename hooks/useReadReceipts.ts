import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { readReceiptService, unreadCountService } from '@/services';

const READ_RECEIPTS_QUERY_KEY = (messageId: string) => ['readReceipts', messageId];
const CONVERSATION_READ_KEY = (conversationId: string) => ['conversationRead', conversationId];
const UNREAD_COUNT_KEY = (conversationId: string) => ['unreadCounts', 'conversation', conversationId];

/**
 * Hook to get read receipts for a specific message
 */
export function useMessageReadReceipts(messageId: string) {
  return useQuery({
    queryKey: READ_RECEIPTS_QUERY_KEY(messageId),
    queryFn: () => readReceiptService.getMessageReadReceipts(messageId),
    staleTime: 1000 * 30, // 30 seconds
    gcTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Hook to mark a message as read
 */
export function useMarkMessageAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (messageId: string) => readReceiptService.markMessageAsRead(messageId),
    onSuccess: (data, messageId) => {
      // Invalidate read receipts for this message
      queryClient.invalidateQueries({
        queryKey: READ_RECEIPTS_QUERY_KEY(messageId),
      });
    },
  });
}

/**
 * Hook to mark all messages in a conversation as read
 * Also updates unread count via real-time
 */
export function useMarkConversationAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (conversationId: string) =>
      readReceiptService.markConversationAsRead(conversationId),
    retry: 2, // Retry twice on failure
    retryDelay: 1000, // Wait 1 second between retries
    onSuccess: (data, conversationId) => {
      // Optimistically set unread count to 0
      queryClient.setQueryData(
        UNREAD_COUNT_KEY(conversationId),
        0
      );

      // Invalidate conversation read query
      queryClient.invalidateQueries({
        queryKey: CONVERSATION_READ_KEY(conversationId),
      });
    },
    onError: (error: any) => {
      // Silently fail - real-time sync will handle eventual consistency
      console.warn('[useMarkConversationAsRead] Failed after retries:', error.message);
    },
  });
}

/**
 * Hook to mark multiple messages as read (batch operation)
 */
export function useMarkMessagesAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (messageIds: string[]) => readReceiptService.markMessagesAsRead(messageIds),
    onSuccess: () => {
      // Invalidate all read receipt queries
      queryClient.invalidateQueries({
        queryKey: ['readReceipts'],
      });
    },
  });
}
