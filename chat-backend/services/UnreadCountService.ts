import Conversation from '../Models/PostgreSQL/Conversation';
import Message from '../Models/PostgreSQL/Message';
import ConversationReadState from '../Models/PostgreSQL/ConversationReadState';
import RealtimeService from './RealtimeService';
import sequelize from '../Configs/PostgresInit';
import { Op } from 'sequelize';

class UnreadCountService {
  /**
   * Get total unread count across all conversations for a user
   */
  async getUserTotalUnreadCount(userId: string): Promise<number> {
    try {
      const result = await ConversationReadState.findAll({
        where: { user_id: userId },
        attributes: [
          [sequelize.fn('COALESCE', sequelize.fn('SUM', sequelize.col('unread_count')), 0), 'total'],
        ],
        raw: true,
      });

      return (result[0] as any)?.total || 0;
    } catch (error: any) {
      console.error('[UnreadCountService] Error getting total unread count:', error);
      return 0;
    }
  }

  /**
   * Get unread counts for all conversations a user is in
   */
  async getUserConversationUnreadCounts(userId: string) {
    try {
      const readStates = await ConversationReadState.findAll({
        where: { user_id: userId },
        attributes: ['conversation_id', 'unread_count', 'last_read_at'],
      });

      return readStates.map((rs) => ({
        conversationId: rs.conversation_id,
        unreadCount: rs.unread_count,
        lastReadAt: rs.last_read_at?.getTime() || null,
      }));
    } catch (error: any) {
      console.error('[UnreadCountService] Error getting conversation unread counts:', error);
      return [];
    }
  }

  /**
   * Get unread count for a specific conversation
   */
  async getConversationUnreadCount(conversationId: string, userId: string): Promise<number> {
    try {
      const readState = await ConversationReadState.findOne({
        where: {
          conversation_id: conversationId,
          user_id: userId,
        },
      });

      return readState?.unread_count || 0;
    } catch (error: any) {
      console.error('[UnreadCountService] Error getting conversation unread count:', error);
      return 0;
    }
  }

  /**
   * Initialize read state for a user when they join/create a conversation
   * All messages are initially unread
   */
  async initializeConversationReadState(conversationId: string, userId: string) {
    try {
      // Check if already exists
      const existing = await ConversationReadState.findOne({
        where: {
          conversation_id: conversationId,
          user_id: userId,
        },
      });

      if (existing) {
        return existing;
      }

      // Count all messages not sent by this user
      const unreadCount = await Message.count({
        where: {
          conversation_id: conversationId,
          sender_id: { [Op.ne]: userId },
        },
      });

      // Create initial read state
      const readState = await ConversationReadState.create({
        conversation_id: conversationId,
        user_id: userId,
        last_read_message_id: null,
        last_read_at: new Date(),
        unread_count: unreadCount,
      });

      return readState;
    } catch (error: any) {
      console.error('[UnreadCountService] Error initializing read state:', error);
      throw error;
    }
  }

  /**
   * Handle new message arrival - increment unread count for recipient
   * Called immediately after message creation
   */
  async handleNewMessage(conversationId: string, messageId: string, senderId: string) {
    try {
      const conversation = await Conversation.findByPk(conversationId);
      if (!conversation) return;

      // Determine recipient
      const recipientId = conversation.user1_id === senderId ? conversation.user2_id : conversation.user1_id;

      // Check if read state exists for recipient
      let readState = await ConversationReadState.findOne({
        where: {
          conversation_id: conversationId,
          user_id: recipientId,
        },
      });

      if (!readState) {
        // Initialize if doesn't exist
        readState = await this.initializeConversationReadState(conversationId, recipientId);
      }

      // Increment unread count
      readState.unread_count = (readState.unread_count || 0) + 1;
      await readState.save();

      // Broadcast unread count update to recipient across all their devices
      RealtimeService.broadcastUnreadCountUpdate(
        recipientId,
        conversationId,
        readState.unread_count
      );

      return readState;
    } catch (error: any) {
      console.error('[UnreadCountService] Error handling new message:', error);
      // Non-critical error
      return null;
    }
  }

  /**
   * Force recalculate unread count for a conversation
   * Used for consistency checks and after deletions
   */
  async recalculateConversationUnreadCount(conversationId: string, userId: string) {
    try {
      const readState = await ConversationReadState.findOne({
        where: {
          conversation_id: conversationId,
          user_id: userId,
        },
      });

      if (!readState) {
        // Initialize if doesn't exist
        await this.initializeConversationReadState(conversationId, userId);
        return;
      }

      // Calculate unread count
      let unreadCount = 0;

      if (!readState.last_read_message_id) {
        // No messages read yet - count all not from sender
        unreadCount = await Message.count({
          where: {
            conversation_id: conversationId,
            sender_id: { [Op.ne]: userId },
          },
        });
      } else {
        // Count messages created after last read timestamp
        unreadCount = await Message.count({
          where: {
            conversation_id: conversationId,
            sender_id: { [Op.ne]: userId },
            created_at: {
              [Op.gt]: readState.last_read_at,
            },
          },
        });
      }

      readState.unread_count = unreadCount;
      await readState.save();

      return unreadCount;
    } catch (error: any) {
      console.error('[UnreadCountService] Error recalculating unread count:', error);
      return 0;
    }
  }

  /**
   * Bulk initialize read states for new users or after data migration
   */
  async initializeAllReadStates() {
    try {
      // Get all conversations
      const conversations = await Conversation.findAll({
        attributes: ['id', 'user1_id', 'user2_id'],
      });

      for (const conv of conversations) {
        for (const userId of [conv.user1_id, conv.user2_id]) {
          const existing = await ConversationReadState.findOne({
            where: {
              conversation_id: conv.id,
              user_id: userId,
            },
          });

          if (!existing) {
            await this.initializeConversationReadState(conv.id, userId);
          }
        }
      }
    } catch (error: any) {
      console.error('[UnreadCountService] Error initializing all read states:', error);
      throw error;
    }
  }
}

export default new UnreadCountService();
