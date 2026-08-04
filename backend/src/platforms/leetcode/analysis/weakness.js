// LeetCode weak-topic detection (Phase 5 §5 + Phase 6 §0 hybrid modifier).
// Confidence is the PRIMARY ranker; a small, capped modifier from *significant*
// behavioral detectors nudges ranking. Non-significant detectors are evidence-only
// (already reflected inside confidence, so scoring them would double-count).
import { clamp } from '../../../shared/utils/stats.js';
import { topicConfidence, consistencyScore, percentile } from './confidence.js';

// Significant detectors that MODIFY ranking (behavioral patterns confidence can't see).
const SIGNIFICANT = new Set(['D3', 'D7', 'D5star']);

export function detectTopicSignals(card, ctx, cfg) {
  const t = cfg.thresholds;
  const d = [];
  const { problemsSolved: solved, acceptance, totalSubs: attempts, averageAttempts: avg,
    recencyDays, progress, consistencyScore: cons, emh } = card;

  if (solved < Math.max(5, ctx.solvedP25)) d.push('D1');                                              // under-practiced
  if (acceptance != null && acceptance < t.poorAccuracy && attempts >= t.minAttemptsForAccuracySignal) d.push('D2'); // poor accuracy
  if (recencyDays != null && recencyDays >= t.abandonedIdleDays && (progress ?? 1) < 0.5 && solved >= 3) d.push('D3'); // abandoned (significant)
  if (recencyDays != null && recencyDays > t.staleDays) d.push('D4');                                 // solved long ago
  if (avg != null && avg > t.repeatedFailAttempts) d.push('D5');                                      // repeated failures
  if (avg != null && avg > t.repeatedFailAttempts && solved >= t.substantialPractice) d.push('D5star'); // fails despite practice (significant)
  if (cons < t.lowConsistency) d.push('D6');                                                          // low consistency
  if ((emh.medium + emh.hard) === 0 && solved >= 5) d.push('D7');                                     // difficulty stalled (significant)

  return d;
}

export function analyzeTopics(topics, cfg) {
  const solvedP25 = percentile(topics.map((t) => t.solved ?? 0), 25);
  const ctx = { solvedP25 };

  // 1) enrich each topic into a full card with confidence + derived metrics
  const cards = topics.map((topic) => {
    const conf = topicConfidence(topic, cfg);
    return {
      tag: topic.tag,
      problemsSolved: topic.solved ?? 0,
      acceptance: topic.acceptance ?? null,
      averageAttempts: topic.averageAttempts ?? null,
      emh: topic.emh ?? { easy: 0, medium: 0, hard: 0 },
      recencyDays: conf.recencyDays,
      progress: topic.attempted ? topic.solved / topic.attempted : null,
      progressEstimated: true,
      consistencyScore: Math.round(consistencyScore(topic.weeklyActivity ?? [])),
      confidence: Math.round(conf.confidence),
      totalSubs: topic.totalSubs ?? 0,
      partial: conf.partial,
    };
  });

  // 2) detectors + hybrid weakness score
  const scored = cards.map((card) => {
    const detectors = detectTopicSignals(card, ctx, cfg);
    const significant = detectors.filter((x) => SIGNIFICANT.has(x)).length;
    const modifier = Math.min(significant * cfg.detectorModifier.delta, cfg.detectorModifier.cap);
    const weaknessScore = clamp(100 - card.confidence + modifier, 0, 100);
    return { ...card, detectors, weaknessScore };
  });

  // 3) weak candidates: solved>0 AND (low confidence OR >=2 detectors), ranked by weakness
  const candidates = scored
    .filter((c) => c.problemsSolved > 0 && (c.confidence < cfg.thresholds.weakConfidence || c.detectors.length >= 2))
    .sort(
      (a, b) =>
        b.weaknessScore - a.weaknessScore ||
        b.detectors.length - a.detectors.length ||
        (a.acceptance ?? 1) - (b.acceptance ?? 1) ||
        a.problemsSolved - b.problemsSolved,
    );

  const weakTopics = candidates.map((c, i) => ({
    tag: c.tag,
    weaknessRank: i + 1,
    confidence: c.confidence,
    weaknessScore: Math.round(c.weaknessScore),
    detectors: c.detectors,
    metrics: {
      problemsSolved: c.problemsSolved,
      acceptance: c.acceptance,
      averageAttempts: c.averageAttempts,
      recencyDays: c.recencyDays,
      emh: c.emh,
      progress: c.progress,
      progressEstimated: true,
      consistencyScore: c.consistencyScore,
    },
  }));

  const rankByTag = new Map(weakTopics.map((w) => [w.tag, w.weaknessRank]));
  const fullCards = scored.map((c) => ({
    tag: c.tag,
    problemsSolved: c.problemsSolved,
    acceptance: c.acceptance,
    averageAttempts: c.averageAttempts,
    emh: c.emh,
    recencyDays: c.recencyDays,
    progress: c.progress,
    progressEstimated: true,
    consistencyScore: c.consistencyScore,
    confidence: c.confidence,
    weaknessRank: rankByTag.get(c.tag) ?? null,
  }));

  const classification = {
    most: [...fullCards].sort((a, b) => b.problemsSolved - a.problemsSolved).slice(0, 5).map((c) => c.tag),
    least: fullCards.filter((c) => c.problemsSolved > 0).sort((a, b) => a.problemsSolved - b.problemsSolved).slice(0, 5).map((c) => c.tag),
    untouched: fullCards.filter((c) => c.problemsSolved === 0).map((c) => c.tag),
    strong: fullCards.filter((c) => c.confidence >= cfg.thresholds.strongConfidence).map((c) => c.tag),
    weak: weakTopics.map((w) => w.tag),
  };

  return { topics: fullCards, weakTopics, classification };
}
