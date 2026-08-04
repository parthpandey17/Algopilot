import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../apiClient.js';

export function useAiReport(platform) {
  return useQuery({
    queryKey: ['ai', platform],
    queryFn: () => api.get(`/platforms/${platform}/ai/report`),
    staleTime: 5 * 60_000,
  });
}
// Regenerate forces a fresh report on the backend (respecting its cost guards). We seed
// the query cache with the result so the view updates immediately.
export function useRefreshAiReport(platform) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(`/platforms/${platform}/ai/report/refresh`),
    onSuccess: (report) => qc.setQueryData(['ai', platform], report),
  });
}
