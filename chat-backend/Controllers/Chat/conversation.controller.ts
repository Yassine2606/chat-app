import { Request, Response } from 'express';
import ConversationService from '../../services/ConversationService';
import RealtimeService from '../../services/RealtimeService';

class ConversationController {
  async createOrGet(req: Request, res: Response) {
    try {
      const { user_id } = req.body;

      if (!user_id) {
        return res.status(400).json({ error: 'user_id is required' });
      }

      const conversation = await ConversationService.createOrGet(req.user!.id, user_id);
      
      // Broadcast conversation update to both users
      if (conversation) {
        const transformedChat = this.transformConversationToChat(conversation, req.user!.id);
        RealtimeService.broadcastConversationUpdate(
          conversation.id,
          transformedChat,
          [req.user!.id, user_id]
        );
      }

      res.status(201).json(conversation);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }

  async getConversation(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const conversation = await ConversationService.getConversationById(id);

      if (!conversation) {
        return res.status(404).json({ error: 'Conversation not found' });
      }

      // Verify user is part of conversation
      if (
        conversation.user1_id !== req.user!.id &&
        conversation.user2_id !== req.user!.id
      ) {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      res.json(conversation);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  async listConversations(req: Request, res: Response) {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
      const offset = parseInt(req.query.offset as string) || 0;

      const conversations = await ConversationService.getUserConversations(
        req.user!.id,
        limit,
        offset
      );

      res.json({
        conversations,
        count: conversations.length,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  async deleteConversation(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const conversation = await ConversationService.getConversationById(id);

      if (!conversation) {
        return res.status(404).json({ error: 'Conversation not found' });
      }

      await ConversationService.deleteConversation(id, req.user!.id);

      // Broadcast conversation deletion to both users
      const otherUserId =
        conversation.user1_id === req.user!.id ? conversation.user2_id : conversation.user1_id;
      RealtimeService.sendToUser(otherUserId, 'conversation:deleted', { conversationId: id });

      res.json({ success: true });
    } catch (err: any) {
      const status = err.message === 'Unauthorized' ? 403 : 400;
      res.status(status).json({ error: err.message });
    }
  }

  async createWithUsers(req: Request, res: Response) {
    try {
      const { user_ids } = req.body;

      if (!user_ids || !Array.isArray(user_ids)) {
        return res.status(400).json({ error: 'user_ids must be an array' });
      }

      if (user_ids.length === 0) {
        return res.status(400).json({ error: 'At least one user must be selected' });
      }

      const conversation = await ConversationService.createWithUsers(req.user!.id, user_ids);

      // Broadcast conversation creation to all involved users
      if (conversation) {
        const transformedChat = this.transformConversationToChat(conversation, req.user!.id);
        const allUserIds = [req.user!.id, ...user_ids];
        RealtimeService.broadcastConversationUpdate(conversation.id, transformedChat, allUserIds);
      }

      res.status(201).json(conversation);
    } catch (err: any) {
      const status = err.message.includes('not yet supported') ? 400 : 400;
      res.status(status).json({ error: err.message });
    }
  }

  /**
   * Transform conversation object to chat format for client
   */
  private transformConversationToChat(conversation: any, currentUserId: string): any {
    const otherUser =
      conversation.user1_id === currentUserId ? conversation.user2 : conversation.user1;

    const lastMessage =
      conversation.messages && conversation.messages.length > 0
        ? conversation.messages[0]
        : null;

    return {
      id: conversation.id,
      participantId: otherUser.id,
      participantName: otherUser.name,
      participantAvatar: otherUser.avatar,
      lastMessage: lastMessage?.content || undefined,
      lastMessageTimestamp: lastMessage ? new Date(lastMessage.created_at).getTime() : undefined,
      unreadCount: 0,
    };
  }
}

export default new ConversationController();
