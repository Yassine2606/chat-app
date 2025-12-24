import client from './client';
import { ConversationReadState } from '@/models';

class UnreadCountService {
  /**
   * Get total unread count across all conversations
   */
  async getTotalUnreadCount(): Promise<number> {
    const response = await client.get<{ success: boolean; totalUnread: number }>(
      '/unread-counts/total'
    );
    return response.data.totalUnread;
  }

  /**
   * Get unread counts for all conversations
   */
  async getConversationUnreadCounts(): Promise<ConversationReadState[]> {
    const response = await client.get<{
      success: boolean;
      unreadCounts: ConversationReadState[];
    }>('/unread-counts');
    return response.data.unreadCounts;
  }

  /**
   * Get unread count for a specific conversation
   */
  async getConversationUnreadCount(conversationId: string): Promise<number> {
    const response = await client.get<{
      success: boolean;
      conversationId: string;
      unreadCount: number;
    }>(`/unread-counts/${conversationId}`);
    return response.data.unreadCount;
  }

  /**
   * Recalculate unread count for a conversation (consistency check)
   */
  async recalculateUnreadCount(conversationId: string): Promise<number> {
    const response = await client.post<{
      success: boolean;
      conversationId: string;
      unreadCount: number;
    }>(`/unread-counts/${conversationId}/recalculate`);
    return response.data.unreadCount;
  }
}

export default new UnreadCountService();
