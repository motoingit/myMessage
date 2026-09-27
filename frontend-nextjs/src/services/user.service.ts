import api from '@/lib/axios';
import { UserProfile, UserPreferences } from '@/types';

export const userService = {
  getUsers: () => api.get<UserProfile[]>('/users').then((res) => res.data),
  getUserById: (clerkId: string) => api.get<UserProfile>(`/users/${clerkId}`).then((res) => res.data),
  updatePreferences: (preferences: Partial<UserPreferences>) =>
    api.patch<UserProfile>('/users/me/preferences', preferences).then((res) => res.data),
};
