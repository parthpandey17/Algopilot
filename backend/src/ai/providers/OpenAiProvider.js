// OpenAiProvider — calls OpenAI's chat completions endpoint via the injected http client.
// Returns { text, usage:{promptTokens, completionTokens} }. Throws UpstreamError on failure
// (the service catches it and falls back to the deterministic report).
import { httpClient } from '../../shared/http/httpClient.js';
import { AiProvider } from '../AiProvider.js';
import { UpstreamError } from '../../shared/errors/AppError.js';

const ENDPOINT = 'https://api.openai.com/v1/chat/completions';

export class OpenAiProvider extends AiProvider {
  constructor({ apiKey, model, client = httpClient } = {}) {
    super();
    this.apiKey = apiKey;
    this.model = model;
    this.client = client;
  }

  async generate({ system, user, maxTokens = 700, temperature = 0.4 }) {
    if (!this.apiKey) throw new UpstreamError('OpenAI API key not configured');
    const body = {
      model: this.model,
      max_tokens: maxTokens,
      temperature,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    };
    const json = await this.client.postJson(ENDPOINT, body, { Authorization: `Bearer ${this.apiKey}` });
    const text = json.choices?.[0]?.message?.content;
    if (!text) throw new UpstreamError('OpenAI returned no content');
    return {
      text,
      usage: {
        promptTokens: json.usage?.prompt_tokens ?? 0,
        completionTokens: json.usage?.completion_tokens ?? 0,
      },
    };
  }
}
export default OpenAiProvider;
