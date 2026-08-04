import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './apiClient.js';

// One QueryClient for the app. Don't retry auth/validation errors (they won't fix
// themselves); do a couple of retries for transient/network failures.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      retry: (count, error) => {
        const status = error instanceof ApiError ? error.status : 0;
        if (status && status < 500 && status !== 429) return false;
        return count < 2;
      },
    },
  },
});
export default queryClient;
