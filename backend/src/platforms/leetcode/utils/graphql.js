// LeetCode data fetch (public GraphQL at leetcode.com/graphql).
// WHY an injected http client: fetchRaw is the only network-touching part; injecting
// the client means the adapter's pipeline is testable with a fake that returns a
// fixture (no network). These queries request only PUBLIC profile data (Phase-1
// public-data-only constraint) — never credentials or private submissions.

const ENDPOINT = 'https://leetcode.com/graphql';

const PROFILE_QUERY = `
query userPublicProfile($username: String!) {
  matchedUser(username: $username) {
    username
    profile { ranking reputation countryName userAvatar }
    submitStatsGlobal { acSubmissionNum { difficulty count submissions } }
    tagProblemCounts {
      advanced { tagName tagSlug problemsSolved }
      intermediate { tagName tagSlug problemsSolved }
      fundamental { tagName tagSlug problemsSolved }
    }
    languageProblemCount { languageName problemsSolved }
    userCalendar { submissionCalendar }
  }
  recentAcSubmissionList(username: $username, limit: 20) { title titleSlug timestamp }
  userContestRankingHistory(username: $username) {
    attended rating ranking problemsSolved totalProblems finishTimeInSeconds
    contest { title startTime }
  }
}`;

// Fetch the raw GraphQL payload. `client` is a shared HttpClient (or a fake in tests).
export async function fetchLeetcodeRaw(client, username) {
  const payload = { query: PROFILE_QUERY, variables: { username } };
  const json = await client.postJson(ENDPOINT, payload, {
    Referer: 'https://leetcode.com',
    'User-Agent': 'coding-profile-analyzer',
  });
  if (json.errors || !json.data?.matchedUser) {
    const err = new Error('LeetCode user not found');
    err.code = 'PROFILE_NOT_FOUND';
    throw err;
  }
  return json.data;
}

export { ENDPOINT, PROFILE_QUERY };
