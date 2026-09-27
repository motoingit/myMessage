import api from '@/lib/axios';
import { Conversation, Message, PaginatedResponse } from '@/types';

export const chatService = {
  getConversations: () => api.get<Conversation[]>('/conversations').then((res) => res.data),
  
  createConversation: (participantId: string) =>
    api.post<Conversation>('/conversations', { participantId }).then((res) => res.data),
    
  markAsRead: (conversationId: string) =>
    api.patch<Conversation>(`/conversations/${conversationId}/read`).then((res) => res.data),
    
  getMessages: (conversationId: string, cursor?: string, limit = 30) =>
    api.get<PaginatedResponse<Message>>(`/messages/${conversationId}`, {
      params: { cursor, limit },
    }).then((res) => res.data),
    
  sendMessage: (formData: FormData) =>
    api.post<Message>('/messages', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }).then((res) => res.data),
    
  deleteMessage: (messageId: string) =>
    api.delete<{ success: boolean }>(`/messages/${messageId}`).then((res) => res.data),
    
  sendHeartbeat: () =>
    api.post<{ status: string }>('/presence/heartbeat').then((res) => res.data),
    
  sendTypingStatus: (conversationId: string, isTyping: boolean) =>
    api.post<{ success: boolean }>('/presence/typing', { conversationId, isTyping }).then((res) => res.data),
    
  getOnlineUsers: () =>
    api.get<string[]>('/presence/online').then((res) => res.data),
};
