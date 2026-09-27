import { create } from 'zustand';
import { Conversation, Message } from '@/types';
import { chatService } from '@/services/chat.service';
import { useAuthStore } from './useAuthStore';

interface ChatState {
  conversations: Conversation[];
  messages: Record<string, Message[]>;
  selectedConversationId: string | null;
  isLoadingConversations: boolean;
  isLoadingMessages: boolean;
  nextCursors: Record<string, string | null>;
  
  fetchConversations: () => Promise<Conversation[]>;
  selectConversation: (conversationId: string | null) => Promise<void>;
  fetchMessages: (conversationId: string, cursor?: string) => Promise<void>;
  loadMoreMessages: (conversationId: string) => Promise<void>;
  sendMessage: (conversationId: string, text?: string, file?: File) => Promise<Message>;
  deleteMessage: (messageId: string) => Promise<void>;
  handleIncomingMessage: (message: Message, conversation: Conversation) => void;
  markAsRead: (conversationId: string) => Promise<void>;
  setConversations: (conversations: Conversation[]) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  messages: {},
  selectedConversationId: null,
  isLoadingConversations: false,
  isLoadingMessages: false,
  nextCursors: {},

  setConversations: (conversations) => set({ conversations }),

  fetchConversations: async () => {
    set({ isLoadingConversations: true });
    try {
      const conversations = await chatService.getConversations();
      set({ conversations, isLoadingConversations: false });
      return conversations;
    } catch (error) {
      console.error('Error fetching conversations:', error);
      set({ isLoadingConversations: false });
      return [];
    }
  },

  selectConversation: async (selectedConversationId) => {
    set({ selectedConversationId });
    if (selectedConversationId) {
      const { messages } = get();
      // Only fetch initial if not loaded yet
      if (!messages[selectedConversationId]) {
        await get().fetchMessages(selectedConversationId);
      }
      // Reset unread count locally and call API
      await get().markAsRead(selectedConversationId);
    }
  },

  fetchMessages: async (conversationId, cursor) => {
    if (cursor) return; // use loadMoreMessages for pagination
    set({ isLoadingMessages: true });
    try {
      const response = await chatService.getMessages(conversationId);
      set((state) => ({
        messages: { ...state.messages, [conversationId]: response.data },
        nextCursors: { ...state.nextCursors, [conversationId]: response.nextCursor || null },
        isLoadingMessages: false,
      }));
    } catch (error) {
      console.error('Error fetching messages:', error);
      set({ isLoadingMessages: false });
    }
  },

  loadMoreMessages: async (conversationId) => {
    const { nextCursors } = get();
    const cursor = nextCursors[conversationId];
    if (!cursor) return; // no more messages

    try {
      const response = await chatService.getMessages(conversationId, cursor);
      set((state) => ({
        messages: {
          ...state.messages,
          [conversationId]: [...response.data, ...(state.messages[conversationId] || [])],
        },
        nextCursors: {
          ...state.nextCursors,
          [conversationId]: response.nextCursor || null,
        },
      }));
    } catch (error) {
      console.error('Error loading more messages:', error);
    }
  },

  sendMessage: async (conversationId, text, file) => {
    const formData = new FormData();
    formData.append('conversationId', conversationId);
    if (text) formData.append('text', text);
    if (file) formData.append('file', file);

    try {
      const message = await chatService.sendMessage(formData);
      
      // Update local message list
      set((state) => {
        const list = state.messages[conversationId] || [];
        return {
          messages: {
            ...state.messages,
            [conversationId]: [...list, message],
          },
        };
      });

      // Update conversations last message
      set((state) => {
        const updatedConvs = state.conversations.map((conv) => {
          if (conv.id === conversationId) {
            return { ...conv, lastMessage: message, updatedAt: new Date().toISOString() };
          }
          return conv;
        });
        // Sort conversations by updatedAt descending
        updatedConvs.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        return { conversations: updatedConvs };
      });

      return message;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  },

  deleteMessage: async (messageId) => {
    try {
      await chatService.deleteMessage(messageId);
      set((state) => {
        const selectedId = state.selectedConversationId;
        if (!selectedId) return {};
        const list = state.messages[selectedId] || [];
        return {
          messages: {
            ...state.messages,
            [selectedId]: list.filter((msg) => msg.id !== messageId),
          },
        };
      });
    } catch (error) {
      console.error('Error deleting message:', error);
    }
  },

  handleIncomingMessage: (message, conversation) => {
    set((state) => {
      const convId = conversation.id;
      const isSelected = state.selectedConversationId === convId;
      
      // 1. Add to messages if active or loaded
      const currentList = state.messages[convId];
      const updatedMessages = currentList ? [...currentList, message] : [message];

      // 2. Update conversation list (and unread counts)
      let conversationExists = false;
      let updatedConvs = state.conversations.map((conv) => {
        if (conv.id === convId) {
          conversationExists = true;
          const unreadCounts = { ...conv.unreadCounts };
          if (!isSelected) {
            const authUser = useAuthStore.getState().authUser;
            if (authUser) {
              unreadCounts[authUser.clerkId] = (unreadCounts[authUser.clerkId] || 0) + 1;
            }
          }
          return {
            ...conv,
            lastMessage: message,
            unreadCounts,
            updatedAt: new Date().toISOString(),
          };
        }
        return conv;
      });

      if (!conversationExists) {
        updatedConvs = [conversation, ...updatedConvs];
      }

      // Sort conversations by updatedAt descending
      updatedConvs.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

      return {
        messages: {
          ...state.messages,
          [convId]: updatedMessages,
        },
        conversations: updatedConvs,
      };
    });
  },

  markAsRead: async (conversationId) => {
    try {
      await chatService.markAsRead(conversationId);
      set((state) => {
        const updatedConvs = state.conversations.map((conv) => {
          if (conv.id === conversationId) {
            const unreadCounts = { ...conv.unreadCounts };
            // Clear unread counts for current user
            const authUser = useAuthStore.getState().authUser;
            if (authUser) {
              unreadCounts[authUser.clerkId] = 0;
            }
            return { ...conv, unreadCounts };
          }
          return conv;
        });
        return { conversations: updatedConvs };
      });
    } catch (error) {
      console.error('Error marking conversation as read:', error);
    }
  },
}));
