import axios from 'axios';
import { cacheGet, cacheSet } from '../config/redis.js';
import { logger } from '../utils/logger.js';

const LC_GRAPHQL = 'https://leetcode.com/graphql';

const lcQuery = `
query getUserProfile($username: String!) {
  matchedUser(username: $username) {
    username
    submitStats: submitStatsGlobal {
      acSubmissionNum {
        difficulty
        count
      }
    }
    profile {
      ranking
    }
    tagProblemCounts {
      advanced {
        tagName
        problemsSolved
      }
      intermediate {
        tagName
        problemsSolved
      }
      fundamental {
        tagName
        problemsSolved
      }
    }
  }
  userContestRanking(username: $username) {
    rating
    globalRanking
    topPercentage
    attendedContestsCount
  }
}`;

export const fetchLeetCodeProfile = async (username) => {
  const cacheKey = `lc:profile:${username}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  try {
    const { data } = await axios.post(
      LC_GRAPHQL,
      { query: lcQuery, variables: { username } },
      {
        headers: {
          'Content-Type': 'application/json',
          'Referer': 'https://leetcode.com',
          'User-Agent': 'Mozilla/5.0',
        },
        timeout: 10000,
      }
    );

    if (!data.data?.matchedUser) {
      return null;
    }

    const { matchedUser, userContestRanking } = data.data;
    const stats = matchedUser.submitStats.acSubmissionNum;

    const getCount = (diff) => stats.find(s => s.difficulty === diff)?.count || 0;

    const allTags = [
      ...(matchedUser.tagProblemCounts?.advanced || []),
      ...(matchedUser.tagProblemCounts?.intermediate || []),
      ...(matchedUser.tagProblemCounts?.fundamental || []),
    ];

    const topicDistribution = allTags
      .filter(t => t.problemsSolved > 0)
      .sort((a, b) => b.problemsSolved - a.problemsSolved)
      .slice(0, 20)
      .reduce((acc, t) => ({ ...acc, [t.tagName]: t.problemsSolved }), {});

    const result = {
      username,
      totalSolved: getCount('All'),
      easySolved: getCount('Easy'),
      mediumSolved: getCount('Medium'),
      hardSolved: getCount('Hard'),
      contestRating: userContestRanking?.rating ? Math.round(userContestRanking.rating) : null,
      globalRanking: userContestRanking?.globalRanking,
      topPercentage: userContestRanking?.topPercentage,
      topicDistribution,
    };

    await cacheSet(cacheKey, result, 1800); // 30 min cache
    return result;
  } catch (err) {
    logger.error('LeetCode fetch error', { username, error: err.message });
    throw new Error(`Failed to fetch LeetCode profile: ${err.message}`);
  }
};

export const fetchLeetCodeContests = async (username) => {
  const cacheKey = `lc:contests:${username}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const query = `
    query userContestRankingInfo($username: String!) {
      userContestRankingHistory(username: $username) {
        attended
        rating
        ranking
        trendDirection
        problemsSolved
        totalProblems
        finishTimeInSeconds
        contest {
          title
          startTime
        }
      }
    }`;

  try {
    const { data } = await axios.post(
      LC_GRAPHQL,
      { query, variables: { username } },
      { headers: { 'Content-Type': 'application/json', 'Referer': 'https://leetcode.com' }, timeout: 10000 }
    );

    const history = (data.data?.userContestRankingHistory || [])
      .filter(c => c.attended)
      .map(c => ({
        contestName: c.contest.title,
        rank: c.ranking,
        rating: Math.round(c.rating),
        problemsSolved: c.problemsSolved,
        totalProblems: c.totalProblems,
        contestDate: new Date(c.contest.startTime * 1000),
      }))
      .slice(-20);

    await cacheSet(cacheKey, history, 3600);
    return history;
  } catch (err) {
    logger.error('LeetCode contests fetch error', { username, error: err.message });
    return [];
  }
};
