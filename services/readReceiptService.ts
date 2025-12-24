import client from './client';
import { ReadReceipt, ReadReceiptResponse } from '@/models';

/**
 * Read receipts service
 * Handles marking messages as read and tracking read status
 */
export const readReceiptService = {
  // Mark a single message as read
  async markMessageAsRead(messageId: string): Promise<{ readAt: number }> {
    try {
      const response = await client.post(`/read-receipts/${messageId}/read`);
      return {
        readAt: new Date(response.data.readAt).getTime(),
      };
    } catch (error) {
      console.error('Failed to mark message as read:', error);
      throw error;
    }
  },

  // Mark all messages in a conversation as read
  async markConversationAsRead(conversationId: string): Promise<{ markedAsRead: number }> {
    try {
      const response = await client.post(
        `/read-receipts/conversation/${conversationId}/read-all`
      );
      return {
        markedAsRead: response.data.markedAsRead,
      };
    } catch (error) {
      console.error('Failed to mark conversation as read:', error);
      throw error;
    }
  },

  // Get read receipts for a message
  async getMessageReadReceipts(messageId: string): Promise<ReadReceiptResponse> {
    try {
      const response = await client.get(`/read-receipts/${messageId}/read-by`);
      return {
        count: response.data.count,
        readBy: (response.data.readBy || []).map((receipt: any) => ({
          userId: receipt.userId,
          userName: receipt.userName,
          userAvatar: receipt.userAvatar,
          readAt: new Date(receipt.readAt).getTime(),
        })),
      };
    } catch (error) {
      console.error('Failed to get read receipts:', error);
      throw error;
    }
  },

  // Batch mark messages as read (for performance)
  async markMessagesAsRead(messageIds: string[]): Promise<{ markedAsRead: number }> {
    if (messageIds.length === 0) {
      return { markedAsRead: 0 };
    }

    try {
      const results = await Promise.allSettled(
        messageIds.map((id) => this.markMessageAsRead(id))
      );

      const succeeded = results.filter((r) => r.status === 'fulfilled').length;
      return { markedAsRead: succeeded };
    } catch (error) {
      console.error('Failed to mark messages as read (batch):', error);
      throw error;
    }
  },
};
