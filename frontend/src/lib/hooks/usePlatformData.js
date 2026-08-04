import { useQuery } from '@tanstack/react-query';
import { api } from '../apiClient.js';
import { usePlatformMode } from '../../context/PlatformMode.jsx';

// One section hook, mode-aware: 'demo' routes hit the public /demo/* endpoints, 'live'
// hits the authed ones. Same views, same query shape — only the base path differs.
function useSection(platform, name) {
  const mode = usePlatformMode();
  const base = mode === 'demo' ? '/demo' : '';
  return useQuery({
    queryKey: ['analytics', mode, platform, name],
    queryFn: () => api.get(`${base}/platforms/${platform}/${name}`),
  });
}

export const usePlatformDashboard = (p) => useSection(p, 'dashboard');
export const usePlatformTopics = (p) => useSection(p, 'topics');
export const usePlatformWeak = (p) => useSection(p, 'topics/weak');
export const usePlatformContests = (p) => useSection(p, 'contests');
export const usePlatformHistory = (p) => useSection(p, 'history');
export const usePlatformRating = (p) => useSection(p, 'rating');
