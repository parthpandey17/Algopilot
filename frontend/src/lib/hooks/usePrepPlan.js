import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../apiClient.js';

// Current preparation plan (live-only; null when the user hasn't generated one yet).
export function usePrepPlan(platform) {
  return useQuery({
    queryKey: ['plan', platform],
    queryFn: () => api.get(`/platforms/${platform}/ai/plan`),
    staleTime: 60_000,
  });
}

// Generate (or replace) the plan from constraints; seed the cache with the result.
export function useGeneratePlan(platform) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (constraints) => api.post(`/platforms/${platform}/ai/plan`, constraints ?? {}),
    onSuccess: (plan) => qc.setQueryData(['plan', platform], plan),
  });
}

// Customize/regenerate: merges a constraints patch over the existing plan, keeping progress.
export function useCustomizePlan(platform) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch) => api.patch(`/platforms/${platform}/ai/plan`, patch ?? {}),
    onSuccess: (plan) => qc.setQueryData(['plan', platform], plan),
  });
}

// Toggle a task or milestone; the backend returns the full plan with recomputed progress.
export function useUpdatePlanProgress(platform) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => api.post(`/platforms/${platform}/ai/plan/progress`, body),
    onSuccess: (plan) => qc.setQueryData(['plan', platform], plan),
  });
}
