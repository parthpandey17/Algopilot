// AI composition — wires the concrete provider/repo/limiter into an AiService singleton.
// The OpenAI provider is only constructed when a key exists; otherwise the service runs
// in deterministic-only mode (still fully functional).
import { AiService } from './AiService.js';
import { AiRateLimiter } from './rateLimiter.js';
import { OpenAiProvider } from './providers/OpenAiProvider.js';
import { aiRepository } from './repositories/AiRepository.js';
import { aiConfig } from '../config/ai.js';
import * as registry from '../platforms/registry.js';
import { PlanService } from './plans/PlanService.js';
import { planRepository } from './plans/repositories/PlanRepository.js';
import { ChatService } from './chat/ChatService.js';
import { chatRepository } from './chat/repositories/ChatRepository.js';

const provider = aiConfig.enabled
  ? new OpenAiProvider({ apiKey: aiConfig.apiKey, model: aiConfig.model })
  : null;

export const aiService = new AiService({
  registry,
  aiRepo: aiRepository,
  provider,
  rateLimiter: new AiRateLimiter({ dailyLimit: aiConfig.dailyRequestLimit }),
  cfg: aiConfig,
});

// Feature 1 — preparation plans. Shares the provider + token accounting with reports,
// with its own daily request limiter so a chatty session can't starve coaching.
export const planService = new PlanService({
  registry,
  planRepo: planRepository,
  provider,
  rateLimiter: new AiRateLimiter({ dailyLimit: aiConfig.dailyRequestLimit }),
  aiRepo: aiRepository,
  cfg: aiConfig,
});

// Feature 2 — mentor chatbot. Delegates plan ops to planService; factual answers are
// deterministic, so it only consumes the provider for open-ended turns.
export const chatService = new ChatService({
  registry,
  chatRepo: chatRepository,
  planService,
  provider,
  rateLimiter: new AiRateLimiter({ dailyLimit: aiConfig.dailyRequestLimit }),
  aiRepo: aiRepository,
  cfg: aiConfig,
});

export default aiService;
