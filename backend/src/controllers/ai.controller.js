import { asyncHandler, AppError } from '../middlewares/errorHandler.js';
import { prisma } from '../config/prisma.js';
import { generateRoadmap, generateRecommendations, generateContestAnalysis, chatWithCoach } from '../ai/gemini.service.js';
import { cacheGet, cacheSet } from '../config/redis.js';

const getProfileOrThrow = async (userId) => {
  const profile = await prisma.codingProfile.findUnique({ where: { userId } });
  if (!profile) throw new AppError('Link your coding profiles first', 400, 'NO_PROFILE');
  return profile;
};

// === ROADMAP ===
export const createRoadmap = asyncHandler(async (req, res) => {
  const { type } = req.body;
  const validTypes = ['30day', '60day', 'placement', 'competitive'];
  if (!validTypes.includes(type)) throw new AppError('Invalid roadmap type', 400);

  const profile = await getProfileOrThrow(req.user.id);
  const content = await generateRoadmap(profile, type);

  const titles = {
    '30day': '30-Day Intensive Plan',
    '60day': '60-Day Mastery Plan',
    'placement': 'Placement Preparation Roadmap',
    'competitive': 'Competitive Programming Roadmap',
  };

  const roadmap = await prisma.roadmap.create({
    data: {
      userId: req.user.id,
      type,
      title: titles[type],
      description: content.description,
      content,
    },
  });

  res.status(201).json({ success: true, data: roadmap });
});

export const getRoadmaps = asyncHandler(async (req, res) => {
  const roadmaps = await prisma.roadmap.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: roadmaps });
});

export const getRoadmap = asyncHandler(async (req, res) => {
  const roadmap = await prisma.roadmap.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!roadmap) throw new AppError('Roadmap not found', 404);
  res.json({ success: true, data: roadmap });
});

export const updateRoadmapProgress = asyncHandler(async (req, res) => {
  const { progress } = req.body;
  const roadmap = await prisma.roadmap.updateMany({
    where: { id: req.params.id, userId: req.user.id },
    data: { progress },
  });
  res.json({ success: true, data: roadmap });
});

// === RECOMMENDATIONS ===
export const getRecommendations = asyncHandler(async (req, res) => {
  const existing = await prisma.recommendation.findMany({
    where: { userId: req.user.id, isSolved: false, isSkipped: false },
    orderBy: { priority: 'desc' },
    take: 10,
  });

  if (existing.length >= 5) {
    return res.json({ success: true, data: existing });
  }

  const profile = await getProfileOrThrow(req.user.id);
  const recs = await generateRecommendations(profile);

  const created = await Promise.all(
    recs.map(r =>
      prisma.recommendation.create({
        data: {
          userId: req.user.id,
          platform: r.platform,
          problemId: r.problemId,
          problemName: r.problemName,
          problemUrl: r.problemUrl,
          difficulty: String(r.difficulty),
          topic: r.topic,
          reason: r.reason,
          priority: r.priority || 5,
        },
      })
    )
  );

  res.json({ success: true, data: created });
});

export const markRecommendation = asyncHandler(async (req, res) => {
  const { action } = req.body; // "solved" | "skip"
  await prisma.recommendation.updateMany({
    where: { id: req.params.id, userId: req.user.id },
    data: {
      isSolved: action === 'solved',
      isSkipped: action === 'skip',
    },
  });
  res.json({ success: true, message: `Marked as ${action}` });
});

// === CONTEST ANALYSIS ===
export const analyzeContests = asyncHandler(async (req, res) => {
  const cacheKey = `contest-analysis:${req.user.id}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return res.json({ success: true, data: cached, cached: true });

  const profile = await getProfileOrThrow(req.user.id);
  const contests = await prisma.contestHistory.findMany({
    where: { profile: { userId: req.user.id } },
    orderBy: { contestDate: 'desc' },
    take: 20,
  });

  const analysis = await generateContestAnalysis(profile, contests);
  await cacheSet(cacheKey, analysis, 7200); // 2h cache
  res.json({ success: true, data: analysis });
});

// === CHAT ===
export const getChatSessions = asyncHandler(async (req, res) => {
  const sessions = await prisma.chatSession.findMany({
    where: { userId: req.user.id },
    orderBy: { updatedAt: 'desc' },
    take: 20,
  });
  res.json({ success: true, data: sessions });
});

export const createChatSession = asyncHandler(async (req, res) => {
  const session = await prisma.chatSession.create({
    data: { userId: req.user.id, title: req.body.title || 'New Chat' },
  });
  res.status(201).json({ success: true, data: session });
});

export const getChatMessages = asyncHandler(async (req, res) => {
  const session = await prisma.chatSession.findFirst({
    where: { id: req.params.sessionId, userId: req.user.id },
    include: { messages: { orderBy: { createdAt: 'asc' } } },
  });
  if (!session) throw new AppError('Session not found', 404);
  res.json({ success: true, data: session });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const { message } = req.body;
  const { sessionId } = req.params;

  const session = await prisma.chatSession.findFirst({
    where: { id: sessionId, userId: req.user.id },
    include: { messages: { orderBy: { createdAt: 'asc' }, take: 20 } },
  });
  if (!session) throw new AppError('Session not found', 404);

  const profile = await prisma.codingProfile.findUnique({ where: { userId: req.user.id } });

  // Save user message
  await prisma.chatMessage.create({
    data: { sessionId, role: 'user', content: message },
  });

  // Get AI response
  const allMessages = [...session.messages, { role: 'user', content: message }];
  const aiResponse = await chatWithCoach(allMessages, profile, message);

  // Save AI message
  const aiMsg = await prisma.chatMessage.create({
    data: { sessionId, role: 'assistant', content: aiResponse },
  });

  // Update session title if first message
  if (session.messages.length === 0) {
    const title = message.slice(0, 50) + (message.length > 50 ? '...' : '');
    await prisma.chatSession.update({ where: { id: sessionId }, data: { title } });
  }

  await prisma.chatSession.update({ where: { id: sessionId }, data: { updatedAt: new Date() } });

  res.json({ success: true, data: { userMessage: message, assistantMessage: aiMsg } });
});

export const deleteChatSession = asyncHandler(async (req, res) => {
  await prisma.chatSession.deleteMany({
    where: { id: req.params.sessionId, userId: req.user.id },
  });
  res.json({ success: true, message: 'Session deleted' });
});
