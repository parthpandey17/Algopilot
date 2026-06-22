import { prisma } from '../config/prisma.js';
import { AppError } from '../middlewares/errorHandler.js';

const CP_TOPICS = [
  'dynamic programming', 'graphs', 'trees', 'binary search', 'greedy',
  'two pointers', 'sliding window', 'backtracking', 'bit manipulation',
  'math', 'strings', 'arrays', 'hashing', 'sorting', 'recursion',
  'stack', 'queue', 'heap', 'segment tree', 'union find',
];

export const computeWeaknessAnalysis = (topicDistribution) => {
  if (!topicDistribution || Object.keys(topicDistribution).length === 0) {
    return { weakTopics: [], strongTopics: [], suggestions: [] };
  }

  const sorted = Object.entries(topicDistribution).sort((a, b) => b[1] - a[1]);
  const total = sorted.reduce((s, [, v]) => s + v, 0);

  const strongTopics = sorted.slice(0, 5).map(([topic, count]) => ({
    topic,
    count,
    percentage: Math.round((count / total) * 100),
  }));

  // Identify weak topics: known CP topics with low or no coverage
  const covered = new Set(Object.keys(topicDistribution).map(t => t.toLowerCase()));
  const missing = CP_TOPICS.filter(t => !covered.has(t));
  const low = sorted.slice(-8).filter(([, c]) => c < 5).map(([t]) => t);

  const weakTopics = [
    ...missing.map(t => ({ topic: t, count: 0, reason: 'Not practiced' })),
    ...low.map(t => ({ topic: t, count: topicDistribution[t], reason: 'Low coverage' })),
  ].slice(0, 8);

  return { weakTopics, strongTopics };
};

export const getProgressSnapshots = async (userId) => {
  const profile = await prisma.codingProfile.findUnique({
    where: { userId },
    include: {
      snapshots: {
        orderBy: { snapshotDate: 'asc' },
        take: 30,
      },
    },
  });

  if (!profile) throw new AppError('Profile not found', 404, 'NOT_FOUND');

  const snapshots = profile.snapshots.map(s => ({
    date: s.snapshotDate,
    lcTotal: s.lcTotalSolved,
    lcEasy: s.lcEasySolved,
    lcMedium: s.lcMediumSolved,
    lcHard: s.lcHardSolved,
    lcRating: s.lcContestRating,
    cfRating: s.cfRating,
  }));

  return { profile, snapshots };
};

export const getDashboardStats = async (userId) => {
  const profile = await prisma.codingProfile.findUnique({
    where: { userId },
    include: {
      contestHistory: {
        orderBy: { contestDate: 'desc' },
        take: 10,
      },
      snapshots: {
        orderBy: { snapshotDate: 'asc' },
        take: 60,
      },
    },
  });

  if (!profile) throw new AppError('Profile not found', 404, 'NOT_FOUND');

  const recentContests = profile.contestHistory.slice(0, 5);
  const lcContests = recentContests.filter(c => c.platform === 'leetcode');
  const cfContests = recentContests.filter(c => c.platform === 'codeforces');

  // Compute rating trend
  const cfRatingHistory = profile.snapshots
    .filter(s => s.cfRating)
    .map(s => ({ date: s.snapshotDate, rating: s.cfRating }));

  const lcRatingHistory = profile.snapshots
    .filter(s => s.lcContestRating)
    .map(s => ({ date: s.snapshotDate, rating: s.lcContestRating }));

  const progressChart = profile.snapshots.map(s => ({
    date: s.snapshotDate,
    easy: s.lcEasySolved,
    medium: s.lcMediumSolved,
    hard: s.lcHardSolved,
    total: s.lcTotalSolved,
  }));

  return {
    profile,
    recentContests,
    lcContests,
    cfContests,
    cfRatingHistory,
    lcRatingHistory,
    progressChart,
    topicDistribution: profile.topicDistribution || {},
    weakTopics: profile.weakTopics || [],
    strongTopics: profile.strongTopics || [],
  };
};
