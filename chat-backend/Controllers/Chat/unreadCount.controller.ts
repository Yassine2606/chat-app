import { Request, Response } from 'express';
import UnreadCountService from '../../services/UnreadCountService';

/**
 * Unread Count Controller - Handles unread count queries and management
 */
class UnreadCountController {
  /**
   * Get total unread count across all conversations for current user
   */
  async getTotalUnreadCount(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const totalUnread = await UnreadCountService.getUserTotalUnreadCount(userId);

      res.json({
        success: true,
        totalUnread,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Get unread counts for all conversations
   */
  async getConversationUnreadCounts(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const counts = await UnreadCountService.getUserConversationUnreadCounts(userId);

      res.json({
        success: true,
        unreadCounts: counts,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Get unread count for a specific conversation
   */
  async getConversationUnreadCount(req: Request, res: Response) {
    try {
      const { conversation_id } = req.params;
      const userId = req.user!.id;

      if (!conversation_id) {
        return res.status(400).json({ error: 'conversation_id is required' });
      }

      const unreadCount = await UnreadCountService.getConversationUnreadCount(
        conversation_id,
        userId
      );

      res.json({
        success: true,
        conversationId: conversation_id,
        unreadCount,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Recalculate unread count for a conversation (consistency check)
   */
  async recalculateUnreadCount(req: Request, res: Response) {
    try {
      const { conversation_id } = req.params;
      const userId = req.user!.id;

      if (!conversation_id) {
        return res.status(400).json({ error: 'conversation_id is required' });
      }

      const unreadCount = await UnreadCountService.recalculateConversationUnreadCount(
        conversation_id,
        userId
      );

      res.json({
        success: true,
        conversationId: conversation_id,
        unreadCount,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
}

export default new UnreadCountController();
