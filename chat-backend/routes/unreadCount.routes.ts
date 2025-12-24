import { Router } from 'express';
import { isAuth } from '../Middlewares/isAuth';
import UnreadCountController from '../Controllers/Chat/unreadCount.controller';

const router = Router();

// Get total unread count across all conversations
router.get('/total', isAuth, UnreadCountController.getTotalUnreadCount.bind(UnreadCountController));

// Get unread counts for all conversations
router.get('/', isAuth, UnreadCountController.getConversationUnreadCounts.bind(UnreadCountController));

// Get unread count for specific conversation
router.get('/:conversation_id', isAuth, UnreadCountController.getConversationUnreadCount.bind(UnreadCountController));

// Force recalculate unread count for conversation
router.post('/:conversation_id/recalculate', isAuth, UnreadCountController.recalculateUnreadCount.bind(UnreadCountController));

export default router;
