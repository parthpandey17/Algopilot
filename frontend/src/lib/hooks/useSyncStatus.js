import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../apiClient.js';

// Polls a platform's sync job while it's pending/running, then stops. When it reaches a
// terminal state, we refresh the connections list so the card flips to connected/error.
export function useSyncStatus(platform, enabled) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['sync', platform],
    queryFn: () => api.get(`/connections/${platform}/sync`),
    enabled,
    refetchInterval: (q) => {
      const s = q.state.data?.status;
      return s === 'pending' || s === 'running' ? 1500 : false;
    },
  });

  const status = query.data?.status;
  useEffect(() => {
    if (status === 'completed' || status === 'failed') {
      qc.invalidateQueries({ queryKey: ['connections'] });
    }
  }, [status, qc]);

  return query;
}
