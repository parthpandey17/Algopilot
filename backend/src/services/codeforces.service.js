import axios from 'axios';
import { cacheGet, cacheSet } from '../config/redis.js';
import { logger } from '../utils/logger.js';

const CF_API = 'https://codeforces.com/api';

export const fetchCodeforcesProfile = async (handle) => {
  const cacheKey = `cf:profile:${handle}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  try {
    const [userResp, ratingResp] = await Promise.all([
      axios.get(`${CF_API}/user.info?handles=${handle}`, { timeout: 10000 }),
      axios.get(`${CF_API}/user.rating?handle=${handle}`, { timeout: 10000 }),
    ]);

    if (userResp.data.status !== 'OK' || !userResp.data.result?.length) return null;

    const user = userResp.data.result[0];
    const ratingHistory = ratingResp.data.status === 'OK' ? ratingResp.data.result : [];

    const result = {
      handle,
      rating: user.rating || 0,
      maxRating: user.maxRating || 0,
      rank: user.rank || 'unrated',
      maxRank: user.maxRank || 'unrated',
      contestsCount: ratingHistory.length,
      avatar: user.avatar,
      titlePhoto: user.titlePhoto,
      ratingHistory: ratingHistory.slice(-30).map(r => ({
        contestId: r.contestId,
        contestName: r.contestName,
        rank: r.rank,
        oldRating: r.oldRating,
        newRating: r.newRating,
        ratingChange: r.newRating - r.oldRating,
        contestDate: new Date(r.ratingUpdateTimeSeconds * 1000),
      })),
    };

    await cacheSet(cacheKey, result, 1800);
    return result;
  } catch (err) {
    logger.error('Codeforces fetch error', { handle, error: err.message });
    throw new Error(`Failed to fetch Codeforces profile: ${err.message}`);
  }
};

export const fetchCodeforcesSubmissions = async (handle) => {
  const cacheKey = `cf:submissions:${handle}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  try {
    const { data } = await axios.get(
      `${CF_API}/user.status?handle=${handle}&from=1&count=500`,
      { timeout: 15000 }
    );

    if (data.status !== 'OK') return { topicDistribution: {}, difficultyDistribution: {} };

    const accepted = data.result.filter(s => s.verdict === 'OK');
    const seen = new Set();
    const unique = accepted.filter(s => {
      const key = `${s.problem.contestId}-${s.problem.index}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const topicDistribution = {};
    const difficultyDistribution = { 800: 0, 900: 0, 1000: 0, 1100: 0, 1200: 0, 1300: 0, 1400: 0, 1500: 0, 1600: 0, '1700+': 0 };

    unique.forEach(s => {
      (s.problem.tags || []).forEach(tag => {
        topicDistribution[tag] = (topicDistribution[tag] || 0) + 1;
      });
      const rating = s.problem.rating;
      if (rating) {
        if (rating <= 800) difficultyDistribution[800]++;
        else if (rating <= 900) difficultyDistribution[900]++;
        else if (rating <= 1000) difficultyDistribution[1000]++;
        else if (rating <= 1100) difficultyDistribution[1100]++;
        else if (rating <= 1200) difficultyDistribution[1200]++;
        else if (rating <= 1300) difficultyDistribution[1300]++;
        else if (rating <= 1400) difficultyDistribution[1400]++;
        else if (rating <= 1500) difficultyDistribution[1500]++;
        else if (rating <= 1600) difficultyDistribution[1600]++;
        else difficultyDistribution['1700+']++;
      }
    });

    const result = { topicDistribution, difficultyDistribution, totalSolved: unique.length };
    await cacheSet(cacheKey, result, 3600);
    return result;
  } catch (err) {
    logger.error('CF submissions error', { handle, error: err.message });
    return { topicDistribution: {}, difficultyDistribution: {}, totalSolved: 0 };
  }
};
