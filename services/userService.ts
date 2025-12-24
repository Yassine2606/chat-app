import client from './client';
import { User, UsersResponse } from '@/models';

class UserService {
  async getAllUsers(limit: number = 50, offset: number = 0, search?: string) {
    const params: Record<string, any> = { limit, offset };
    if (search) {
      params.search = search;
    }

    const response = await client.get<UsersResponse>('/auth/users', { params });
    return response.data;
  }

  async searchUsers(query: string) {
    const response = await client.get<UsersResponse>('/auth/users/search', {
      params: { q: query },
    });
    return response.data;
  }

  async getCurrentUser() {
    const response = await client.get<User>('/auth/profile');
    return response.data;
  }
}

export const userService = new UserService();
