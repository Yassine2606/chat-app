import client from './client';
import { User, AuthResponse } from '@/models';

export const authService = {
  async register(email: string, name: string, password: string): Promise<User> {
    const response = await client.post<User>('/auth/register', {
      email,
      name,
      password,
    });
    return response.data;
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await client.post<AuthResponse>('/auth/login', {
      email,
      password,
    });
    return response.data;
  },

  async getProfile(): Promise<User> {
    const response = await client.get<User>('/auth/profile');
    return response.data;
  },
};
