import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Message } from '@/models';
import { messageService } from '@/services';
import { useAuthStore } from '@/lib';

const MESSAGES_QUERY_KEY = (conversationId: string) => ['messages', conversationId];

export function useMessages(conversationId: string, limit: number = 30) {
  return useQuery({
    queryKey: MESSAGES_QUERY_KEY(conversationId),
    queryFn: () => messageService.getMessages(conversationId, limit),
    enabled: !!conversationId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useSendMessage(conversationId: string) {
  const queryClient = useQueryClient();
  const currentUserId = useAuthStore((state) => state.user?.id);
  const currentUserName = useAuthStore((state) => state.user?.name);

  return useMutation({
    mutationFn: (data: { text: string; replyToId?: string }) =>
      messageService.sendMessage(conversationId, data.text, data.replyToId),

    onMutate: async (newMessage) => {
      // Cancel outgoing queries
      await queryClient.cancelQueries({
        queryKey: MESSAGES_QUERY_KEY(conversationId),
      });

      // Get previous data
      const previousData = queryClient.getQueryData(MESSAGES_QUERY_KEY(conversationId));

      // Create optimistic message with actual current user ID
      const optimisticMessage: Message = {
        id: `optimistic-${Date.now()}`,
        text: newMessage.text,
        senderId: currentUserId || 'current-user',
        senderName: currentUserName || 'You',
        timestamp: Date.now(),
        status: 'sending',
        type: 'text',
        isOptimistic: true,
        replyTo: newMessage.replyToId
          ? {
              messageId: newMessage.replyToId,
              senderName: '',
              type: 'text',
            }
          : undefined,
      };

      // Update cache with optimistic message
      queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), (old: any) => ({
        ...old,
        messages: [optimisticMessage, ...(old?.messages || [])],
      }));

      return { previousData };
    },

    onError: (error, variables, context) => {
      // Rollback on error
      if (context?.previousData) {
        queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), context.previousData);
      }
    },

    onSuccess: (data) => {
      // Update cache with real message
      queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), (old: any) => {
        const messages = old?.messages || [];
        // Replace optimistic message with real one
        return {
          ...old,
          messages: messages.map((msg: Message) =>
            msg.isOptimistic ? data : msg
          ),
        };
      });
    },
  });
}

export function useSendImage(conversationId: string) {
  const queryClient = useQueryClient();
  const currentUserId = useAuthStore((state) => state.user?.id);
  const currentUserName = useAuthStore((state) => state.user?.name);

  return useMutation({
    mutationFn: (data: { imageUri: string; mimeType: string; replyToId?: string }) =>
      messageService.sendImage(conversationId, data.imageUri, data.mimeType, data.replyToId),

    onMutate: async (newMessage) => {
      await queryClient.cancelQueries({
        queryKey: MESSAGES_QUERY_KEY(conversationId),
      });

      const previousData = queryClient.getQueryData(MESSAGES_QUERY_KEY(conversationId));

      const optimisticMessage: Message = {
        id: `optimistic-${Date.now()}`,
        senderId: currentUserId || 'current-user',
        senderName: currentUserName || 'You',
        timestamp: Date.now(),
        status: 'sending',
        type: 'image',
        mediaUrl: newMessage.imageUri,
        isOptimistic: true,
      };

      queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), (old: any) => ({
        ...old,
        messages: [optimisticMessage, ...(old?.messages || [])],
      }));

      return { previousData };
    },

    onError: (error, variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), context.previousData);
      }
    },

    onSuccess: (data) => {
      queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), (old: any) => {
        const messages = old?.messages || [];
        return {
          ...old,
          messages: messages.map((msg: Message) =>
            msg.isOptimistic ? data : msg
          ),
        };
      });
    },
  });
}

export function useSendAudio(conversationId: string) {
  const queryClient = useQueryClient();
  const currentUserId = useAuthStore((state) => state.user?.id);
  const currentUserName = useAuthStore((state) => state.user?.name);

  return useMutation({
    mutationFn: (data: { audioUri: string; duration: number; replyToId?: string }) =>
      messageService.sendAudio(conversationId, data.audioUri, data.duration, data.replyToId),

    onMutate: async (newMessage) => {
      await queryClient.cancelQueries({
        queryKey: MESSAGES_QUERY_KEY(conversationId),
      });

      const previousData = queryClient.getQueryData(MESSAGES_QUERY_KEY(conversationId));

      const optimisticMessage: Message = {
        id: `optimistic-${Date.now()}`,
        senderId: currentUserId || 'current-user',
        senderName: currentUserName || 'You',
        timestamp: Date.now(),
        status: 'sending',
        type: 'audio',
        mediaUrl: newMessage.audioUri,
        mediaDuration: newMessage.duration,
        isOptimistic: true,
      };

      queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), (old: any) => ({
        ...old,
        messages: [optimisticMessage, ...(old?.messages || [])],
      }));

      return { previousData };
    },

    onError: (error, variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), context.previousData);
      }
    },

    onSuccess: (data) => {
      queryClient.setQueryData(MESSAGES_QUERY_KEY(conversationId), (old: any) => {
        const messages = old?.messages || [];
        return {
          ...old,
          messages: messages.map((msg: Message) =>
            msg.isOptimistic ? data : msg
          ),
        };
      });
    },
  });
}

export function useDeleteMessage(conversationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (messageId: string) => messageService.deleteMessage(conversationId, messageId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: MESSAGES_QUERY_KEY(conversationId),
      });
    },
  });
}

export function useEditMessage(conversationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { messageId: string; text: string }) =>
      messageService.editMessage(conversationId, data.messageId, data.text),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: MESSAGES_QUERY_KEY(conversationId),
      });
    },
  });
}
