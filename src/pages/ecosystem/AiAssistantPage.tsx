import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Send,
  Plus,
  Trash2,
  Copy,
  Check,
  RotateCcw,
  AlertTriangle,
  Sparkles,
  MessageSquare,
  LogIn,
  History,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { AiChatMessage, AiConversation } from '../../types/index.ts';
import { MarkdownRenderer } from '../../components/MarkdownRenderer.tsx';

const SUGGESTED_PROMPTS = [
  "Matematika fanidan kvadrat tenglamalarni yechish usullarini bosqichma-bosqich tushuntirib ber.",
  "Ona tili va adabiyot darsiga insho yozish rejasini tuzishda yordam ber.",
  "Fizika yoki kimyo fanidan fan olimpiadasiga tayyorlanish uchun 4 haftalik reja tuzib ber.",
  "43-maktabda Zakovat intellektual o‘yinini o‘tkazish uchun 5 ta qiziqarli savol tuzib ber.",
];

export const AiAssistantPage: React.FC<{ openLoginModal: () => void }> = ({ openLoginModal }) => {
  const { isAuthenticated, authFetch } = useAuth();

  const [aiStatus, setAiStatus] = useState<{
    configured: boolean;
    model: string;
    fallbackModel?: string;
  } | null>(null);
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastModelUsed, setLastModelUsed] = useState<string | null>(null);
  const [showMobileHistory, setShowMobileHistory] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setAiStatus({
            configured: Boolean(d.configured),
            model: d.model || 'gemini-4-hydrogen',
            fallbackModel: d.fallbackModel || 'gemini-3.1-flash-lite',
          });
        } else {
          setAiStatus({ configured: false, model: 'gemini-4-hydrogen' });
        }
      })
      .catch(() => setAiStatus({ configured: false, model: 'gemini-4-hydrogen' }));
  }, []);

  const loadConversations = () => {
    if (!isAuthenticated) {
      setConversations([]);
      return;
    }
    authFetch('/api/ai/conversations')
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => {
        if (Array.isArray(list)) {
          setConversations(list);
          if (list.length > 0 && !activeId) {
            setActiveId(list[0].id);
            setMessages(list[0].messages || []);
          }
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadConversations();
  }, [isAuthenticated]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSelectConversation = (conv: AiConversation) => {
    setActiveId(conv.id);
    setMessages(conv.messages || []);
    setError(null);
    setShowMobileHistory(false);
  };

  const handleNewChat = () => {
    setActiveId(null);
    setMessages([]);
    setError(null);
    setLastModelUsed(null);
    setShowMobileHistory(false);
  };

  const handleDeleteConversation = async (id: string) => {
    if (!isAuthenticated) return;
    const res = await authFetch(`/api/ai/conversations/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) {
        setActiveId(null);
        setMessages([]);
      }
    }
  };

  const sendMessage = async (promptText: string, options?: { regenerate?: boolean }) => {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    setError(null);
    setSending(true);
    if (!options?.regenerate) {
      setInput('');
    }

    const previousSnapshot = messages;
    const optimisticUserMsg: AiChatMessage = {
      id: `local-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    let historyForRequest = previousSnapshot;
    if (options?.regenerate) {
      const copy = [...previousSnapshot];
      if (copy.length > 0 && copy[copy.length - 1].role === 'assistant') {
        copy.pop();
      }
      historyForRequest = copy;
      setMessages(copy);
    } else {
      setMessages((prev) => [...prev, optimisticUserMsg]);
    }

    try {
      const payload: Record<string, unknown> = {
        message: trimmed,
        regenerate: Boolean(options?.regenerate),
      };
      if (isAuthenticated && activeId) {
        payload.conversationId = activeId;
      }
      if (!isAuthenticated) {
        payload.history = historyForRequest.slice(-12);
      }

      const res = await authFetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'AI javobini olishda xatolik yuz berdi.');
        setMessages(previousSnapshot);
        return;
      }

      if (data.modelUsed) {
        setLastModelUsed(String(data.modelUsed));
      }

      if (data.conversation) {
        setMessages(data.conversation.messages || []);
        if (isAuthenticated && !data.ephemeral) {
          setActiveId(data.conversation.id);
          setConversations((prev) => {
            const exists = prev.some((c) => c.id === data.conversation.id);
            return exists
              ? prev.map((c) => (c.id === data.conversation.id ? data.conversation : c))
              : [data.conversation, ...prev];
          });
        }
      }
    } catch {
      setError("Server bilan bog'lanishda xatolik yuz berdi.");
      setMessages(previousSnapshot);
    } finally {
      setSending(false);
    }
  };

  const handleRegenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUser) {
      sendMessage(lastUser.content, { regenerate: true });
    }
  };

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const canSend = aiStatus === null ? true : aiStatus.configured;

  const historyContent = (
    <div className="space-y-2 overflow-y-auto flex-1 pr-0.5">
      <div className="px-2 py-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
        <span>Suhbatlar tarixi</span>
        <button
          type="button"
          onClick={() => setShowMobileHistory(false)}
          className="lg:hidden p-1 text-slate-400 hover:text-white"
          aria-label="Tarixni yopish"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {!isAuthenticated ? (
        <div className="p-4 text-center text-xs text-slate-400 space-y-3">
          <p className="leading-relaxed">
            Mehmon sifatida suhbatlashishingiz mumkin. Suhbat tarixini doimiy saqlash uchun tizimga kiring.
          </p>
          <button
            type="button"
            onClick={openLoginModal}
            className="w-full py-2 px-3 rounded-xl bg-blue-600/80 hover:bg-blue-600 text-white font-bold inline-flex items-center justify-center gap-1.5"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Tizimga kirish</span>
          </button>
        </div>
      ) : conversations.length === 0 ? (
        <div className="p-4 text-center text-xs text-slate-400">
          Hali saqlangan suhbatlar yo‘q.
        </div>
      ) : (
        conversations.map((conv) => (
          <div
            key={conv.id}
            className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs cursor-pointer transition-colors ${
              activeId === conv.id
                ? 'bg-blue-600/25 border border-blue-500/35 text-white'
                : 'hover:bg-white/[0.04] text-slate-300'
            }`}
            onClick={() => handleSelectConversation(conv)}
          >
            <div className="flex items-center gap-2 min-w-0">
              <MessageSquare className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate font-medium">{conv.title}</span>
            </div>
            <button
              type="button"
              aria-label="Suhbatni o‘chirish"
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteConversation(conv.id);
              }}
              className="opacity-70 lg:opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-400 transition-opacity shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-mono uppercase tracking-widest text-cyan-400 truncate">
            43-MAKTAB AI YORDAMCHISI · {lastModelUsed || aiStatus?.model || 'gemini-4-hydrogen'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2.5">
            <Bot className="w-7 h-7 text-cyan-400 shrink-0" />
            <span>43 AI Assistant</span>
          </h1>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setShowMobileHistory((v) => !v)}
            className="lg:hidden px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5"
          >
            <History className="w-4 h-4 text-cyan-400" />
            <span>Tarix</span>
          </button>
          <button
            type="button"
            onClick={handleNewChat}
            className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-bold text-white inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4 text-cyan-400" />
            <span>Yangi suhbat</span>
          </button>
        </div>
      </div>

      {/* Honest AI Configuration State */}
      {aiStatus && !aiStatus.configured && (
        <div className="glass-card rounded-2xl p-4 border-amber-500/30 bg-amber-500/5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <div className="font-bold text-amber-300">AI provayder sozlanmagan</div>
            <p className="text-slate-300 leading-relaxed">
              Server muhitida <code className="font-mono text-amber-200">GEMINI_API_KEY</code> o‘rnatilmagan. Real Gemini AI javoblarini ishga tushirish uchun server muhit o‘zgaruvchisiga haqiqiy API kalitini qo‘shing.
            </p>
          </div>
        </div>
      )}

      {/* Optional sign-in hint for guests (never blocks AI chat) */}
      {!isAuthenticated && (
        <div className="glass-surface-subtle rounded-2xl p-3 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2.5 border border-cyan-500/20">
          <span>
            43 AI bilan to‘g‘ridan-to‘g‘ri suhbatlashishingiz mumkin. Suhbatlar tarixini saqlash uchun tizimga kiring.
          </span>
          <button
            type="button"
            onClick={openLoginModal}
            className="px-3 py-1.5 rounded-lg bg-blue-600/80 hover:bg-blue-600 text-white font-bold shrink-0 inline-flex items-center gap-1.5"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Kirish</span>
          </button>
        </div>
      )}

      {/* Mobile collapsible history panel */}
      {showMobileHistory && (
        <div className="lg:hidden glass-card rounded-2xl p-3.5 max-h-64 flex flex-col">
          {historyContent}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Desktop Chat History Sidebar */}
        <aside className="hidden lg:flex lg:col-span-3 glass-card rounded-2xl p-3.5 flex-col h-[calc(100dvh-16rem)] min-h-[460px] max-h-[680px]">
          {historyContent}
        </aside>

        {/* Active Chat Workspace */}
        <section className="lg:col-span-9 glass-panel rounded-2xl flex flex-col h-[calc(100dvh-14.5rem)] lg:h-[calc(100dvh-16rem)] min-h-[440px] max-h-[680px] overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="min-h-full flex flex-col items-center justify-center text-center py-4 sm:py-8 space-y-5">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 border border-white/10 flex items-center justify-center text-cyan-300">
                  <Sparkles className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <div className="max-w-md space-y-1.5 px-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-white">
                    43 AI Yordamchi bilan boshlang
                  </h2>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Matematika, ona tili, tarix, fizika, kimyo, biologiya, ingliz tili va boshqa maktab fanlari bo‘yicha savollaringizga o‘zbek tilida tushunarli javob oling.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-2xl">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={!canSend || sending}
                      onClick={() => sendMessage(prompt)}
                      className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 text-left text-xs text-slate-300 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[92%] sm:max-w-[78%] rounded-2xl px-4 py-3 ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm'
                        : 'glass-surface-subtle text-slate-100'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    ) : (
                      <MarkdownRenderer content={msg.content} />
                    )}
                  </div>
                  {msg.role === 'assistant' && (
                    <div className="flex items-center gap-3 mt-1.5 px-1 text-[11px] text-slate-400">
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.id, msg.content)}
                        className="inline-flex items-center gap-1 hover:text-white"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedId === msg.id ? 'Nusxalandi' : 'Nusxalash'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRegenerate}
                        disabled={sending || !canSend}
                        className="inline-flex items-center gap-1 hover:text-white disabled:opacity-50"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Qayta yaratish</span>
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-cyan-300">
                <div className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                <span>43 AI javob tayyorlamoqda...</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {error && (
            <div className="mx-4 mb-2 px-3.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          {/* Message Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 sm:p-3.5 border-t border-white/10 bg-[#070D1F]/80 flex items-center gap-2 sm:gap-2.5 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending || !canSend}
              placeholder={
                aiStatus !== null && !aiStatus.configured
                  ? 'GEMINI_API_KEY sozlanmagan...'
                  : 'Savolingizni yozing...'
              }
              className="flex-1 min-w-0 bg-[#0A132D] border border-white/10 rounded-xl px-3.5 sm:px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={sending || !input.trim() || !canSend}
              className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Yuborish</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
