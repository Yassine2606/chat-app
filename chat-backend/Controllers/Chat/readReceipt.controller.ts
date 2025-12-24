import { Request, Response } from 'express';
import ReadReceiptService from '../../services/ReadReceiptService';

/**
 * Read Receipt Controller - Handles message read receipts
 * 
 * Read receipts are:
 * 1. Persisted to database
 * 2. Broadcasted in real-time to conversation members
 */
class ReadReceiptController {
  /**
   * Mark a single message as read
   */
  async markMessageAsRead(req: Request, res: Response) {
    try {
      const { message_id } = req.params;
      const userId = req.user!.id;
      const userName = req.user!.name || 'User';

      if (!message_id) {
        return res.status(400).json({ error: 'message_id is required' });
      }

      const result = await ReadReceiptService.markMessageAsRead(
        message_id,
        userId,
        userName
      );

      if (!result) {
        return res.status(400).json({ 
          error: 'Cannot mark own message as read',
          success: false 
        });
      }

      res.json({
        success: true,
        readAt: result.read_at.getTime(),
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Mark all messages in a conversation as read
   */
  async markConversationAsRead(req: Request, res: Response) {
    try {
      const { conversation_id } = req.params;
      const userId = req.user!.id;
      const userName = req.user!.name || 'User';

      if (!conversation_id) {
        return res.status(400).json({ error: 'conversation_id is required' });
      }

      const result = await ReadReceiptService.markConversationAsRead(
        conversation_id,
        userId,
        userName
      );

      res.json({
        success: true,
        markedAsRead: result.markedCount,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  /**
   * Get read receipts for a message
   */
  async getReadReceipts(req: Request, res: Response) {
    try {
      const { message_id } = req.params;

      if (!message_id) {
        return res.status(400).json({ error: 'message_id is required' });
      }

      const result = await ReadReceiptService.getMessageReadReceipts(message_id);

      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
}

export default new ReadReceiptController();