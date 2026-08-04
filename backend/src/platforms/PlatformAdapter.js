// PlatformAdapter — the contract every platform module implements.
// WHY: the sync engine and AI/analytics layers speak ONLY this interface, resolved
// from the registry by key. That is what makes "add a platform without touching
// existing code" real: a new judge = a new subclass + one registry.register call.
// The base class throws for unimplemented methods so a half-built adapter fails loudly.
//
// Canonical pipeline the sync worker drives:
//   validateIdentifier(id) -> { valid, normalizedId, error? }   (fast, format-only)
//   fetchRaw(normalizedId) -> RawSnapshot                        (network; may throw)
//   normalize(raw)         -> NormalizedProfile                  (canonical shape)
//   computeAnalytics(norm) -> AnalyticsResult { analyticsFingerprint, ... }
//   save(ctx, result)      -> void                               (platform's own repos)
// AI / snapshots (later stages) additionally use:
//   buildEvidencePack(analytics) / buildSnapshot(analytics)

export class PlatformAdapter {
  get key() {
    throw new Error('PlatformAdapter.key not implemented');
  }

  get displayName() {
    throw new Error('PlatformAdapter.displayName not implemented');
  }

  // Capability flags drive which UI tabs/charts render and which pipeline steps run.
  get capabilities() {
    return {
      hasContests: false,
      hasRatingSystem: false,
      hasHeatmap: false,
      tagTaxonomy: 'none',
      difficultyModel: 'none',
    };
  }

  // eslint-disable-next-line no-unused-vars
  validateIdentifier(identifier) {
    throw new Error(`[${this.key}] validateIdentifier not implemented`);
  }

  // eslint-disable-next-line no-unused-vars
  async fetchRaw(normalizedId) {
    throw new Error(`[${this.key}] fetchRaw not implemented`);
  }

  // eslint-disable-next-line no-unused-vars
  normalize(raw) {
    throw new Error(`[${this.key}] normalize not implemented`);
  }

  // eslint-disable-next-line no-unused-vars
  computeAnalytics(normalized) {
    throw new Error(`[${this.key}] computeAnalytics not implemented`);
  }

  // eslint-disable-next-line no-unused-vars
  async save(ctx, analyticsResult) {
    throw new Error(`[${this.key}] save not implemented`);
  }

  // eslint-disable-next-line no-unused-vars
  buildEvidencePack(analyticsResult) {
    throw new Error(`[${this.key}] buildEvidencePack not implemented`);
  }

  // eslint-disable-next-line no-unused-vars
  buildSnapshot(analyticsResult) {
    throw new Error(`[${this.key}] buildSnapshot not implemented`);
  }

  // Optional: platform data purge on disconnect. Default no-op; platforms override
  // once they have analytics/snapshot/contest collections (Stage 8.5+).
  // eslint-disable-next-line no-unused-vars
  async purge(ctx) {
    /* no-op until the platform owns collections */
  }
}

export default PlatformAdapter;
