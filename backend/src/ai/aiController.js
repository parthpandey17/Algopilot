// AI controllers. GET returns the cached-or-generated report; POST forces regeneration.
// Both always return HTTP 200 with a report (deterministic fallback on any AI issue).
import { aiService } from './index.js';

export async function getReport(req, res, next) {
  try {
    const report = await aiService.generateReport(req.user.id, req.params.platform, { force: false });
    res.json({ data: report });
  } catch (err) { next(err); }
}

export async function refreshReport(req, res, next) {
  try {
    const report = await aiService.generateReport(req.user.id, req.params.platform, { force: true });
    res.json({ data: report });
  } catch (err) { next(err); }
}
