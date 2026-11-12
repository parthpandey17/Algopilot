import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../apiClient.js';

// Persisted conversation history (live-only). The panel seeds its local view from this.
export function useChatHistory(platform) {
  return useQuery({
    queryKey: ['chat', platform],
    queryFn: () => api.get(`/platforms/${platform}/ai/chat`),
    staleTime: 30_000,
  });
}

// Send a message. The response is the assistant turn ({ reply, intent, source, planPreview? }).
// When a plan was created/changed, the plan query is invalidated so the Plan tab refreshes.
export function useSendMessage(platform) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (message) => api.post(`/platforms/${platform}/ai/chat`, { message }),
    onSuccess: (res) => {
      if (res?.planPreview) {
        qc.setQueryData(['plan', platform], res.planPreview);
        qc.invalidateQueries({ queryKey: ['plan', platform] });
      }
      qc.invalidateQueries({ queryKey: ['chat', platform] });
    },
  });
}

export function useClearChat(platform) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.del(`/platforms/${platform}/ai/chat`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['chat', platform] }),
  });
}
