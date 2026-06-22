import { asyncHandler, AppError } from '../middlewares/errorHandler.js';
import { updateProfileUsernames, syncProfile } from '../services/profile.service.js';
import { prisma } from '../config/prisma.js';
import { cacheGet, cacheSet } from '../config/redis.js';
import { getDashboardStats } from '../analytics/analytics.service.js';

export const getProfile = asyncHandler(async (req, res) => {
  const profile = await prisma.codingProfile.findUnique({
    where: { userId: req.user.id },
  });
  if (!profile) throw new AppError('Profile not found', 404, 'NOT_FOUND');
  res.json({ success: true, data: profile });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { leetcodeUsername, codeforcesUsername } = req.body;
  const profile = await updateProfileUsernames(req.user.id, { leetcodeUsername, codeforcesUsername });
  res.json({ success: true, data: profile });
});

export const syncUserProfile = asyncHandler(async (req, res) => {
  const profile = await syncProfile(req.user.id);
  res.json({ success: true, data: profile, message: 'Profile synced successfully' });
});

export const getDashboard = asyncHandler(async (req, res) => {
  const cacheKey = `dashboard:${req.user.id}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return res.json({ success: true, data: cached, cached: true });

  const data = await getDashboardStats(req.user.id);
  await cacheSet(cacheKey, data, 300); // 5 min cache
  res.json({ success: true, data });
});

export const getContestHistory = asyncHandler(async (req, res) => {
  const { platform } = req.query;
  const profile = await prisma.codingProfile.findUnique({ where: { userId: req.user.id } });
  if (!profile) throw new AppError('Profile not found', 404);

  const contests = await prisma.contestHistory.findMany({
    where: {
      profileId: profile.id,
      ...(platform && { platform }),
    },
    orderBy: { contestDate: 'desc' },
    take: 30,
  });

  res.json({ success: true, data: contests });
});
