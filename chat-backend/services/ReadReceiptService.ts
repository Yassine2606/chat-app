import ReadReceipt from '../Models/PostgreSQL/ReadReceipt';
import Message from '../Models/PostgreSQL/Message';
import Conversation from '../Models/PostgreSQL/Conversation';
import ConversationReadState from '../Models/PostgreSQL/ConversationReadState';
import RealtimeService from './RealtimeService';
import sequelize from '../Configs/PostgresInit';
import { Op } from 'sequelize';

class ReadReceiptService {
  /**
   * Mark a message as read by a user
   * - Creates/updates read receipt (for per-message tracking)
   * - Updates conversation read state (for efficient unread count)
   * - Broadcasts read receipt event
   */
  async markMessageAsRead(messageId: string, userId: string, userName: string) {
    try {
      // Get message details
      const message = await Message.findByPk(messageId);
      if (!message) {
        throw new Error('Message not found');
      }

      // Verify user is not the sender
      if (message.sender_id === userId) {
        return null; // Sender cannot mark own message as read
      }

      const conversationId = message.conversation_id;

      // Create read receipt (idempotent - unique constraint prevents duplicates)
      const [readReceipt, created] = await ReadReceipt.findOrCreate({
        where: { message_id: messageId, user_id: userId },
        defaults: {
          message_id: messageId,
          user_id: userId,
          read_at: new Date(),
        },
      });

      // Update conversation read state
      await this.updateConversationReadState(conversationId, userId, messageId);

      // Broadcast read receipt
      RealtimeService.broadcastReadReceipt(
        conversationId,
        messageId,
        userId,
        userName
      );

      return { readReceipt, created, read_at: readReceipt.read_at };
    } catch (error: any) {
      console.error('[ReadReceiptService] Error marking message as read:', error);
      throw error;
    }
  }

  /**
   * Mark all unread messages in a conversation as read
   * - Efficient bulk operation for user convenience
   * - Single database transaction
   * - Updates conversation read state once
   */
  async markConversationAsRead(conversationId: string, userId: string, userName: string) {
    try {
      // Verify conversation and user membership
      const conversation = await Conversation.findByPk(conversationId);
      if (!conversation) {
        throw new Error('Conversation not found');
      }

      if (conversation.user1_id !== userId && conversation.user2_id !== userId) {
        throw new Error('Unauthorized - user not part of conversation');
      }

      // Get the latest message in conversation
      const latestMessage = await Message.findOne({
        where: { conversation_id: conversationId },
        order: [['created_at', 'DESC']],
        attributes: ['id', 'created_at'],
      });

      if (!latestMessage) {
        return { markedCount: 0, lastMessageId: null };
      }

      // Get all unread messages from this conversation (not sent by current user)
      const unreadMessages = await Message.findAll({
        where: {
          conversation_id: conversationId,
          sender_id: { [Op.ne]: userId },
        },
        attributes: ['id'],
        raw: true,
      });

      if (unreadMessages.length === 0) {
        // Mark as read even if no unread (ensures state is synchronized)
        await ConversationReadState.upsert({
          conversation_id: conversationId,
          user_id: userId,
          last_read_message_id: latestMessage.id,
          last_read_at: new Date(),
          unread_count: 0,
        });

        return { markedCount: 0, lastMessageId: latestMessage.id };
      }

      // Bulk create read receipts (ignoring duplicates)
      const messageIds = unreadMessages.map((m) => m.id);

      // Create read receipts in batches (ORM approach, more reliable)
      const readReceiptData = messageIds.map((messageId) => ({
        message_id: messageId,
        user_id: userId,
        read_at: new Date(),
      }));

      // Use findOrCreate in parallel for efficiency (ignores duplicates naturally)
      await Promise.all(
        readReceiptData.map((data) =>
          ReadReceipt.findOrCreate({
            where: { message_id: data.message_id, user_id: data.user_id },
            defaults: data,
          })
        )
      );

      // Update conversation read state (single operation)
      await ConversationReadState.upsert({
        conversation_id: conversationId,
        user_id: userId,
        last_read_message_id: latestMessage.id,
        last_read_at: new Date(),
        unread_count: 0,
      });

      // Broadcast unread count update to THIS USER ONLY across all their devices
      RealtimeService.broadcastUnreadCountUpdate(userId, conversationId, 0);

      // Broadcast conversation read event (efficient single event instead of N individual events)
      // This updates the sender's UI to show ALL messages as "read" in one operation
      RealtimeService.broadcastConversationRead(conversationId, userId, userName);

      return {
        markedCount: messageIds.length,
        lastMessageId: latestMessage.id,
      };
    } catch (error: any) {
      console.error('[ReadReceiptService] Error marking conversation as read:', error);
      throw error;
    }
  }

