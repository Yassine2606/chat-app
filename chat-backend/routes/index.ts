import { Router } from 'express';
import authRoutes from './auth.routes';
import conversationRoutes from './conversation.routes';
import messageRoutes from './message.routes';
import readReceiptRoutes from './readReceipt.routes';
import unreadCountRoutes from './unreadCount.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/conversations', conversationRoutes);
router.use('/messages', messageRoutes);
router.use('/read-receipts', readReceiptRoutes);
router.use('/unread-counts', unreadCountRoutes);

export default router;
