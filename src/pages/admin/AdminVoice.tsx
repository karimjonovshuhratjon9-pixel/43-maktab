import React, { useEffect, useState } from 'react';
import { Megaphone, Trash2, EyeOff, Eye, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { StudentVoiceProposal, VoiceStatus } from '../../types/index.ts';

const STATUSES: VoiceStatus[] = [
  'Yangi',
  "Ko'rib chiqilmoqda",
  'Qabul qilindi',
  'Amalga oshirilmoqda',
  'Yakunlandi',
  'Rad etildi',
];

export const AdminVoice: React.FC = () => {
  const { authFetch } = useAuth();
  const [items, setItems] = useState<StudentVoiceProposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<StudentVoiceProposal | null>(null);
  const [status, setStatus] = useState<VoiceStatus>("Ko'rib chiqilmoqda");
  const [adminResponse, setAdminResponse] = useState('');

  const load = () => {
    setLoading(true);
    authFetch('/api/voice?sort=votes')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => Array.isArray(d) && setItems(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const res = await authFetch(`/api/voice/${selected.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, adminResponse }),
    });
    if (res.ok) {
      setSelected(null);
      load();
    }
  };

  const toggleHide = async (item: StudentVoiceProposal) => {
    const res = await authFetch(`/api/voice/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isModeratedHidden: !item.isModeratedHidden }),
    });
    if (res.ok) load();
  };

  const handleDelete = async (id: string) => {
    const res = await authFetch(`/api/voice/${id}`, { method: 'DELETE' });
    if (res.ok) load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
          <Megaphone className="w-6 h-6 text-violet-400" />
          <span>Student Voice Moderatsiyasi</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          O‘quvchilar takliflariga rasmiy javob berish, status belgilash va moderatsiya qilish
        </p>
      </div>

      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Yuklanmoqda...</div>
      ) : items.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-xs text-slate-400">
          Hozircha o‘quvchilar takliflari yo‘q.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="text-[11px] font-mono text-slate-400 flex flex-wrap gap-2">
                  <span className="text-violet-300">{item.category}</span>
                  <span>·</span>
                  <span className="text-cyan-300">{item.status}</span>
                  <span>·</span>
                  <span className="tabular-nums">{item.votesCount} ovoz</span>
                  <span>·</span>
                  <span>{item.authorName}</span>
                  {item.isModeratedHidden && <span className="text-rose-400 font-bold">(Yashirilgan)</span>}
                </div>
                <h3 className="text-base font-bold text-white">{item.title}</h3>
                <p className="text-xs text-slate-300 line-clamp-2">{item.description}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelected(item);
                    setStatus(item.status);
                    setAdminResponse(item.adminResponse || '');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold"
                >
                  Javob / Status
                </button>
                <button
                  type="button"
                  onClick={() => toggleHide(item)}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300"
                  title={item.isModeratedHidden ? 'Ko‘rsatish' : 'Yashirish'}
                >
                  {item.isModeratedHidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-[#040814]/80 backdrop-blur-md" onClick={() => setSelected(null)} />
          <form onSubmit={handleSave} className="relative max-w-lg w-full glass-panel rounded-3xl p-6 z-10 space-y-4 my-auto text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-extrabold text-white">Taklifga rasmiy javob</h3>
              <button type="button" onClick={() => setSelected(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-white font-bold">{selected.title}</div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as VoiceStatus)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
            >
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <textarea
              rows={3}
              value={adminResponse}
              onChange={(e) => setAdminResponse(e.target.value)}
              placeholder="Rasmiy javob matni..."
              className="w-full px-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold">
              Saqlash
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
