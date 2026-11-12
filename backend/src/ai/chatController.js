// Chatbot controllers. Conversations are scoped to the verified req.user.id + platform,
// so histories can never leak across users or profiles. `ask` always returns HTTP 200 with
// an answer (the service degrades to a deterministic reply on any AI issue).
import { chatService } from './index.js';

export async function getConversation(req, res, next) {
  try {
    const data = await chatService.getConversation(req.user.id, req.params.platform);
    res.json({ data });
  } catch (err) { next(err); }
}

export async function postMessage(req, res, next) {
  try {
    const data = await chatService.ask(req.user.id, req.params.platform, req.body.message);
    res.json({ data });
  } catch (err) { next(err); }
}

export async function clearConversation(req, res, next) {
  try {
    await chatService.clearConversation(req.user.id, req.params.platform);
    res.json({ data: { ok: true } });
  } catch (err) { next(err); }
}
