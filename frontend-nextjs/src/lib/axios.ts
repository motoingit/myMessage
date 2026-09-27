import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
});

let tokenProvider: (() => Promise<string | null>) | null = null;

/**
 * Register a dynamic callback that returns the current session token (e.g., Clerk's getToken()).
 * This allows the Axios interceptor to fetch the latest non-expired JWT before making any API request.
 */
export function registerTokenProvider(provider: () => Promise<string | null>) {
  tokenProvider = provider;
}

api.interceptors.request.use(
  async (config) => {
    if (tokenProvider) {
      try {
        const token = await tokenProvider();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch (error) {
        console.error('Error fetching auth token for request:', error);
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
