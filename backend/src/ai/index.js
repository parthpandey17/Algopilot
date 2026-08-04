// AI composition — wires the concrete provider/repo/limiter into an AiService singleton.
// The OpenAI provider is only constructed when a key exists; otherwise the service runs
// in deterministic-only mode (still fully functional).
import { AiService } from './AiService.js';
import { AiRateLimiter } from './rateLimiter.js';
import { OpenAiProvider } from './providers/OpenAiProvider.js';
import { aiRepository } from './repositories/AiRepository.js';
import { aiConfig } from '../config/ai.js';
import * as registry from '../platforms/registry.js';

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

export default aiService;
