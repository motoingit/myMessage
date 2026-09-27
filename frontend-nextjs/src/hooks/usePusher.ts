'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { useChatStore } from '@/store/useChatStore';

export function usePusher() {
  const { authUser, pusherInstance, addOnlineUser, removeOnlineUser, setOnlineUsers } = useAuthStore();
  const { handleIncomingMessage } = useChatStore();

  useEffect(() => {
    if (!pusherInstance || !authUser) return;

    // 1. Subscribe to the global presence channel to track online status
    const presenceChannel = pusherInstance.subscribe('presence-online-users');

    presenceChannel.bind('pusher:subscription_succeeded', (members: any) => {
      const ids: string[] = [];
      members.each((member: any) => ids.push(member.id));
      setOnlineUsers(ids);
    });

    presenceChannel.bind('pusher:member_added', (member: any) => {
      addOnlineUser(member.id);
    });

    presenceChannel.bind('pusher:member_removed', (member: any) => {
      removeOnlineUser(member.id);
    });

    // 2. Subscribe to user's private channel for inbound messages
    const userChannel = pusherInstance.subscribe(`private-user-${authUser.clerkId}`);

    userChannel.bind('new-message', (data: { message: any; conversation: any }) => {
      handleIncomingMessage(data.message, data.conversation);
    });

    return () => {
      pusherInstance.unsubscribe('presence-online-users');
      pusherInstance.unsubscribe(`private-user-${authUser.clerkId}`);
    };
  }, [pusherInstance, authUser, addOnlineUser, removeOnlineUser, setOnlineUsers, handleIncomingMessage]);
}
