'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { chatService } from '@/services/chat.service';

export function useOnlineUsers() {
  const { authUser } = useAuthStore();

  useEffect(() => {
    if (!authUser) return;

    // Send initial heartbeat pin on mount
    chatService.sendHeartbeat().catch((err) => console.error('Heartbeat error:', err));

    // Schedule background heartbeat tick every 20 seconds
    const interval = setInterval(() => {
      chatService.sendHeartbeat().catch((err) => console.error('Heartbeat error:', err));
    }, 20000);

    return () => clearInterval(interval);
  }, [authUser]);
}
