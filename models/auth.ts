/**
 * User profile - comprehensive user representation used across auth, chat, and messages
 */
export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  status?: 'online' | 'offline' | 'away';
  role?: 'user' | 'admin';
  created_at?: string;
  updated_at?: string;
}

/**
 * Alias for backward compatibility and clarity in auth context
 */
export type UserProfile = User;

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  name: string;
  password: string;
}
