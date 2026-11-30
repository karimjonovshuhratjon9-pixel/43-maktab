import React, { useEffect, useState } from 'react';
import { Megaphone, Plus, ThumbsUp, MessageSquare, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useDemo } from '../../context/DemoContext.tsx';
import { StudentVoiceProposal, VoiceCategory, VoiceStatus } from '../../types/index.ts';

const CATEGORIES: VoiceCategory[] = ['IT', "Ta'lim", 'Maktab infratuzilmasi', 'Tadbirlar', 'Innovatsiya', 'Boshqa'];
const STATUSES: VoiceStatus[] = [
  'Yangi',
  "Ko'rib chiqilmoqda",
  'Qabul qilindi',
  'Amalga oshirilmoqda',
  'Yakunlandi',
  'Rad etildi',
];

export const StudentVoicePage: React.FC<{ openLoginModal: () => void }> = ({ openLoginModal }) => {
  const { isAuthenticated, isAdmin, authFetch } = useAuth();
  const { isDemoMode, demoVoice, addDemoVoice, toggleDemoVoiceVote } = useDemo();

  const [proposals, setProposals] = useState<StudentVoiceProposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('Hammasi');
  const [sortBy, setSortBy] = useState<'votes' | 'newest'>('votes');

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<VoiceCategory>('IT');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<StudentVoiceProposal | null>(null);
  const [adminRespText, setAdminRespText] = useState('');
  const [adminStatus, setAdminStatus] = useState<VoiceStatus>("Ko'rib chiqilmoqda");

  const loadVoice = () => {
    if (isDemoMode) {
      setProposals(demoVoice);
      setLoading(false);
      return;
    }
    setLoading(true);
    authFetch(`/api/voice?sort=${sortBy}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setProposals(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadVoice();
  }, [isDemoMode, isAuthenticated, sortBy, demoVoice]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isDemoMode) {
      addDemoVoice({ title, category, description });
      setShowForm(false);
      setTitle('');
      setDescription('');
      return;
    }

    if (!isAuthenticated) {
      openLoginModal();
      return;
    }

    setSubmitting(true);
    try {
      const res = await authFetch('/api/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, category, description }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Taklif yuborishda xatolik');
      setShowForm(false);
      setTitle('');
      setDescription('');
      loadVoice();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (id: string) => {
    if (isDemoMode) {
      toggleDemoVoiceVote(id);
      return;
    }
    if (!isAuthenticated) {
      openLoginModal();
      return;
    }
    const res = await authFetch(`/api/voice/${id}/vote`, { method: 'POST' });
    if (res.ok) {
      const updated = await res.json();
      setProposals((prev) => prev.map((p) => (p.id === id ? updated : p)));
      if (selected?.id === id) setSelected(updated);
    }
  };

  const handleAdminModerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !isAdmin || isDemoMode) return;
    const res = await authFetch(`/api/voice/${selected.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: adminStatus, adminResponse: adminRespText }),
    });
    if (res.ok) {
      const updated = await res.json();
      setProposals((prev) => prev.map((p) => (p.id === selected.id ? updated : p)));
      setSelected(updated);
    }
  };

  const filtered = proposals
    .filter((p) => categoryFilter === 'Hammasi' || p.category === categoryFilter)
    .sort((a, b) =>
      sortBy === 'votes'
        ? b.votesCount - a.votesCount
        : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-violet-400">
            O‘QUVCHILAR TASHABBUSI VA OVOZ BERISH
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2.5">
            <Megaphone className="w-7 h-7 text-violet-400" />
            <span>Student Voice</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Maktab hayotini yaxshilash bo‘yicha g‘oyalaringizni taklif qiling va eng muhim tashabbuslarga ovoz bering.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!isAuthenticated && !isDemoMode) {
              openLoginModal();
              return;
            }
            setShowForm(!showForm);
          }}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white text-xs font-bold inline-flex items-center gap-2 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Taklif yuborish</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['Hammasi', ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                categoryFilter === cat
                  ? 'bg-violet-600 text-white'
                  : 'glass-surface-subtle text-slate-300 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="bg-[#080F24] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white"
        >
          <option value="votes">Ko‘p ovoz olganlar</option>
          <option value="newest">Eng yangilari</option>
        </select>
      </div>

      {/* New Proposal Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-base font-bold text-white">Yangi tashabbus kiritish</h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300">{error}</div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Taklif sarlavhasi *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Masalan: Maktab hovlisida Wi-Fi va o‘qish zonasi"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Yo‘nalish</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as VoiceCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Taklif tafsiloti *</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="G‘oyaning maqsadi va maktab uchun foydasi haqida yozing..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold"
            >
              {submitting ? 'Yuborilmoqda...' : 'Taklifni joylash'}
            </button>
          </div>
        </form>
      )}

      {/* Proposals List */}
      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Yuklanmoqda...</div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center space-y-2">
          <Megaphone className="w-8 h-8 text-slate-500 mx-auto" />
          <div className="text-sm font-bold text-white">Hozircha takliflar mavjud emas</div>
          <p className="text-xs text-slate-400">Birinchi bo‘lib foydali tashabbus taklif qiling.</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div
                className="space-y-1.5 flex-1 min-w-0 cursor-pointer"
                onClick={() => {
                  setSelected(item);
                  setAdminStatus(item.status);
                  setAdminRespText(item.adminResponse || '');
                }}
              >
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <span className="text-violet-300">{item.category}</span>
                  <span className="text-slate-500">·</span>
                  <span
                    className={
                      item.status === 'Qabul qilindi' || item.status === 'Yakunlandi'
                        ? 'text-emerald-400 font-bold'
                        : item.status === 'Rad etildi'
                        ? 'text-rose-400'
                        : 'text-cyan-300'
                    }
                  >
                    {item.status}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="text-slate-400">
                    {item.authorName}
                    {item.className ? ` (${item.className})` : ''}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white hover:text-cyan-300 transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">{item.description}</p>
                {item.adminResponse && (
                  <div className="mt-2 p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-slate-200 flex items-start gap-2">
                    <MessageSquare className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-cyan-300">Ma’muriyat javobi:</strong> {item.adminResponse}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleVote(item.id)}
                className={`px-4 py-2.5 rounded-xl border text-xs font-extrabold inline-flex items-center gap-2 shrink-0 transition-colors tabular-nums ${
                  item.hasVoted
                    ? 'bg-violet-600/25 border-violet-500/50 text-violet-200'
                    : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-slate-200'
                }`}
              >
                <ThumbsUp className={`w-4 h-4 ${item.hasVoted ? 'text-violet-300' : 'text-slate-400'}`} />
                <span>{item.votesCount}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Detail & Admin Response Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-[#040814]/80 backdrop-blur-md" onClick={() => setSelected(null)} />
          <div className="relative max-w-lg w-full glass-panel rounded-3xl p-6 z-10 space-y-4 my-auto text-xs">
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <div className="font-mono text-violet-300">{selected.category} · {selected.status}</div>
                <h3 className="text-lg font-extrabold text-white mt-1">{selected.title}</h3>
                <div className="text-slate-400 mt-0.5">
                  Muallif: {selected.authorName} {selected.className ? `(${selected.className})` : ''}
                </div>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">{selected.description}</p>

            {selected.adminResponse && (
              <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/25 text-slate-200">
                <div className="font-bold text-cyan-300 mb-1">Ma’muriyat rasmiy javobi:</div>
                <div>{selected.adminResponse}</div>
              </div>
            )}

            {isAdmin && !isDemoMode && (
              <form onSubmit={handleAdminModerate} className="pt-3 border-t border-white/10 space-y-3">
                <div className="font-bold text-amber-300">Admin moderatsiyasi</div>
                <select
                  value={adminStatus}
                  onChange={(e) => setAdminStatus(e.target.value as VoiceStatus)}
                  className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <textarea
                  rows={2}
                  value={adminRespText}
                  onChange={(e) => setAdminRespText(e.target.value)}
                  placeholder="O'quvchiga rasmiy javob yozing..."
                  className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold"
                >
                  Holat va javobni saqlash
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
