// LiveDataSource — reads real analytics for authenticated users.
// WHY: delegates to each platform's adapter (registry) for reads, so this stays
// platform-agnostic (no imports of leetcode/codeforces). Applies the shared cache
// with stale-while-revalidate metadata so the dashboard reads are fast (Phase 2/3).
import { DataSource } from './DataSource.js';
import { NotFoundError } from '../errors/AppError.js';

export class LiveDataSource extends DataSource {
  constructor({ registry, cache }) {
    super();
    this.registry = registry;
    this.cache = cache;
  }

  _adapter(platform) {
    const a = this.registry.getPlatform(platform);
    if (!a) throw new NotFoundError(`Platform "${platform}" is not available`);
    return a;
  }

  async getAnalytics(userId, platform) {
    const key = `analytics:${platform}:${userId}:full`;
    const cached = this.cache ? await this.cache.get(key) : null;
    if (cached) return { data: cached, meta: { source: 'cache' } };

    const adapter = this._adapter(platform);
    const doc = await adapter.readAnalytics(userId);
    if (!doc) throw new NotFoundError(`No ${platform} analytics yet — connect and sync first`);

    if (this.cache) await this.cache.set(key, doc, 3600);
    return { data: doc, meta: { source: 'live', computedAt: doc.computedAt } };
  }

  async getContests(userId, platform) {
    const adapter = this._adapter(platform);
    const doc = await adapter.readContests(userId);
    return { data: doc ?? { contests: [], trends: null }, meta: { source: 'live' } };
  }

  async getHistory(userId, platform) {
    const adapter = this._adapter(platform);
    const series = await adapter.readSnapshots(userId);
    return { data: { series: series ?? [] }, meta: { source: 'live' } };
  }
}

export default LiveDataSource;
