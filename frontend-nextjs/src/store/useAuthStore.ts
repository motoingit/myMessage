import { create } from 'zustand';
import Pusher from 'pusher-js';
import { UserProfile } from '@/types';
import { authService } from '@/services/auth.service';

interface AuthState {
  authUser: UserProfile | null;
  onlineUsers: Set<string>;
  pusherInstance: Pusher | null;
  isLoading: boolean;
  hasAttempted: boolean;
  
  setAuthUser: (user: UserProfile | null) => void;
  initializeAuth: () => Promise<UserProfile | null>;
  initializePusher: (clerkToken: string) => void;
  addOnlineUser: (userId: string) => void;
  removeOnlineUser: (userId: string) => void;
  setOnlineUsers: (usersList: string[]) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  authUser: null,
  onlineUsers: new Set<string>(),
  pusherInstance: null,
  isLoading: false,
  hasAttempted: false,

  setAuthUser: (authUser) => set({ authUser }),

  initializeAuth: async () => {
    set({ isLoading: true, hasAttempted: false });
    try {
      const user = await authService.getCurrentUser();
      set({ authUser: user, isLoading: false, hasAttempted: true });
      return user;
    } catch (error) {
      console.error('Error initializing authentication user profile:', error);
      set({ authUser: null, isLoading: false, hasAttempted: true });
      return null;
    }
  },

  initializePusher: (clerkToken) => {
    const { authUser, pusherInstance } = get();
    if (!authUser || pusherInstance) return;

    // Enable Pusher logging in development
    if (process.env.NODE_ENV === 'development') {
      Pusher.logToConsole = true;
    }

    const pusher = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
      channelAuthorization: {
        endpoint: `${process.env.NEXT_PUBLIC_API_URL}/pusher/auth`,
        transport: 'ajax',
        headers: {
          Authorization: `Bearer ${clerkToken}`,
        },
      },
    });

    set({ pusherInstance: pusher });
  },

  addOnlineUser: (userId) => {
    set((state) => {
      const newSet = new Set(state.onlineUsers);
      newSet.add(userId);
      return { onlineUsers: newSet };
    });
  },

  removeOnlineUser: (userId) => {
    set((state) => {
      const newSet = new Set(state.onlineUsers);
      newSet.delete(userId);
      return { onlineUsers: newSet };
    });
  },

  setOnlineUsers: (usersList) => {
    set({ onlineUsers: new Set(usersList) });
  },

  logout: () => {
    const { pusherInstance } = get();
    if (pusherInstance) {
      pusherInstance.disconnect();
    }
    set({
      authUser: null,
      pusherInstance: null,
      onlineUsers: new Set<string>(),
      hasAttempted: false,
    });
  },
}));
