import { Op } from 'sequelize';
import Conversation from '../Models/PostgreSQL/Conversation';
import Message from '../Models/PostgreSQL/Message';
import User from '../Models/PostgreSQL/User';
import ConversationReadState from '../Models/PostgreSQL/ConversationReadState';
import UnreadCountService from './UnreadCountService';

class ConversationService {
  async createOrGet(user1_id: string, user2_id: string) {
    if (user1_id === user2_id) {
      throw new Error('Cannot create conversation with yourself');
    }

    // Ensure consistent ordering
    const [u1, u2] = user1_id < user2_id ? [user1_id, user2_id] : [user2_id, user1_id];

    // Try to find existing
    let conversation = await Conversation.findOne({
      where: {
        [Op.or]: [
          { user1_id: u1, user2_id: u2 },
          { user1_id: u2, user2_id: u1 },
        ],
      },
      include: [
        { association: 'user1', attributes: ['id', 'email', 'name'] },
        { association: 'user2', attributes: ['id', 'email', 'name'] },
      ],
    });

    if (conversation) {
      // Ensure read state exists for requesting user
      await UnreadCountService.initializeConversationReadState(conversation.id, user1_id);
      return conversation;
    }

    // Create new
    conversation = await Conversation.create({
      user1_id: u1,
      user2_id: u2,
    });

    // Initialize read states for both users
    await UnreadCountService.initializeConversationReadState(conversation.id, u1);
    await UnreadCountService.initializeConversationReadState(conversation.id, u2);

    return Conversation.findByPk(conversation.id, {
      include: [
        { association: 'user1', attributes: ['id', 'email', 'name'] },
        { association: 'user2', attributes: ['id', 'email', 'name'] },
      ],
    });
  }

  async getConversationById(id: string, userId?: string) {
    const conversation = await Conversation.findByPk(id, {
      include: [
        { association: 'user1', attributes: ['id', 'email', 'name'] },
        { association: 'user2', attributes: ['id', 'email', 'name'] },
      ],
    });

    if (!conversation || !userId) {
      return conversation;
    }

    // Attach unread count if userId provided
    const unreadCount = await UnreadCountService.getConversationUnreadCount(id, userId);
    return {
      ...(conversation as any).toJSON(),
      unreadCount,
    };
  }

  async getUserConversations(userId: string, limit: number = 50, offset: number = 0) {
    const conversations = await Conversation.findAll({
      where: {
        [Op.or]: [{ user1_id: userId }, { user2_id: userId }],
      },
      include: [
        { association: 'user1', attributes: ['id', 'email', 'name'] },
        { association: 'user2', attributes: ['id', 'email', 'name'] },
        {
          association: 'messages',
          separate: true,
          limit: 1,
          order: [['created_at', 'DESC']],
          include: [
            { association: 'sender', attributes: ['id', 'email', 'name'] },
          ],
        },
        {
          association: 'readStates',
          where: { user_id: userId },
          required: false,
          attributes: ['unread_count', 'last_read_at', 'last_read_message_id'],
        },
      ],
      order: [['updated_at', 'DESC']],
      limit,
      offset,
    });

    // Ensure read states exist and map to response
    const result = await Promise.all(
      conversations.map(async (conv) => {
        let readState = (conv as any).readStates?.[0];
        if (!readState) {
          await UnreadCountService.initializeConversationReadState(conv.id, userId);
          readState = await ConversationReadState.findOne({
            where: { conversation_id: conv.id, user_id: userId },
          });
        }

        const convData = (conv as any).toJSON();
        return {
          ...convData,
          unreadCount: readState?.unread_count || 0,
          lastReadAt: readState?.last_read_at,
        };
      })
    );

    return result;
  }

  async deleteConversation(id: string, userId: string) {
    const conversation = await Conversation.findByPk(id);
    if (!conversation) throw new Error('Conversation not found');

    // Check if user is part of conversation
    if (conversation.user1_id !== userId && conversation.user2_id !== userId) {
      throw new Error('Unauthorized');
    }

    await conversation.destroy();
    return { success: true };
  }

  async createWithUsers(initiatorId: string, userIds: string[]) {
    if (userIds.length === 0) {
      throw new Error('At least one user must be selected');
    }

    if (userIds.length > 1) {
      throw new Error('Group conversations not yet supported. Please select a single user.');
    }

    const selectedUserId = userIds[0];
    return this.createOrGet(initiatorId, selectedUserId);
  }
}

export default new ConversationService();
