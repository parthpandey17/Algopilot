import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { aiApi } from '../services/api';
import { LoadingSpinner } from '../components/ui';
import { Send, Plus, Trash2, MessageSquare, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';

const STARTER_PROMPTS = [
  'How do I reach 1500 on Codeforces?',
  'Am I ready for placement interviews?',
  'What topics should I focus on next?',
  'How should I approach DP problems?',
  'Review my current progress and suggest improvements',
];

function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      {!isUser && (
        <div className="w-7 h-7 bg-gradient-to-br from-primary-400 to-lavender-500 rounded-xl flex items-center justify-center mr-2 flex-shrink-0 mt-0.5">
          <Zap className="w-3.5 h-3.5 text-white" />
        </div>
      )}
      <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${isUser
        ? 'bg-primary-500 text-white rounded-tr-sm'
        : 'bg-white border border-gray-100 shadow-card rounded-tl-sm'
      }`}>
        {isUser ? (
          <p className="text-sm">{message.content}</p>
        ) : (
          <div className="prose-chat">
            <ReactMarkdown>{message.content}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Coach() {
  const qc = useQueryClient();
  const [activeSession, setActiveSession] = useState(null);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const { data: sessions, isLoading: sessionsLoading } = useQuery({
    queryKey: ['chatSessions'],
    queryFn: () => aiApi.getSessions(),
    select: r => r.data,
  });

  const { data: sessionData, isLoading: messagesLoading } = useQuery({
    queryKey: ['chatSession', activeSession],
    queryFn: () => aiApi.getSession(activeSession),
    select: r => r.data,
    enabled: !!activeSession,
  });

  const createSession = useMutation({
    mutationFn: () => aiApi.createSession('New Chat'),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['chatSessions'] });
      setActiveSession(res.data.id);
    },
  });

  const sendMessage = useMutation({
    mutationFn: ({ sessionId, message }) => aiApi.sendMessage(sessionId, message),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['chatSession', activeSession] });
      qc.invalidateQueries({ queryKey: ['chatSessions'] });
      setInput('');
    },
    onError: (err) => toast.error(err.message || 'Failed to send message'),
  });

  const deleteSession = useMutation({
    mutationFn: (id) => aiApi.deleteSession(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ['chatSessions'] });
      if (activeSession === id) setActiveSession(null);
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [sessionData?.messages]);

  const handleSend = async (text) => {
    const msg = (text || input).trim();
    if (!msg || sendMessage.isPending) return;

    let sid = activeSession;
    if (!sid) {
      const res = await createSession.mutateAsync();
      sid = res.data.id;
    }
    sendMessage.mutate({ sessionId: sid, message: msg });
  };

  const messages = sessionData?.messages || [];

  return (
    <div className="flex h-[calc(100vh-120px)] gap-0 -m-6 overflow-hidden rounded-2xl border border-gray-100 shadow-card">
      {/* Sessions sidebar */}
      <div className="w-60 bg-gray-50/60 border-r border-gray-100 flex flex-col flex-shrink-0">
        <div className="p-3 border-b border-gray-100">
          <button
            onClick={() => createSession.mutate()}
            disabled={createSession.isPending}
            className="btn-primary w-full flex items-center justify-center gap-2 text-sm py-2"
          >
            <Plus className="w-4 h-4" /> New chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {sessionsLoading ? (
            <div className="flex justify-center pt-8"><LoadingSpinner size="sm" /></div>
          ) : sessions?.length === 0 ? (
            <p className="text-xs text-gray-400 text-center pt-8 px-3">No chats yet. Start a conversation!</p>
          ) : (
            sessions?.map(s => (
              <div
                key={s.id}
                className={`group flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer transition-colors ${activeSession === s.id ? 'bg-white shadow-card text-gray-900' : 'hover:bg-white/70 text-gray-600'}`}
                onClick={() => setActiveSession(s.id)}
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate">{s.title}</p>
                  <p className="text-xs text-gray-400">{new Date(s.updatedAt).toLocaleDateString()}</p>
                </div>
                <button
                  onClick={e => { e.stopPropagation(); deleteSession.mutate(s.id); }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 hover:text-red-500 text-gray-300 transition-all"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col bg-white min-w-0">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-primary-400 to-lavender-500 rounded-xl flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-sm">AlgoPilot AI Coach</p>
            <p className="text-xs text-gray-400">Personalized coaching based on your profile</p>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {!activeSession && !messagesLoading ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-primary-100 to-lavender-100 rounded-3xl flex items-center justify-center mb-4">
                <MessageSquare className="w-8 h-8 text-primary-500" />
              </div>
              <h3 className="font-bold text-gray-900 mb-1">Ask your AI Coach anything</h3>
              <p className="text-sm text-gray-400 mb-6 max-w-xs">Personalized coaching powered by your LeetCode & Codeforces stats.</p>
              <div className="grid sm:grid-cols-2 gap-2 w-full max-w-lg">
                {STARTER_PROMPTS.map(p => (
                  <button
                    key={p}
                    onClick={() => handleSend(p)}
                    className="text-left text-xs text-gray-600 bg-gray-50 hover:bg-primary-50 hover:text-primary-700 border border-gray-100 hover:border-primary-200 rounded-xl px-3 py-2.5 transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : messagesLoading ? (
            <div className="flex justify-center pt-12"><LoadingSpinner /></div>
          ) : (
            <>
              {messages.map((m) => <MessageBubble key={m.id} message={m} />)}
              {sendMessage.isPending && (
                <div className="flex justify-start mb-4">
                  <div className="w-7 h-7 bg-gradient-to-br from-primary-400 to-lavender-500 rounded-xl flex items-center justify-center mr-2 flex-shrink-0">
                    <Zap className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-sm px-4 py-3 shadow-card">
                    <div className="flex gap-1">
                      {[0, 1, 2].map(i => (
                        <div key={i} className="w-1.5 h-1.5 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input */}
        <div className="px-5 py-4 border-t border-gray-100 bg-white">
          <div className="flex gap-2 items-end">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
              }}
              placeholder="Ask anything about competitive programming..."
              rows={1}
              className="input resize-none leading-relaxed flex-1 py-3 min-h-[44px] max-h-32"
              style={{ overflowY: input.split('\n').length > 3 ? 'auto' : 'hidden' }}
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || sendMessage.isPending}
              className="btn-primary p-3 rounded-xl flex-shrink-0 h-11 w-11 flex items-center justify-center"
            >
              {sendMessage.isPending ? <LoadingSpinner size="sm" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-xs text-gray-300 mt-2 text-center">Enter to send · Shift+Enter for new line</p>
        </div>
      </div>
    </div>
  );
}