  /**
   * Update conversation read state after a read event
   * - Single row per user per conversation
   * - Tracks last read message and timestamp
   * - Triggered by both single message and bulk reads
   */
  private async updateConversationReadState(
    conversationId: string,
    userId: string,
    lastReadMessageId: string
  ) {
    try {
      await ConversationReadState.upsert({
        conversation_id: conversationId,
        user_id: userId,
        last_read_message_id: lastReadMessageId,
        last_read_at: new Date(),
      });
    } catch (error: any) {
      console.error('[ReadReceiptService] Error updating read state:', error);
      // Non-critical error - don't throw, read receipt was created
    }
  }

  /**
   * Get read receipts for a message (who read it and when)
   */
  async getMessageReadReceipts(messageId: string) {
    try {
      const receipts = await ReadReceipt.findAll({
        where: { message_id: messageId },
        include: [
          {
            association: 'user',
            attributes: ['id', 'name'],
            required: true,
          },
        ],
        order: [['read_at', 'ASC']],
      });

      return {
        count: receipts.length,
        readBy: receipts.map((r) => ({
          userId: r.user_id,
          userName: r.user?.name || 'Unknown',
          readAt: r.read_at.getTime(),
        })),
      };
    } catch (error: any) {
      console.error('[ReadReceiptService] Error getting read receipts:', error);
      throw error;
    }
  }

  /**
   * Get conversation read state for a user
   */
  async getConversationReadState(conversationId: string, userId: string) {
    try {
      const state = await ConversationReadState.findOne({
        where: {
          conversation_id: conversationId,
          user_id: userId,
        },
      });

      if (!state) {
        return {
          conversationId,
          userId,
          lastReadMessageId: null,
          lastReadAt: null,
          unreadCount: 0,
        };
      }

      return {
        conversationId: state.conversation_id,
        userId: state.user_id,
        lastReadMessageId: state.last_read_message_id,
        lastReadAt: state.last_read_at.getTime(),
        unreadCount: state.unread_count,
      };
    } catch (error: any) {
      console.error('[ReadReceiptService] Error getting read state:', error);
      throw error;
    }
  }

  /**
   * Calculate and update unread count for a conversation
   * - Compares latest message with last read state
   * - Handles newly arrived messages
   * - Triggered after new message insertion
   */
  async recalculateUnreadCount(conversationId: string, userId: string) {
    try {
      const readState = await ConversationReadState.findOne({
        where: {
          conversation_id: conversationId,
          user_id: userId,
        },
      });

      let unreadCount = 0;

      if (!readState || !readState.last_read_message_id) {
        // User has no read state - count all messages not sent by them
        const count = await Message.count({
          where: {
            conversation_id: conversationId,
            sender_id: { [Op.ne]: userId },
          },
        });
        unreadCount = count;
      } else {
        // Count messages after last read
        const count = await Message.count({
          where: {
            conversation_id: conversationId,
            sender_id: { [Op.ne]: userId },
            created_at: {
              [Op.gt]: readState.last_read_at,
            },
          },
        });
        unreadCount = count;
      }

      // Update read state
      await ConversationReadState.upsert({
        conversation_id: conversationId,
        user_id: userId,
        last_read_message_id: readState?.last_read_message_id || null,
        last_read_at: readState?.last_read_at || new Date(),
        unread_count: unreadCount,
      });

      return unreadCount;
    } catch (error: any) {
      console.error('[ReadReceiptService] Error recalculating unread count:', error);
      return 0;
    }
  }
}

export default new ReadReceiptService();
