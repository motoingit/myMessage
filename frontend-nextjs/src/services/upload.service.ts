import api from '@/lib/axios';

export const uploadService = {
  uploadMedia: (formData: FormData) =>
    api.post<{ url: string; publicId: string }>('/media/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }).then((res) => res.data),
    
  deleteMedia: (publicId: string) =>
    api.delete<{ success: boolean }>(`/media/${publicId}`).then((res) => res.data),
};
