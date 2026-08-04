// CodeforcesAdapter — implements PlatformAdapter for Codeforces. Fully independent
// from LeetCode: CF tags + numeric ratings + rating zones. Same contract, different
// analytics — the isolation principle in code.
import { PlatformAdapter } from '../PlatformAdapter.js';
import { scoringConfig } from '../../config/scoring.js';
import { httpClient } from '../../shared/http/httpClient.js';
import { codeforcesRepository } from './repositories/CodeforcesRepository.js';
import { fetchCodeforcesRaw } from './utils/api.js';
import { normalizeCodeforces } from './normalize.js';
import { computeCodeforcesAnalytics, buildEvidencePack, buildSnapshot, computeContestAnalysis } from './analysis/index.js';

export class CodeforcesAdapter extends PlatformAdapter {
  constructor({ client = httpClient, repo = codeforcesRepository, cfg = scoringConfig.codeforces } = {}) {
    super();
    this.client = client; this.repo = repo; this.cfg = cfg;
  }
  get key() { return 'codeforces'; }
  get displayName() { return 'Codeforces'; }
  get capabilities() {
    return { hasContests: true, hasRatingSystem: true, hasHeatmap: true, tagTaxonomy: 'codeforces', difficultyModel: 'numeric-rating' };
  }
  validateIdentifier(identifier) {
    const id = String(identifier ?? '').trim();
    if (!/^[A-Za-z0-9_.-]{1,24}$/.test(id)) return { valid: false, error: 'Codeforces handle must be 1-24 chars: letters, digits, _ . -' };
    return { valid: true, normalizedId: id };
  }
  async fetchRaw(normalizedId) { return fetchCodeforcesRaw(this.client, normalizedId); }
  normalize(raw) { return normalizeCodeforces(raw); }
  computeAnalytics(normalized) {
    const analytics = computeCodeforcesAnalytics(normalized, this.cfg);
    analytics._contests = computeContestAnalysis(normalized.contests ?? []);
    return analytics;
  }
  async save({ userId, connectionId }, analytics) {
    const contests = analytics._contests ?? { contests: [], trends: null };
    delete analytics._contests;
    await this.repo.saveAnalytics(userId, connectionId, analytics);
    await this.repo.saveContests(userId, contests);
    const date = new Date().toISOString().slice(0, 10);
    await this.repo.saveSnapshot(userId, date, buildSnapshot(analytics));
  }
  async readAnalytics(userId) { return this.repo.getAnalytics(userId); }
  async readContests(userId) { return this.repo.getContests(userId); }
  async readSnapshots(userId) { return this.repo.getSnapshots(userId); }
  buildEvidencePack(a) { return buildEvidencePack(a); }
  buildSnapshot(a) { return buildSnapshot(a); }
  async purge({ userId }) { await this.repo.purge(userId); }
}
export const codeforcesAdapter = new CodeforcesAdapter();
export default codeforcesAdapter;
