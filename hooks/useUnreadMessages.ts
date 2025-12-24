import { useEffect, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Chat } from '@/models';
import { realtimeService } from '@/services';
import { useAuthStore } from '@/lib';

const CHATS_QUERY_KEY = ['chats'];

/**
 * Hook that manages unread message counts with real-time synchronization
 * 
 * Uses BACKEND as single source of truth:
 * - Backend maintains ConversationReadState table with unread_count
 * - Real-time events broadcast unread count changes
 * - Frontend updates React Query cache based on backend events
 * - No client-side computation or state duplication
 */
export function useUnreadMessages() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const listenerIdsRef = useRef<string[]>([]);

  /**
   * Handle unread count updates from backend
   * Backend sends this event when:
   * - New message arrives (increment)
   * - User marks conversation as read (set to 0)
   */
  const handleUnreadCountUpdate = useCallback(
    (event: any) => {
      // Support both direct event type and wrapped event structure
      const eventType = event.type || event.payload?.type;
      if (eventType !== 'unread-count:updated') return;
      
      // Handle both event structures
      const conversationId = event.conversationId || event.payload?.conversationId;
      const unreadCount = event.unreadCount ?? event.payload?.unreadCount;

      if (!conversationId) return;

      // Update the specific chat in cache
      queryClient.setQueryData(CHATS_QUERY_KEY, (old: any) => {
        const chats = old || [];
        return chats.map((chat: Chat) =>
          chat.id === conversationId
            ? {
                ...chat,
                unreadCount,
                isRead: unreadCount === 0,
              }
            : chat
        );
      });
    },
    [queryClient]
  );

  /**
   * Setup event listener for unread count updates
   * Listen to both specific event type and generic wrapper
   */
  useEffect(() => {
    // Listen for direct unread-count:updated events
    const unreadCountId = realtimeService.addEventListener('unread-count:updated' as any, handleUnreadCountUpdate as any);
    
    // Also listen for generic read-state-update events (legacy support)
    const readStateId = realtimeService.addListener('read-state-update', handleUnreadCountUpdate as any);
    
    listenerIdsRef.current = [unreadCountId, readStateId];

    return () => {
      listenerIdsRef.current.forEach((id) => {
        realtimeService.removeEventListener(id);
      });
      // Also cleanup the generic listener
      realtimeService.removeListener('read-state-update', handleUnreadCountUpdate as any);
      listenerIdsRef.current = [];
    };
  }, [handleUnreadCountUpdate]);
}
