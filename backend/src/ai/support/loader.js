// Shared analytics loader for the AI features (reports, plans, chat).
// WHY: every AI feature must start from the SAME authoritative deterministic base so that
// plans and chat can never disagree with the coaching report. This centralizes the
// "resolve adapter -> read stored analytics -> build evidence pack -> build base report"
// path (the same one AiService uses) so plan/chat services don't each re-implement it.
import { NotFoundError } from '../../shared/errors/AppError.js';
import { buildBaseReport } from '../deterministic.js';

export async function loadBase(registry, userId, platform) {
  const adapter = registry.getPlatform(platform);
  if (!adapter) throw new NotFoundError(`Platform "${platform}" is not available`);
  const analytics = await adapter.readAnalytics(userId);
  if (!analytics) throw new NotFoundError(`No ${platform} analytics yet — connect and sync first`);
  const evidencePack = adapter.buildEvidencePack(analytics);
  const base = buildBaseReport(evidencePack);
  return { adapter, analytics, evidencePack, base, fingerprint: analytics.analyticsFingerprint };
}

// Profile handle for display/association (LeetCode uses username, Codeforces uses handle).
export function handleOf(analytics) {
  return analytics?.profile?.handle ?? analytics?.profile?.username ?? null;
}

export default loadBase;
