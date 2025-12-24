import { Request, Response } from 'express';
import MessageService from '../../services/MessageService';
import RealtimeService from '../../services/RealtimeService';
import { transformMessageForClient } from '../../utils/messageTransformer';

class MessageController {
  async createMessage(req: Request, res: Response) {
    try {
      const { conversation_id, type, content, reply_to_message_id, attachments } = req.body;

      if (!conversation_id || !type || !content) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const message = await MessageService.createMessage({
        conversationId: conversation_id,
        senderId: req.user!.id,
        type,
        content,
        replyToMessageId: reply_to_message_id,
        attachments,
      });

      // Broadcast new message event via WebSocket
      RealtimeService.broadcastNewMessage(conversation_id, message);

      // Update message status to 'sent' after broadcast
      if (message?.id) {
        RealtimeService.broadcastMessageStatus(conversation_id, message.id, 'sent');
      }

      res.status(201).json(message);
    } catch (err: any) {
      const status = err.message === 'Unauthorized' ? 403 : 400;
      res.status(status).json({ error: err.message });
    }
  }

  async getMessages(req: Request, res: Response) {
    try {
      const { conversation_id } = req.params;
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
      const cursor = req.query.cursor as string | undefined;

      const result = await MessageService.getConversationMessages(
        conversation_id,
        req.user!.id,
        limit,
        cursor
      );

      // Transform messages for frontend
      const transformed = result.messages.map(transformMessageForClient);

      res.json({
        messages: transformed,
        hasMore: result.hasMore,
        nextCursor: result.nextCursor,
      });
    } catch (err: any) {
      console.error('[MessageController] Error getting messages:', err.message);
      const status = err.message === 'Unauthorized' ? 403 : 400;
      res.status(status).json({ error: err.message });
    }
  }

  async updateMessage(req: Request, res: Response) {
    try {
      const { message_id } = req.params;
      const { content } = req.body;

      if (!content) {
        return res.status(400).json({ error: 'Content is required' });
      }

      const message = await MessageService.updateMessage(message_id, req.user!.id, content);
      
      // Broadcast message update event
      if (message?.conversation_id) {
        RealtimeService.broadcastMessageUpdate(message.conversation_id, message);
      }

      res.json(message);
    } catch (err: any) {
      const status = err.message === 'Unauthorized' ? 403 : 400;
      res.status(status).json({ error: err.message });
    }
  }

  async deleteMessage(req: Request, res: Response) {
    try {
      const { message_id } = req.params;
      
      // Get message details before deletion for broadcasting
      const message = await MessageService.getMessageById(message_id);
      
      await MessageService.deleteMessage(message_id, req.user!.id);
      
      // Broadcast message deletion event
      if (message?.conversation_id) {
        RealtimeService.broadcastMessageDelete(message.conversation_id, message_id);
      }

      res.json({ success: true });
    } catch (err: any) {
      const status = err.message === 'Unauthorized' ? 403 : 400;
      res.status(status).json({ error: err.message });
    }
  }
}

export default new MessageController();
