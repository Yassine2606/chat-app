import { Request, Response } from 'express';
import UserService from '../../services/UserService';

class AuthController {
  async register(req: Request, res: Response) {
    try {
      const { email, name, password } = req.body;

      if (!email || !name || !password) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const user = await UserService.register(email, name, password);
      res.status(201).json(user);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }

  async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: 'Missing email or password' });
      }

      const result = await UserService.login(email, password);
      res.json(result);
    } catch (err: any) {
      res.status(401).json({ error: err.message });
    }
  }

  async profile(req: Request, res: Response) {
    try {
      const user = await UserService.getById(req.user!.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(user);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  async getAllUsers(req: Request, res: Response) {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
      const offset = parseInt(req.query.offset as string) || 0;
      const search = req.query.search as string | undefined;

      const users = await UserService.getAll(limit, offset, search);
      const filtered = users.filter(u => u.id !== req.user!.id);

      res.json({
        users: filtered,
        count: filtered.length,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  async searchUsers(req: Request, res: Response) {
    try {
      const query = req.query.q as string;

      if (!query || query.length < 2) {
        return res.status(400).json({ error: 'Query must be at least 2 characters' });
      }

      const users = await UserService.searchUsers(query, 20);
      const filtered = users.filter(u => u.id !== req.user!.id);

      res.json({
        users: filtered,
        count: filtered.length,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
}

export default new AuthController();
