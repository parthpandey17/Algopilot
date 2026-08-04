import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../apiClient.js';

export function useConnections() {
  return useQuery({ queryKey: ['connections'], queryFn: () => api.get('/connections') });
}

// Connect returns 202 with the new connection (status "syncing") + a job. We invalidate
// the list so the syncing card shows immediately; polling then flips it to connected.
export function useConnect() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ platform, identifier }) => api.post(`/connections/${platform}`, { identifier }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['connections'] }),
  });
}

export function useRefreshConnection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (platform) => api.post(`/connections/${platform}/refresh`),
    onSuccess: (_d, platform) => {
      qc.invalidateQueries({ queryKey: ['connections'] });
      qc.invalidateQueries({ queryKey: ['sync', platform] });
    },
  });
}

export function useDisconnect() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (platform) => api.del(`/connections/${platform}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['connections'] }),
  });
}
