import { prisma } from '../config/prisma.js';
import { AppError } from '../middlewares/errorHandler.js';
import { fetchLeetCodeProfile, fetchLeetCodeContests } from './leetcode.service.js';
import { fetchCodeforcesProfile, fetchCodeforcesSubmissions } from './codeforces.service.js';
import { computeWeaknessAnalysis } from '../analytics/analytics.service.js';
import { cacheDeletePattern } from '../config/redis.js';
import { logger } from '../utils/logger.js';

export const updateProfileUsernames = async (userId, { leetcodeUsername, codeforcesUsername }) => {
  const profile = await prisma.codingProfile.upsert({
    where: { userId },
    update: {
      ...(leetcodeUsername !== undefined && { leetcodeUsername: leetcodeUsername || null }),
      ...(codeforcesUsername !== undefined && { codeforcesUsername: codeforcesUsername || null }),
    },
    create: { userId, leetcodeUsername, codeforcesUsername },
  });
  return profile;
};

export const syncProfile = async (userId) => {
  const profile = await prisma.codingProfile.findUnique({ where: { userId } });
  if (!profile) throw new AppError('Profile not found', 404, 'NOT_FOUND');

  const updates = {};
  let topicDistribution = {};

  // Sync LeetCode
  if (profile.leetcodeUsername) {
    try {
      const lc = await fetchLeetCodeProfile(profile.leetcodeUsername);
      if (lc) {
        updates.lcTotalSolved = lc.totalSolved;
        updates.lcEasySolved = lc.easySolved;
        updates.lcMediumSolved = lc.mediumSolved;
        updates.lcHardSolved = lc.hardSolved;
        updates.lcContestRating = lc.contestRating;
        updates.lcTopPercentage = lc.topPercentage;

        Object.entries(lc.topicDistribution || {}).forEach(([k, v]) => {
          topicDistribution[k] = (topicDistribution[k] || 0) + v;
        });

        // Sync LC contests
        const contests = await fetchLeetCodeContests(profile.leetcodeUsername);
        for (const c of contests) {
          await prisma.contestHistory.upsert({
            where: {
              id: `lc-${profile.id}-${c.contestName}`,
            },
            update: { rank: c.rank, ratingChange: null, problemsSolved: c.problemsSolved },
            create: {
              id: `lc-${profile.id}-${c.contestName}`,
              profileId: profile.id,
              platform: 'leetcode',
              contestName: c.contestName,
              rank: c.rank,
              problemsSolved: c.problemsSolved,
              totalProblems: c.totalProblems,
              contestDate: c.contestDate,
            },
          }).catch(() => {});
        }
      }
    } catch (err) {
      logger.error('LC sync error', { userId, error: err.message });
    }
  }

  // Sync Codeforces
  if (profile.codeforcesUsername) {
    try {
      const [cf, cfSubs] = await Promise.all([
        fetchCodeforcesProfile(profile.codeforcesUsername),
        fetchCodeforcesSubmissions(profile.codeforcesUsername),
      ]);

      if (cf) {
        updates.cfRating = cf.rating;
        updates.cfMaxRating = cf.maxRating;
        updates.cfRank = cf.rank;
        updates.cfMaxRank = cf.maxRank;
        updates.cfContestsCount = cf.contestsCount;

        Object.entries(cfSubs.topicDistribution || {}).forEach(([k, v]) => {
          topicDistribution[k] = (topicDistribution[k] || 0) + v;
        });

        // Sync CF contests
        for (const c of cf.ratingHistory.slice(-10)) {
          await prisma.contestHistory.upsert({
            where: { id: `cf-${profile.id}-${c.contestId}` },
            update: { rank: c.rank, ratingChange: c.ratingChange, newRating: c.newRating },
            create: {
              id: `cf-${profile.id}-${c.contestId}`,
              profileId: profile.id,
              platform: 'codeforces',
              contestName: c.contestName,
              contestId: String(c.contestId),
              rank: c.rank,
              ratingChange: c.ratingChange,
              newRating: c.newRating,
              contestDate: c.contestDate,
            },
          }).catch(() => {});
        }
      }
    } catch (err) {
      logger.error('CF sync error', { userId, error: err.message });
    }
  }

  // Compute weakness
  const { weakTopics, strongTopics } = computeWeaknessAnalysis(topicDistribution);

  updates.topicDistribution = topicDistribution;
  updates.weakTopics = weakTopics;
  updates.strongTopics = strongTopics;
  updates.lastSyncedAt = new Date();

  const updated = await prisma.codingProfile.update({
    where: { userId },
    data: updates,
  });

  // Take a snapshot
  await prisma.profileSnapshot.create({
    data: {
      profileId: updated.id,
      lcTotalSolved: updated.lcTotalSolved,
      lcEasySolved: updated.lcEasySolved,
      lcMediumSolved: updated.lcMediumSolved,
      lcHardSolved: updated.lcHardSolved,
      lcContestRating: updated.lcContestRating,
      cfRating: updated.cfRating,
      cfMaxRating: updated.cfMaxRating,
    },
  });

  // Bust caches
  await cacheDeletePattern(`dashboard:${userId}*`);

  return updated;
};
