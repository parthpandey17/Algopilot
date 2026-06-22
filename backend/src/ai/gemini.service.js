import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

const genAI = new GoogleGenerativeAI(config.gemini.apiKey);

const getModel = () => genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

const buildProfileContext = (profile) => {
  if (!profile) return 'No coding profile linked yet.';
  return `
User's Coding Profile:
- LeetCode: ${profile.leetcodeUsername || 'Not linked'}
  * Total Solved: ${profile.lcTotalSolved} (Easy: ${profile.lcEasySolved}, Medium: ${profile.lcMediumSolved}, Hard: ${profile.lcHardSolved})
  * Contest Rating: ${profile.lcContestRating || 'Unrated'}
- Codeforces: ${profile.codeforcesUsername || 'Not linked'}
  * Rating: ${profile.cfRating || 'Unrated'} (Max: ${profile.cfMaxRating || 'N/A'})
  * Rank: ${profile.cfRank || 'N/A'}
  * Contests Participated: ${profile.cfContestsCount}
- Weak Topics: ${Array.isArray(profile.weakTopics) ? profile.weakTopics.map(t => t.topic || t).join(', ') : 'N/A'}
- Strong Topics: ${Array.isArray(profile.strongTopics) ? profile.strongTopics.map(t => t.topic || t).join(', ') : 'N/A'}
`.trim();
};

export const generateRoadmap = async (profile, type) => {
  const typeMap = {
    '30day': '30-day intensive',
    '60day': '60-day comprehensive',
    'placement': 'placement preparation (3-4 months)',
    'competitive': 'competitive programming improvement',
  };

  const profileCtx = buildProfileContext(profile);
  const prompt = `You are an expert competitive programming coach. Generate a detailed ${typeMap[type]} roadmap.

${profileCtx}

Create a structured JSON roadmap with this exact format:
{
  "title": "roadmap title",
  "description": "brief description",
  "totalWeeks": number,
  "weeks": [
    {
      "week": 1,
      "theme": "theme name",
      "goals": ["goal1", "goal2"],
      "topics": [
        {
          "name": "topic name",
          "resources": ["resource1", "resource2"],
          "problems": [
            { "name": "problem name", "platform": "leetcode|codeforces", "difficulty": "easy|medium|hard", "url": "url or null" }
          ],
          "estimatedHours": number
        }
      ],
      "milestone": "what to achieve by end of week"
    }
  ],
  "tips": ["tip1", "tip2", "tip3"],
  "expectedOutcome": "what user will achieve"
}

Make it highly personalized based on their current level. Respond ONLY with valid JSON.`;

  try {
    const model = getModel();
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(clean);
  } catch (err) {
    logger.error('Roadmap generation error', { error: err.message });
    throw new Error('Failed to generate roadmap. Please try again.');
  }
};

export const generateRecommendations = async (profile) => {
  const profileCtx = buildProfileContext(profile);
  const prompt = `You are an expert competitive programming coach. Recommend 10 specific problems.

${profileCtx}

Return a JSON array with this exact format:
[
  {
    "platform": "leetcode|codeforces",
    "problemId": "problem id or number",
    "problemName": "exact problem name",
    "problemUrl": "direct URL to the problem",
    "difficulty": "easy|medium|hard or rating number",
    "topic": "main topic",
    "reason": "1-2 sentence explanation of why this problem fits the user",
    "priority": 1-10
  }
]

Focus on their weak topics and skill level. Respond ONLY with valid JSON array.`;

  try {
    const model = getModel();
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(clean);
  } catch (err) {
    logger.error('Recommendations error', { error: err.message });
    throw new Error('Failed to generate recommendations.');
  }
};

export const generateContestAnalysis = async (profile, contests) => {
  const profileCtx = buildProfileContext(profile);
  const contestData = JSON.stringify(contests.slice(0, 10), null, 2);

  const prompt = `You are an expert competitive programming coach analyzing contest performance.

${profileCtx}

Recent Contest History:
${contestData}

Analyze the contest performance and return JSON:
{
  "overallTrend": "improving|declining|stable",
  "averageRatingChange": number,
  "strongPoints": ["point1", "point2"],
  "weakPoints": ["point1", "point2"],
  "mistakePatterns": ["pattern1", "pattern2"],
  "suggestions": ["suggestion1", "suggestion2", "suggestion3"],
  "nextContestGoal": "specific achievable goal",
  "timeManagementTips": ["tip1", "tip2"]
}

Respond ONLY with valid JSON.`;

  try {
    const model = getModel();
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const clean = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(clean);
  } catch (err) {
    logger.error('Contest analysis error', { error: err.message });
    throw new Error('Failed to generate contest analysis.');
  }
};

export const chatWithCoach = async (messages, profile, userMessage) => {
  const profileCtx = buildProfileContext(profile);

  const systemInstruction = `You are AlgoPilot AI, an expert competitive programming coach and mentor. You have deep knowledge of algorithms, data structures, competitive programming, and placement preparation.

${profileCtx}

You have access to the user's complete profile. Give personalized, specific, actionable advice. Be encouraging but realistic. When recommending problems, give exact names and platforms. Format your responses with clear sections when helpful. Keep responses concise but complete.`;

  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      systemInstruction,
    });

    const history = messages.slice(-10).map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const chat = model.startChat({ history: history.slice(0, -1) });
    const result = await chat.sendMessage(userMessage);
    return result.response.text();
  } catch (err) {
    logger.error('Chat error', { error: err.message });
    throw new Error('AI coach is temporarily unavailable. Please try again.');
  }
};
