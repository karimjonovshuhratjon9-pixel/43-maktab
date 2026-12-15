import React, { useState, useEffect } from 'react';
import { Trophy, Search, ChevronRight, X } from 'lucide-react';
import { Achievement } from '../types/index.ts';

export const AchievementsPage: React.FC = () => {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<Achievement | null>(null);

  useEffect(() => {
    fetch('/api/achievements')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setAchievements(data);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = achievements.filter((a) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const name = (a.studentName || a.fullName || '').toLowerCase();
    const contest = (a.contest || a.title || '').toLowerCase();
    const cls = (a.className || '').toLowerCase();
    const place = (a.place || '').toLowerCase();
    const desc = (a.description || a.achievementDetails || '').toLowerCase();
    return name.includes(q) || contest.includes(q) || cls.includes(q) || place.includes(q) || desc.includes(q);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="glass-panel rounded-3xl p-8 sm:p-12 text-white">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-400/25">
            <Trophy className="w-3.5 h-3.5" />
            <span>Iqtidorli O‘quvchilarimiz</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">Maktabimiz faxrlari</h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
            Respublika, viloyat va xalqaro fan olimpiadalari, sport musobaqalari va intellektual tanlovlarda g‘olib bo‘lgan iqtidorli o‘quvchilarimiz.
          </p>
        </div>
      </div>

      <div className="glass-card rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ism, sinf yoki yutuq bo‘yicha qidiruv..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#070D1F]/80 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>
        <div className="text-xs text-slate-400 font-semibold self-end sm:self-center">
          Topildi: <strong className="text-cyan-400 tabular-nums">{filtered.length} nafar</strong> faxrli o‘quvchi
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400">
          <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Ma‘lumotlar yuklanmoqda...
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-3xl p-16 text-center text-slate-400">
          {search ? 'Qidiruv bo‘yicha hech qanday ma’lumot topilmadi.' : 'Hozircha maktabimiz faxrlari ro‘yxati kiritilmagan.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => setSelectedItem(item)}
              className="glass-card glass-card-hover rounded-3xl overflow-hidden flex flex-col justify-between cursor-pointer group"
            >
              <div>
                <div className="relative h-56 bg-slate-900 overflow-hidden">
                  <img
                    src={item.imageUrl || '/default-teacher.png'}
                    alt={item.studentName || item.fullName}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/default-teacher.png';
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                  <span className="absolute top-3 right-3 px-3 py-1 rounded-lg text-xs font-extrabold bg-amber-400 text-slate-950 shadow-md">
                    {item.place}
                  </span>
                </div>

                <div className="p-6">
                  <div className="text-xs font-bold text-cyan-400 mb-1 tabular-nums">
                    {item.className ? `${item.className} sinf` : ''} • {item.year}-yil
                  </div>
                  <h3 className="font-bold text-white text-xl mb-1 group-hover:text-cyan-300 transition-colors">
                    {item.studentName}
                  </h3>
                  <div className="font-semibold text-amber-300 text-xs mb-3 flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.contest}</span>
                  </div>
                  {item.description && (
                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">{item.description}</p>
                  )}
                </div>
              </div>

              <div className="p-6 pt-0 flex items-center gap-1 text-xs font-bold text-cyan-400">
                <span>Batafsil ma‘lumot</span>
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-[#040814]/80 backdrop-blur-md" onClick={() => setSelectedItem(null)} />
          <div className="relative max-w-lg w-full max-h-[90vh] overflow-y-auto my-auto glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl z-10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <Trophy className="w-4 h-4" />
                <span>Maktabimiz Faxri</span>
              </span>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center gap-4">
              <img
                src={selectedItem.imageUrl || '/default-teacher.png'}
                alt={selectedItem.studentName}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/default-teacher.png';
                }}
                className="w-20 h-20 rounded-2xl object-cover border border-white/15 shrink-0"
              />
              <div>
                <h4 className="text-xl font-extrabold text-white">{selectedItem.studentName}</h4>
                <div className="text-xs font-bold text-cyan-400 mt-0.5">{selectedItem.className} sinf o‘quvchisi</div>
                <div className="text-xs font-bold text-amber-400 mt-1 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>
                    {selectedItem.place} ({selectedItem.year}-yil)
                  </span>
                </div>
              </div>
            </div>
            <div className="p-4 bg-white/[0.04] rounded-2xl border border-white/10 text-xs text-slate-200 leading-relaxed space-y-1">
              <div className="font-bold text-white text-sm">{selectedItem.contest}</div>
              <p className="mt-1 text-slate-300">{selectedItem.description}</p>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 rounded-xl glass-surface-subtle text-xs font-bold text-slate-200"
              >
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
