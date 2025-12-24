import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Chat } from '@/models';
import { chatService } from '@/services';

const CHATS_QUERY_KEY = ['chats'];
const CHAT_QUERY_KEY = (chatId: string) => ['chat', chatId];

export function useChats(userId: string) {
  const query = useQuery({
    queryKey: CHATS_QUERY_KEY,
    queryFn: () => chatService.getChats(userId),
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  return query;
}

export function useChat(chatId: string, userId: string) {
  return useQuery({
    queryKey: CHAT_QUERY_KEY(chatId),
    queryFn: () => chatService.getChat(chatId, userId),
    enabled: !!chatId && !!userId,
    staleTime: 1000 * 60 * 5,
  });
}

export function useCreateChat() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ participantId, userId }: { participantId: string; userId: string }) =>
      chatService.getOrCreateChat(participantId, userId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: CHATS_QUERY_KEY,
      });
    },
  });
}

export function useCreateConversationWithUsers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userIds, userId }: { userIds: string[]; userId: string }) =>
      chatService.createConversationWithUsers(userIds, userId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: CHATS_QUERY_KEY,
      });
    },
  });
}

export function useDeleteChat() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (chatId: string) => chatService.deleteChat(chatId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: CHATS_QUERY_KEY,
      });
    },
  });
}
