'use client';

import { useState, useEffect, useRef } from 'react';
import { useChatStore } from '@/store/useChatStore';
import { chatService } from '@/services/chat.service';

export function useMessages(conversationId: string) {
  const { messages, loadMoreMessages, nextCursors } = useChatStore();
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Send keystrokes typing status to the API
  const handleTyping = () => {
    if (!isTyping) {
      setIsTyping(true);
      chatService.sendTypingStatus(conversationId, true).catch((err) => console.error(err));
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Stop typing after 2000ms of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      chatService.sendTypingStatus(conversationId, false).catch((err) => console.error(err));
    }, 2000);
  };

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const messageList = messages[conversationId] || [];
  const hasMore = !!nextCursors[conversationId];

  return {
    messages: messageList,
    hasMore,
    loadMore: () => loadMoreMessages(conversationId),
    handleTyping,
  };
}
