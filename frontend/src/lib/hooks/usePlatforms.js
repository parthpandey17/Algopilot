import { useQuery } from '@tanstack/react-query';
import { api } from '../apiClient.js';

// Available platforms (public): registered ones are "live" with capability flags;
// planned ones are "coming-soon". Drives the Add-platform picker.
export function usePlatforms() {
  return useQuery({
    queryKey: ['platforms'],
    queryFn: () => api.get('/platforms/available'),
    staleTime: 5 * 60_000,
  });
}
