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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useDemo } from '../../context/DemoContext.tsx';
import { AiChatMessage, AiConversation } from '../../types/index.ts';
import { MarkdownRenderer } from '../../components/MarkdownRenderer.tsx';

const SUGGESTED_PROMPTS = [
  "Python dasturlash tilida ro'yxatlar (list) va sikllarni sodda misol bilan tushuntirib ber.",
  "Informatika darsida sun'iy intellekt qanday ishlashini 8-sinf o'quvchilariga tushuntirish rejasi tuz.",
  "43-maktabda IT klubi uchun 4 haftalik amaliy dastur taklif qil.",
  "Matematika fanidan kvadrat tenglamalarni yechish usullarini bosqichma-bosqich ko'rsat.",
];

export const AiAssistantPage: React.FC<{ openLoginModal: () => void }> = ({ openLoginModal }) => {
  const { isAuthenticated, authFetch } = useAuth();
  const { isDemoMode } = useDemo();

  const [aiStatus, setAiStatus] = useState<{ configured: boolean; model: string } | null>(null);
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setAiStatus({ configured: Boolean(d.configured), model: d.model || 'gemini-4-hydrogen' });
      })
      .catch(() => setAiStatus({ configured: false, model: 'gemini-4-hydrogen' }));
  }, []);

  const loadConversations = () => {
    if (!isAuthenticated || isDemoMode) {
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
  }, [isAuthenticated, isDemoMode]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSelectConversation = (conv: AiConversation) => {
    setActiveId(conv.id);
    setMessages(conv.messages || []);
    setError(null);
  };

  const handleNewChat = () => {
    setActiveId(null);
    setMessages([]);
    setError(null);
  };

  const handleDeleteConversation = async (id: string) => {
    if (!isAuthenticated || isDemoMode) return;
    const res = await authFetch(`/api/ai/conversations/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) {
        setActiveId(null);
        setMessages([]);
      }
    }
  };

  const sendMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;
    if (!isAuthenticated) {
      setError("AI Assistant bilan ishlash uchun avval tizimga kiring.");
      return;
    }

    setError(null);
    setSending(true);
    setInput('');

    const optimisticUserMsg: AiChatMessage = {
      id: `local-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const res = await authFetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: activeId || undefined,
          message: trimmed,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'AI javobini olishda xatolik yuz berdi.');
        setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
        return;
      }

      if (data.conversation) {
        setActiveId(data.conversation.id);
        setMessages(data.conversation.messages || []);
        setConversations((prev) => {
          const exists = prev.some((c) => c.id === data.conversation.id);
          return exists
            ? prev.map((c) => (c.id === data.conversation.id ? data.conversation : c))
            : [data.conversation, ...prev];
        });
      }
    } catch {
      setError("Server bilan bog'lanishda xatolik yuz berdi.");
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
    } finally {
      setSending(false);
    }
  };

  const handleRegenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUser) {
      sendMessage(lastUser.content);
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

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-cyan-400">
            SERVER-SIDE AI INTEGRATSIYA · {aiStatus?.model || 'gemini-4-hydrogen'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2.5">
            <Bot className="w-7 h-7 text-cyan-400" />
            <span>43 AI Assistant</span>
          </h1>
        </div>
        <button
          type="button"
          onClick={handleNewChat}
          className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-bold text-white inline-flex items-center gap-2 self-start"
        >
          <Plus className="w-4 h-4 text-cyan-400" />
          <span>Yangi suhbat</span>
        </button>
      </div>

      {/* Honest AI Configuration State */}
      {aiStatus && !aiStatus.configured && (
        <div className="glass-card rounded-2xl p-4 border-amber-500/30 bg-amber-500/5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <div className="font-bold text-amber-300">AI provayder sozlanmagan</div>
            <p className="text-slate-300 leading-relaxed">
              Server muhitida <code className="font-mono text-amber-200">GEMINI_API_KEY</code> o‘rnatilmagan. Real Gemini AI javoblarini ishga tushirish uchun server muhit o‘zgaruvchisiga haqiqiy API kalitini qo‘shing. Tizim soxta AI javoblarini yaratmaydi.
            </p>
          </div>
        </div>
      )}

      {isDemoMode && (
        <div className="glass-surface-subtle rounded-2xl p-3.5 text-xs text-cyan-200 flex items-center justify-between gap-3">
          <span>Demo rejimda real AI so‘rovlari yuborilmaydi. AI Assistantdan foydalanish uchun shaxsiy hisob bilan kiring.</span>
          <button
            type="button"
            onClick={openLoginModal}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold shrink-0"
          >
            Kirish
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[560px]">
        {/* Chat History Sidebar */}
        <aside className="lg:col-span-3 glass-card rounded-2xl p-3.5 flex flex-col justify-between max-h-[580px]">
          <div className="space-y-2 overflow-y-auto">
            <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Suhbatlar tarixi
            </div>
            {!isAuthenticated || isDemoMode ? (
              <div className="p-4 text-center text-xs text-slate-400">
                Suhbatlar tarixini saqlash uchun tizimga kiring.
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
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-400 transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Active Chat Workspace */}
        <section className="lg:col-span-9 glass-panel rounded-2xl flex flex-col max-h-[580px] overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-8 space-y-6">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 border border-white/10 flex items-center justify-center text-cyan-300">
                  <Sparkles className="w-7 h-7" />
                </div>
                <div className="max-w-md space-y-1.5">
                  <h2 className="text-lg font-extrabold text-white">43 AI Yordamchi bilan boshlang</h2>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Dasturlash, sun’iy intellekt, matematika, tabiiy fanlar va maktab loyihalari bo‘yicha savollaringizga o‘zbek tilida tushunarli javob oling.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-2xl">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={!isAuthenticated || isDemoMode || !aiStatus?.configured}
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
                    className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 ${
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
                        disabled={sending || !aiStatus?.configured}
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
            className="p-3.5 border-t border-white/10 bg-[#070D1F]/80 flex items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending || !isAuthenticated || isDemoMode || !aiStatus?.configured}
              placeholder={
                !isAuthenticated || isDemoMode
                  ? 'AI suhbat uchun tizimga kiring...'
                  : !aiStatus?.configured
                  ? 'GEMINI_API_KEY sozlanmagan...'
                  : 'Savolingizni yozing...'
              }
              className="flex-1 bg-[#0A132D] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={sending || !input.trim() || !isAuthenticated || isDemoMode || !aiStatus?.configured}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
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
