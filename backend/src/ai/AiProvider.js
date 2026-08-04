// AiProvider PORT (Phase 2/6). Swappable LLM backend behind one method.
// WHY: the AI service depends only on this interface, so OpenAI can be replaced (or a
// fake injected in tests) without touching service logic. Failover to a second provider
// is a composition concern, OFF by default in v1.
export class AiProvider {
  // eslint-disable-next-line no-unused-vars
  async generate({ system, user, maxTokens, temperature }) {
    throw new Error('AiProvider.generate not implemented');
  }
}
export default AiProvider;
