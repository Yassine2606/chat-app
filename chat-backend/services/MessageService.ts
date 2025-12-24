import Message from '../Models/PostgreSQL/Message';
import MessageAttachment from '../Models/PostgreSQL/MessageAttachment';
import Conversation from '../Models/PostgreSQL/Conversation';
import UnreadCountService from './UnreadCountService';
import { Op } from 'sequelize';

interface CreateMessageInput {
  conversationId: string;
  senderId: string;
  type: 'text' | 'image' | 'audio';
  content: string;
  replyToMessageId?: string;
  attachments?: Array<{
    url: string;
    mime_type: string;
    size: number;
  }>;
}

class MessageService {
  async createMessage(input: CreateMessageInput) {
    // Verify conversation exists and user is part of it
    const conversation = await Conversation.findByPk(input.conversationId);
    if (!conversation) {
      throw new Error('Conversation not found');
    }

    if (
      conversation.user1_id !== input.senderId &&
      conversation.user2_id !== input.senderId
    ) {
      throw new Error('Unauthorized');
    }

    // Verify reply_to_message if provided
    if (input.replyToMessageId) {
      const replyTo = await Message.findByPk(input.replyToMessageId);
      if (!replyTo || replyTo.conversation_id !== input.conversationId) {
        throw new Error('Reply message not found in this conversation');
      }
    }

    // Create message
    const message = await Message.create({
      conversation_id: input.conversationId,
      sender_id: input.senderId,
      type: input.type,
      content: input.content,
      reply_to_message_id: input.replyToMessageId || null,
    });

    // Add attachments if provided
    if (input.attachments && input.attachments.length > 0) {
      await MessageAttachment.bulkCreate(
        input.attachments.map((att) => ({
          message_id: message.id,
          ...att,
        }))
      );
    }

    // Update unread count for recipient(s)
    await UnreadCountService.handleNewMessage(input.conversationId, message.id, input.senderId);

    return this.getMessageWithDetails(message.id);
  }

  async getMessageWithDetails(messageId: string) {
    return Message.findByPk(messageId, {
      include: [
        { association: 'sender', attributes: ['id', 'email', 'name'] },
        { association: 'attachments', attributes: ['id', 'url', 'mime_type', 'size'] },
        {
          association: 'reply_to',
          attributes: ['id', 'type', 'content', 'sender_id', 'created_at'],
          include: [
            { association: 'sender', attributes: ['id', 'email', 'name'] },
          ],
        },
        { 
          association: 'readReceipts', 
          attributes: ['user_id', 'read_at'],
          include: [
            { association: 'user', attributes: ['id', 'name'] },
          ],
        },
      ],
    });
  }

  async getMessageById(messageId: string) {
    return Message.findByPk(messageId);
  }

  async getConversationMessages(
    conversationId: string,
    userId: string,
    limit: number = 50,
    cursor?: string
  ) {
    // Verify conversation exists and user is part of it
    const conversation = await Conversation.findByPk(conversationId);
    if (!conversation) {
      throw new Error('Conversation not found');
    }

    if (
      conversation.user1_id !== userId &&
      conversation.user2_id !== userId
    ) {
      throw new Error('Unauthorized');
    }

    const where: any = { conversation_id: conversationId };

    // Cursor-based pagination (using created_at)
    if (cursor) {
      where.created_at = { [Op.lt]: new Date(cursor) };
    }

    const messages = await Message.findAll({
      where,
      include: [
        { association: 'sender', attributes: ['id', 'email', 'name'] },
        { association: 'attachments', attributes: ['id', 'url', 'mime_type', 'size'] },
        {
          association: 'reply_to',
          attributes: ['id', 'type', 'content', 'sender_id', 'created_at'],
          include: [
            { association: 'sender', attributes: ['id', 'email', 'name'] },
          ],
        },
        { 
          association: 'readReceipts', 
          attributes: ['user_id', 'read_at'],
          include: [
            { association: 'user', attributes: ['id', 'name'] },
          ],
        },
      ],
      order: [['created_at', 'DESC']],
      limit: limit + 1, // Fetch one extra to determine if there are more
    });

    const hasMore = messages.length > limit;
    const result = hasMore ? messages.slice(0, limit) : messages;

    return {
      messages: result,
      hasMore,
      nextCursor: result.length > 0 && result[result.length - 1].created_at 
        ? result[result.length - 1].created_at.toISOString() 
        : null,
    };
  }

  async deleteMessage(messageId: string, userId: string) {
    const message = await Message.findByPk(messageId);
    if (!message) {
      throw new Error('Message not found');
    }

    if (message.sender_id !== userId) {
      throw new Error('Unauthorized');
    }

    await message.destroy();
    return { success: true };
  }

  async updateMessage(messageId: string, userId: string, content: string) {
    const message = await Message.findByPk(messageId);
    if (!message) {
      throw new Error('Message not found');
    }

    if (message.sender_id !== userId) {
      throw new Error('Unauthorized');
    }

    message.content = content;
    await message.save();

    return this.getMessageWithDetails(message.id);
  }
}

export default new MessageService();
