import { Router } from 'express';
import ConversationController from '../Controllers/Chat/conversation.controller';
import { isAuth } from '../Middlewares/isAuth';

const router = Router();

router.post('/', isAuth, ConversationController.createOrGet.bind(ConversationController));
router.post('/create-with-users', isAuth, ConversationController.createWithUsers.bind(ConversationController));
router.get('/', isAuth, ConversationController.listConversations.bind(ConversationController));
router.get('/:id', isAuth, ConversationController.getConversation.bind(ConversationController));
router.delete('/:id', isAuth, ConversationController.deleteConversation.bind(ConversationController));

export default router;
