import { Router } from 'express';
import { isAuth } from '../Middlewares/isAuth';
import ReadReceiptController from '../Controllers/Chat/readReceipt.controller';

const router = Router();

// Mark a message as read
router.post('/:message_id/read', isAuth, ReadReceiptController.markMessageAsRead.bind(ReadReceiptController));

// Get read receipts for a message
router.get('/:message_id/read-by', isAuth, ReadReceiptController.getReadReceipts.bind(ReadReceiptController));

// Mark entire conversation as read
router.post('/conversation/:conversation_id/read-all', isAuth, ReadReceiptController.markConversationAsRead.bind(ReadReceiptController));

export default router;
