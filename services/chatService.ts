import { Chat } from '@/models';
import client from './client';

/**
 * Transform backend conversation to frontend chat model
 * Backend provides unread count via ConversationReadState table
 */
function transformConversationToChat(
  conversation: any,
  currentUserId: string
): Chat {
  // Get the other user (not the current user)
  const otherUser =
    conversation.user1_id === currentUserId
      ? conversation.user2
      : conversation.user1;

  // Get the last message if available
  const lastMessage =
    conversation.messages && conversation.messages.length > 0
      ? conversation.messages[0]
      : null;

  // Backend provides unreadCount from ConversationReadState join
  const unreadCount = conversation.unreadCount ?? 0;

  // Extract message text - handle both 'content' (DB) and 'text' (transformed) fields
  let messageText: string | undefined;
  if (lastMessage) {
    messageText = lastMessage.text || lastMessage.content;
    // For non-text messages, show type indicator
    if (!messageText && lastMessage.type) {
      messageText = `[${lastMessage.type.toUpperCase()}]`;
    }
  }

  return {
    id: conversation.id,
    participantId: otherUser.id,
    participantName: otherUser.name,
    participantAvatar: otherUser.avatar,
    lastMessage: messageText,
    lastMessageTimestamp: lastMessage
      ? new Date(lastMessage.created_at || lastMessage.createdAt).getTime()
      : undefined,
    unreadCount,
    isRead: unreadCount === 0,
  };
}

export const chatService = {
  /**
   * Get all conversations for current user, sorted by last message timestamp
   * Includes unread counts if backend provides them
   */
  async getChats(
    currentUserId: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<Chat[]> {
    const response = await client.get('/conversations', {
      params: { limit, offset },
    });
    const chats = response.data.conversations.map((conv: any) =>
      transformConversationToChat(conv, currentUserId)
    );
    // Sort by most recent message first
    return chats.sort(
      (a: Chat, b: Chat) => (b.lastMessageTimestamp || 0) - (a.lastMessageTimestamp || 0)
    );
  },

  /**
   * Get a specific conversation
   */
  async getChat(conversationId: string, currentUserId: string): Promise<Chat> {
    const response = await client.get(`/conversations/${conversationId}`);
    return transformConversationToChat(response.data, currentUserId);
  },

  /**
   * Create or get a conversation with a user
   */
  async getOrCreateChat(
    participantId: string,
    currentUserId: string
  ): Promise<Chat> {
    const response = await client.post('/conversations', {
      user_id: participantId,
    });
    return transformConversationToChat(response.data, currentUserId);
  },

  /**
   * Create a conversation with a list of users (for group conversations)
   */
  async createConversationWithUsers(
    userIds: string[],
    currentUserId: string
  ): Promise<Chat> {
    const response = await client.post('/conversations/create-with-users', {
      user_ids: userIds,
    });
    return transformConversationToChat(response.data, currentUserId);
  },

  /**
   * Delete a conversation
   */
  async deleteChat(conversationId: string): Promise<void> {
    await client.delete(`/conversations/${conversationId}`);
  },

  /**
   * Mark a conversation as read
   * Call this when user opens a conversation
   */
  async markAsRead(conversationId: string): Promise<void> {
    try {
      await client.post(`/conversations/${conversationId}/mark-read`);
    } catch (error) {
      // Silently fail if endpoint doesn't exist yet
      console.debug('[ChatService] mark-read endpoint not available');
    }
  },
};

