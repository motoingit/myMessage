import api from '@/lib/axios';
import { UserProfile } from '@/types';

export const authService = {
  getCurrentUser: () => api.get<UserProfile>('/users/me').then((res) => res.data),
  authenticatePusher: (socketId: string, channelName: string) =>
    api.post<{ auth: string; channel_data?: string }>('/pusher/auth', {
      socket_id: socketId,
      channel_name: channelName,
    }).then((res) => res.data),
};
