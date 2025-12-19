import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

const STORAGE_KEY = 'AGRISENSE_SUPABASE_USER';

export interface AuthUser {
  id: string;
  phone: string | null;
}

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  setUser: (user: AuthUser | null) => void;
  setLoading: (loading: boolean) => void;
  loadUserFromStorage: () => Promise<void>;
  saveUserToStorage: (user: AuthUser) => Promise<void>;
  clearUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,

  setUser: (user) => set({ user }),
  
  setLoading: (loading) => set({ loading }),

  loadUserFromStorage: async () => {
    try {
      const userJson = await AsyncStorage.getItem(STORAGE_KEY);
      if (userJson) {
        const user = JSON.parse(userJson) as AuthUser;
        set({ user, loading: false });
      } else {
        set({ user: null, loading: false });
      }
    } catch (error) {
      console.error('Failed to load user from storage:', error);
      set({ user: null, loading: false });
    }
  },

  saveUserToStorage: async (user) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      set({ user });
    } catch (error) {
      console.error('Failed to save user to storage:', error);
    }
  },

  clearUser: async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
      set({ user: null });
    } catch (error) {
      console.error('Failed to clear user:', error);
    }
  },
}));
