import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { authService } from '@/services';
import { UserProfile } from '@/models';

export interface AuthState {
  // State
  user: UserProfile | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, name: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  initializeAuth: () => Promise<void>;
  setToken: (token: string) => void;
  setUser: (user: UserProfile | null) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: false,
  error: null,

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.login(email, password);
      set({
        user: response.user,
        token: response.token,
        isLoading: false,
      });
      // Persist token to secure storage
      await SecureStore.setItemAsync('authToken', response.token);
    } catch (error: any) {
      set({
        error: error.response?.data?.error || error.message,
        isLoading: false,
      });
      throw error;
    }
  },

  register: async (email: string, name: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.register(email, name, password);
      
      // Set isLoading to false after successful registration
      set({
        isLoading: false,
      });
      
      // Don't auto-login - let user navigate to login screen manually
    } catch (error: any) {
      set({
        error: error.response?.data?.error || error.message,
        isLoading: false,
      });
      throw error;
    }
  },

  logout: async () => {
    set({
      user: null,
      token: null,
      error: null,
    });
    // Clear token from secure storage
    try {
      await SecureStore.deleteItemAsync('authToken');
    } catch (error) {
      console.error('Error clearing auth token:', error);
    }
  },

  setToken: (token: string) => {
    set({ token });
  },

  setUser: (user: UserProfile | null) => {
    set({ user });
  },

  clearError: () => {
    set({ error: null });
  },

  initializeAuth: async () => {
    set({ isLoading: true });
    try {
      // Try to load persisted token from secure storage
      const token = await SecureStore.getItemAsync('authToken');
      
      if (token) {
        // Token exists, set it in the store
        set({ token, isLoading: false });
        
        // Optionally fetch user profile using the token
        try {
          const user = await authService.getProfile();
          set({ user });
        } catch (error) {
          console.error('Failed to fetch user profile:', error);
          // If profile fetch fails, clear auth state
          set({ token: null, user: null });
          await SecureStore.deleteItemAsync('authToken');
        }
      } else {
        // No token found, user is not authenticated
        set({ isLoading: false });
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error);
      set({ isLoading: false });
    }
  },
}));
