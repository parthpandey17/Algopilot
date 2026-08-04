// LeetcodeAdapter — implements the PlatformAdapter contract for LeetCode.
// WHY: this is the single integration point. The sync engine (Stage 8.4) drives
// validateIdentifier -> fetchRaw -> normalize -> computeAnalytics -> save with zero
// LeetCode-specific knowledge; all of that lives here + the analysis/ modules.
// Contest data is stored in its own collection (Phase 3 isolation).

import { PlatformAdapter } from '../PlatformAdapter.js';
import { scoringConfig } from '../../config/scoring.js';
import { httpClient } from '../../shared/http/httpClient.js';
import { leetcodeRepository } from './repositories/LeetcodeRepository.js';
import { fetchLeetcodeRaw } from './utils/graphql.js';
import { normalizeLeetcode } from './normalize.js';
import { computeLeetcodeAnalytics, buildEvidencePack, buildSnapshot } from './analysis/index.js';
import { slopeTrend, slope } from '../../shared/utils/stats.js';

export class LeetcodeAdapter extends PlatformAdapter {
  // `deps` is injectable so tests can pass a fake http client + repo (no network/DB).
  constructor({ client = httpClient, repo = leetcodeRepository, cfg = scoringConfig.leetcode } = {}) {
    super();
    this.client = client;
    this.repo = repo;
    this.cfg = cfg;
  }

  get key() { return 'leetcode'; }
  get displayName() { return 'LeetCode'; }
  get capabilities() {
    return { hasContests: true, hasRatingSystem: false, hasHeatmap: true, tagTaxonomy: 'leetcode', difficultyModel: 'categorical' };
  }

  validateIdentifier(identifier) {
    const id = String(identifier ?? '').trim();
    if (!/^[A-Za-z0-9_-]{1,25}$/.test(id)) {
      return { valid: false, error: 'LeetCode username must be 1-25 chars: letters, digits, _ or -' };
    }
    return { valid: true, normalizedId: id };
  }

  async fetchRaw(normalizedId) {
    return fetchLeetcodeRaw(this.client, normalizedId);
  }

  normalize(raw) {
    return normalizeLeetcode(raw);
  }

  computeAnalytics(normalized) {
    const analytics = computeLeetcodeAnalytics(normalized, this.cfg);
    // Attach a compact contest analysis (stored separately by save()).
    analytics._contests = computeContestAnalysis(normalized.contests ?? []);
    return analytics;
  }

  async save({ userId, connectionId }, analytics) {
    const contests = analytics._contests ?? { contests: [], trends: null };
    delete analytics._contests;
    await this.repo.saveAnalytics(userId, connectionId, analytics);
    await this.repo.saveContests(userId, contests);
    // Daily historical snapshot (one row per day; re-sync overwrites today's).
    const date = new Date().toISOString().slice(0, 10);
    await this.repo.saveSnapshot(userId, date, buildSnapshot(analytics));
  }

  async readAnalytics(userId) {
    return this.repo.getAnalytics(userId);
  }

  async readContests(userId) {
    return this.repo.getContests(userId);
  }

  async readSnapshots(userId) {
    return this.repo.getSnapshots(userId);
  }

  buildEvidencePack(analytics) {
    return buildEvidencePack(analytics);
  }

  buildSnapshot(analytics) {
    return buildSnapshot(analytics);
  }

  async purge({ userId }) {
    await this.repo.purge(userId);
  }
}

// Contest analysis (Phase 5 §9.1, LeetCode). Kept modest for v1.
function computeContestAnalysis(contests) {
  if (!contests.length) return { contests: [], trends: null };
  const ratingSeries = contests.map((c) => c.rating).filter((r) => r != null);
  return {
    contests: contests.map((c) => ({
      title: c.title,
      date: c.date,
      rating: c.rating,
      ranking: c.ranking,
      solved: c.problemsSolved,
      totalProblems: c.totalProblems,
      finishTimeSeconds: c.finishTimeSeconds,
    })),
    trends: {
      contestsAttended: contests.length,
      ratingSeries,
      ratingDirection: slopeTrend(ratingSeries, 5),
      ratingSlope: Number(slope(ratingSeries).toFixed(2)),
      avgSolvedPerContest: Number(
        (contests.reduce((s, c) => s + (c.problemsSolved ?? 0), 0) / contests.length).toFixed(2),
      ),
    },
  };
}

export const leetcodeAdapter = new LeetcodeAdapter();
export default leetcodeAdapter;
