import { Router } from 'express';
import AuthController from '../Controllers/User/auth.controller';
import { isAuth } from '../Middlewares/isAuth';

const router = Router();

router.post('/register', AuthController.register.bind(AuthController));
router.post('/login', AuthController.login.bind(AuthController));
router.get('/profile', isAuth, AuthController.profile.bind(AuthController));
router.get('/users', isAuth, AuthController.getAllUsers.bind(AuthController));
router.get('/users/search', isAuth, AuthController.searchUsers.bind(AuthController));

export default router;
