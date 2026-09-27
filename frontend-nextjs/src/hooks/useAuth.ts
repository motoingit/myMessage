'use client';

import { useAuth as useClerkAuth, useUser as useClerkUser } from '@clerk/nextjs';
import { useEffect } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { registerTokenProvider } from '@/lib/axios';

export function useAuth() {
  const { isLoaded, userId, getToken } = useClerkAuth();
  const { user } = useClerkUser();
  const { authUser, initializeAuth, logout, isLoading, hasAttempted } = useAuthStore();

  useEffect(() => {
    if (!isLoaded) return;

    if (userId) {
      // Bind the dynamic Clerk token helper to Axios configuration
      registerTokenProvider(() => getToken());
      
      // Sync PostgreSQL user account attributes inside Zustand state
      if (!authUser && !isLoading && !hasAttempted) {
        initializeAuth();
      }
    } else {
      // Flush active stores when user session terminates
      logout();
    }
  }, [isLoaded, userId, authUser, initializeAuth, logout, isLoading, hasAttempted, getToken]);

  return {
    isAuthenticated: !!userId,
    isLoaded: isLoaded && (!userId || authUser !== null || hasAttempted),
    user: authUser,
    clerkUser: user,
    getToken,
  };
}
