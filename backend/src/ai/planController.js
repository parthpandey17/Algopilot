// Preparation-plan controllers. Authorization is always from the verified req.user.id,
// never the request body, so a user can only ever touch their own plan. Each handler
// returns the uniform { data } envelope; errors go to the central funnel via next().
import { planService } from './index.js';

export async function getPlan(req, res, next) {
  try {
    const plan = await planService.getPlan(req.user.id, req.params.platform);
    res.json({ data: plan }); // null when the user has no plan yet
  } catch (err) { next(err); }
}

export async function generatePlan(req, res, next) {
  try {
    const plan = await planService.generate(req.user.id, req.params.platform, req.body);
    res.status(201).json({ data: plan });
  } catch (err) { next(err); }
}

export async function customizePlan(req, res, next) {
  try {
    const plan = await planService.customize(req.user.id, req.params.platform, req.body);
    res.json({ data: plan });
  } catch (err) { next(err); }
}

export async function updateProgress(req, res, next) {
  try {
    const plan = await planService.setProgress(req.user.id, req.params.platform, req.body);
    if (!plan) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No plan to update — generate one first' } });
    res.json({ data: plan });
  } catch (err) { next(err); }
}

export async function deletePlan(req, res, next) {
  try {
    await planService.deletePlan(req.user.id, req.params.platform);
    res.json({ data: { ok: true } });
  } catch (err) { next(err); }
}
