import { useEffect, useRef, useState } from 'react';
import { useChatHistory, useSendMessage } from '../../../lib/hooks/useChat.js';
import { Card, CardBody } from '../../ui/Card.jsx';
import Badge from '../../ui/Badge.jsx';
import Button from '../../ui/Button.jsx';
import Spinner from '../../ui/Spinner.jsx';

const STARTERS = [
  'What are my weakest topics?',
  'Create a 30-day plan for interviews',
  'Which topic should I study first?',
  'Recommend my next practice problems',
  'Am I improving compared to before?',
];

// Mentor chatbot. Factual answers are grounded in the analytics engine server-side; the
// panel just renders the turn and surfaces any plan preview / resources it returns.
export default function ChatbotPanel({ platform }) {
  const history = useChatHistory(platform);
  const send = useSendMessage(platform);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [seeded, setSeeded] = useState(false);
  const [lastFailed, setLastFailed] = useState(null);
  const scroller = useRef(null);

  // Seed the view once from persisted history.
  useEffect(() => {
    if (!seeded && history.data?.messages) {
      setMessages(history.data.messages.map((m) => ({ role: m.role, content: m.content, source: m.source })));
      setSeeded(true);
    }
  }, [history.data, seeded]);

  useEffect(() => { scroller.current?.scrollTo?.({ top: scroller.current.scrollHeight, behavior: 'smooth' }); }, [messages, send.isPending]);

  const submit = (text) => {
    const message = (text ?? input).trim();
    if (!message || send.isPending) return;
    setInput('');
    setLastFailed(null);
    setMessages((m) => [...m, { role: 'user', content: message }]);
    send.mutate(message, {
      onSuccess: (res) => setMessages((m) => [...m, { role: 'assistant', content: res.reply, source: res.source, intent: res.intent, planPreview: res.planPreview, resources: res.resources }]),
      onError: () => setLastFailed(message),
    });
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col">
      <div ref={scroller} className="min-h-[320px] max-h-[60vh] space-y-3 overflow-y-auto pb-2">
        {messages.length === 0 && !history.isLoading && (
          <div className="space-y-3 py-6 text-center">
            <h2 className="font-display text-lg font-semibold">Your AlgoPilot mentor</h2>
            <p className="mx-auto max-w-md text-sm text-muted">Ask about your weak areas, build or tweak a plan, or get grounded guidance. Answers about your profile come straight from your analysis.</p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {STARTERS.map((s) => (
                <button key={s} onClick={() => submit(s)} className="rounded-full border border-line bg-panel px-3 py-1.5 text-xs text-muted hover:bg-subtle hover:text-ink">{s}</button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => <MessageBubble key={i} m={m} platform={platform} />)}

        {send.isPending && (
          <div className="flex items-center gap-2 text-sm text-muted"><Spinner size={16} /> Mentor is thinking…</div>
        )}
        {lastFailed && !send.isPending && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-weak/40 bg-subtle px-3 py-2 text-xs text-weak">
            <span>That message didn’t go through.</span>
            <Button size="sm" variant="secondary" onClick={() => submit(lastFailed)}>Retry</Button>
          </div>
        )}
      </div>

      <form className="mt-3 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <textarea
          rows={1} value={input} onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }}
          placeholder="Ask your mentor…  (Enter to send, Shift+Enter for newline)"
          className="max-h-32 min-h-[40px] flex-1 resize-y rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-brand"
        />
        <Button type="submit" loading={send.isPending} disabled={!input.trim()}>Send</Button>
      </form>
    </div>
  );
}

function MessageBubble({ m, platform }) {
  const isUser = m.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] rounded-xl2 px-4 py-2.5 text-sm ${isUser ? 'bg-brand text-white' : 'border border-line bg-panel'}`}>
        {!isUser && m.source === 'deterministic' && <Badge tone="neutral" className="mb-1.5">from your stats</Badge>}
        <p className="whitespace-pre-wrap">{m.content}</p>
        {m.resources?.length > 0 && (
          <ul className="mt-2 space-y-1 border-t border-line pt-2">
            {m.resources.map((r, k) => (
              <li key={k}><a href={r.url} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">{r.tag ? `${r.tag}: ` : ''}{r.title} ↗</a></li>
            ))}
          </ul>
        )}
        {m.planPreview && (
          <div className="mt-2 rounded-lg border border-line bg-subtle px-3 py-2 text-xs text-muted">
            Plan ready: {m.planPreview.overview?.durationDays}d · {m.planPreview.overview?.dailyMinutes} min/day · see the <span className="font-medium text-ink">Plan</span> tab.
          </div>
        )}
      </div>
    </div>
  );
}
