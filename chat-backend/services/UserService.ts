import User from '../Models/PostgreSQL/User';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Op } from 'sequelize';
import { JWT_SECRET } from '../Configs/vars';
import { TokenBody } from '../Models/TokenBody';

class UserService {
  async register(email: string, name: string, password: string) {
    const normalizedEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ where: { email: normalizedEmail } });
    if (existing) throw new Error('Email already exists');

    const password_hash = await bcrypt.hash(password, 10);
    const user = await User.create({ email: normalizedEmail, name, password_hash });

    return {
      id: user.id,
      email: user.email,
      name: user.name,
    };
  }

  async login(email: string, password: string) {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ where: { email: normalizedEmail } });
    if (!user) throw new Error('User not found');

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) throw new Error('Invalid password');

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role } as TokenBody,
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    };
  }

  async getById(id: string) {
    const user = await User.findByPk(id, {
      attributes: { exclude: ['password_hash'] },
    });
    return user;
  }

  async getByEmail(email: string) {
    const normalizedEmail = email.toLowerCase().trim();
    return User.findOne({ where: { email: normalizedEmail } });
  }

  async getAll(limit: number = 100, offset: number = 0, search?: string) {
    const where: any = {};
    
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const users = await User.findAll({
      where,
      attributes: { exclude: ['password_hash'] },
      limit: Math.min(limit, 100),
      offset,
      order: [['name', 'ASC']],
    });

    return users;
  }

  async searchUsers(query: string, limit: number = 20) {
    return User.findAll({
      where: {
        [Op.or]: [
          { name: { [Op.iLike]: `%${query}%` } },
          { email: { [Op.iLike]: `%${query}%` } },
        ],
      },
      attributes: { exclude: ['password_hash'] },
      limit: Math.min(limit, 50),
      order: [['name', 'ASC']],
    });
  }
}

export default new UserService();
