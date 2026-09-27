'use client';

import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { usePusher } from '@/hooks/usePusher';
import { useOnlineUsers } from '@/hooks/useOnlineUsers';
import { useAuthStore } from '@/store/useAuthStore';
import { useChatStore } from '@/store/useChatStore';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoaded, getToken } = useAuth();
  const initializePusher = useAuthStore((state) => state.initializePusher);
  const fetchConversations = useChatStore((state) => state.fetchConversations);
  
  // Bind real-time pusher channels and online status heartbeats
  usePusher();
  useOnlineUsers();

  useEffect(() => {
    if (!isLoaded || !user) return;

    // 1. Fetch user's active conversations list
    fetchConversations();

    // 2. Fetch clerk JWT token to initialize pusher websockets connection
    const setupRealtime = async () => {
      try {
        const token = await getToken();
        if (token) {
          initializePusher(token);
        }
      } catch (err) {
        console.error('Error setting up Pusher client authentication:', err);
      }
    };
    setupRealtime();
  }, [user, isLoaded, initializePusher, fetchConversations, getToken]);

  if (!isLoaded) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-black">
        <div className="flex flex-col items-center gap-2 text-zinc-400">
          <LoadingSpinner className="h-8 w-8 text-[var(--color-accent)]" />
          <span>Synchronizing workspace...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen bg-black text-white overflow-hidden relative">
      {/* Dynamic wallpaper preset or custom rendering */}
      <div className="absolute inset-0 bg-cover bg-center opacity-30 pointer-events-none chat-frame" />

      {/* Main Container Split View */}
      <div className="flex h-full w-full relative z-10">
        {/* Left Side: Conversations & User Sidebar */}
        <aside className="w-full md:w-[360px] border-r border-white/10 h-full flex flex-col glass-panel">
          {/* Top Panel User Button & Settings */}
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <span className="font-bold text-xl tracking-tight">MyMessage</span>
            <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold">
              {user?.name?.slice(0, 2).toUpperCase() || 'ME'}
            </div>
          </div>
          
          {/* List Placeholder */}
          <div className="flex-1 p-4 flex flex-col items-center justify-center text-center text-zinc-500 gap-2">
            <span>Conversations Sidebar</span>
            <span className="text-xs">No active chats loaded</span>
          </div>
        </aside>

        {/* Right Side: Active Conversation Outlet */}
        <main className="flex-1 h-full relative flex flex-col bg-zinc-950/20">
          {children}
        </main>
      </div>
    </div>
  );
}
