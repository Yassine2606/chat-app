import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect } from 'react';
import unreadCountService from '@/services/unreadCountService';
import realtimeService from '@/services/realtimeService';
import client from '@/services/client';
import { ConversationReadState, RealtimeReadEvent } from '@/models';

const UNREAD_COUNT_QUERY_KEYS = {
  all: ['unreadCounts'] as const,
  total: () => [...UNREAD_COUNT_QUERY_KEYS.all, 'total'] as const,
  conversation: (conversationId: string) =>
    [...UNREAD_COUNT_QUERY_KEYS.all, 'conversation', conversationId] as const,
  all: () => [...UNREAD_COUNT_QUERY_KEYS.all, 'all'] as const,
};

/**
 * Hook for fetching total unread count across all conversations
 */
export function useTotalUnreadCount() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: UNREAD_COUNT_QUERY_KEYS.total(),
    queryFn: () => unreadCountService.getTotalUnreadCount(),
    staleTime: 10 * 1000, // 10 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
  });

  // Listen for real-time total unread updates
  useEffect(() => {
    const handleEvent = (event: any) => {
      if (event.type === 'total-unread:updated') {
        queryClient.setQueryData(
          UNREAD_COUNT_QUERY_KEYS.total(),
          event.payload.totalUnread
        );
      }
    };

    realtimeService.addListener('read-state-update', handleEvent as any);

    return () => {
      realtimeService.removeListener('read-state-update', handleEvent as any);
    };
  }, [queryClient]);

  return query;
}

/**
 * Hook for fetching unread counts for all conversations
 */
export function useConversationUnreadCounts() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: UNREAD_COUNT_QUERY_KEYS.all(),
    queryFn: () => unreadCountService.getConversationUnreadCounts(),
    staleTime: 10 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  // Listen for real-time unread count updates
  useEffect(() => {
    const handleEvent = (event: any) => {
      if (event.type === 'unread-count:updated') {
        const conversationId = event.payload.conversationId;
        const unreadCount = event.payload.unreadCount;

        // Update specific conversation count
        queryClient.setQueryData(
          UNREAD_COUNT_QUERY_KEYS.conversation(conversationId),
          unreadCount
        );

        // Update all counts list
        queryClient.setQueryData(
          UNREAD_COUNT_QUERY_KEYS.all(),
          (old: ConversationReadState[] | undefined) => {
            if (!old) return old;
            return old.map((item) =>
              item.conversationId === conversationId
                ? { ...item, unreadCount }
                : item
            );
          }
        );
      }
    };

    realtimeService.addListener('read-state-update', handleEvent as any);

    return () => {
      realtimeService.removeListener('read-state-update', handleEvent as any);
    };
  }, [queryClient]);

  return query;
}

/**
 * Hook for fetching unread count for a specific conversation
 */
export function useConversationUnreadCount(conversationId: string) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: UNREAD_COUNT_QUERY_KEYS.conversation(conversationId),
    queryFn: () => unreadCountService.getConversationUnreadCount(conversationId),
    enabled: !!conversationId,
    staleTime: 10 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  // Listen for real-time unread count updates
  useEffect(() => {
    const handleEvent = (event: any) => {
      if (
        event.type === 'unread-count:updated' &&
        event.payload.conversationId === conversationId
      ) {
        queryClient.setQueryData(
          UNREAD_COUNT_QUERY_KEYS.conversation(conversationId),
          event.payload.unreadCount
        );
      }
    };

    realtimeService.addListener('read-state-update', handleEvent as any);

    return () => {
      realtimeService.removeListener('read-state-update', handleEvent as any);
    };
  }, [conversationId, queryClient]);

  return query;
}
