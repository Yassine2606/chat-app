import { Router } from 'express';
import MessageController from '../Controllers/Chat/message.controller';
import { isAuth } from '../Middlewares/isAuth';

const router = Router();

router.post('/', isAuth, MessageController.createMessage.bind(MessageController));
router.get('/:conversation_id', isAuth, MessageController.getMessages.bind(MessageController));
router.patch('/:message_id', isAuth, MessageController.updateMessage.bind(MessageController));
router.delete('/:message_id', isAuth, MessageController.deleteMessage.bind(MessageController));

export default router;
