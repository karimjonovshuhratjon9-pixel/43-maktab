import React, { useEffect, useState } from 'react';
import { BookOpen, Search, Download, Eye, ExternalLink, X, FileText } from 'lucide-react';
import { useDemo } from '../../context/DemoContext.tsx';
import { LibraryResource } from '../../types/index.ts';
import libraryHeroImg from '../../assets/images/library_digital_hub_1796051937075.jpg';

const CATEGORIES = [
  'Hammasi',
  'IT',
  'AI',
  'Dasturlash',
  'Informatika',
  'Fanlar',
  'Elektron kitoblar',
  'Video darslar',
  "Qo'llanmalar",
];

export const DigitalLibraryPage: React.FC = () => {
  const { isDemoMode, demoLibrary, incrementDemoDownload } = useDemo();

  const [resources, setResources] = useState<LibraryResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('Hammasi');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'newest' | 'popular' | 'title'>('newest');
  const [previewItem, setPreviewItem] = useState<LibraryResource | null>(null);

  const loadLibrary = () => {
    if (isDemoMode) {
      setResources(demoLibrary);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch('/api/library')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setResources(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLibrary();
  }, [isDemoMode, demoLibrary]);

  const handleDownload = async (item: LibraryResource) => {
    if (isDemoMode) {
      incrementDemoDownload(item.id);
      if (item.fileUrl || item.externalUrl) {
        window.open(item.fileUrl || item.externalUrl, '_blank', 'noopener,noreferrer');
      } else {
        setPreviewItem(item);
      }
      return;
    }

    try {
      const res = await fetch(`/api/library/${item.id}/download`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setResources((prev) =>
          prev.map((r) => (r.id === item.id ? { ...r, downloads: data.downloads } : r))
        );
      }
    } catch {
      // ignore counter error
    }

    const targetUrl = item.fileUrl || item.externalUrl;
    if (targetUrl) {
      const a = document.createElement('a');
      a.href = targetUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    } else {
      setPreviewItem(item);
    }
  };

  const filtered = resources
    .filter((r) => {
      if (category !== 'Hammasi' && r.category !== category) return false;
      const q = search.trim().toLowerCase();
      if (
        q &&
        !r.title.toLowerCase().includes(q) &&
        !r.description.toLowerCase().includes(q) &&
        !r.author.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sort === 'popular') return (b.downloads || 0) - (a.downloads || 0);
      if (sort === 'title') return a.title.localeCompare(b.title);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-panel rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center">
        <div className="lg:col-span-8 p-6 sm:p-8 space-y-2">
          <div className="text-xs font-mono uppercase tracking-widest text-emerald-400">
            RAQAMLI TA’LIM RESURSLARI MARKAZI
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <BookOpen className="w-7 h-7 text-emerald-400" />
            <span>Digital Library</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
            IT, sun’iy intellekt, dasturlash, informatika va umumta’lim fanlari bo‘yicha elektron qo‘llanmalar, maqolalar va o‘quv materiallari.
          </p>
        </div>
        <div className="lg:col-span-4 h-40 lg:h-48 overflow-hidden">
          <img
            src={libraryHeroImg}
            alt="43-Maktab Digital Library"
            className="w-full h-full object-cover opacity-85"
          />
        </div>
      </div>

      {/* Search & Sort Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Kitob, qo‘llanma yoki muallif bo‘yicha qidirish..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as any)}
          className="bg-[#080F24] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
        >
          <option value="newest">Eng yangilari</option>
          <option value="popular">Eng ko‘p yuklanganlar</option>
          <option value="title">Alifbo bo‘yicha</option>
        </select>
      </div>

      {/* Categories */}
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              category === cat
                ? 'bg-emerald-600 text-white'
                : 'glass-surface-subtle text-slate-300 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Catalog Grid */}
      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Yuklanmoqda...</div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-slate-500 mx-auto" />
          <div className="text-sm font-bold text-white">Resurslar topilmadi</div>
          <p className="text-xs text-slate-400">
            Hozircha bu toifada raqamli qo‘llanmalar kiritilmagan.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div key={item.id} className="glass-card glass-card-hover rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-emerald-400">{item.category} · {item.resourceType}</span>
                  {item.fileSize && <span className="text-slate-400">{item.fileSize}</span>}
                </div>
                <h3 className="text-base font-bold text-white leading-snug">{item.title}</h3>
                <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed">{item.description}</p>
                <div className="text-[11px] text-slate-400">Muallif: {item.author}</div>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {item.downloads || 0} yuklash
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    className="px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Ko‘rish</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(item)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white inline-flex items-center gap-1.5"
                  >
                    {item.externalUrl && !item.fileUrl ? (
                      <ExternalLink className="w-3.5 h-3.5" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>Yuklash</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-[#040814]/80 backdrop-blur-md" onClick={() => setPreviewItem(null)} />
          <div className="relative max-w-xl w-full glass-panel rounded-3xl p-6 z-10 space-y-4 my-auto text-xs">
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <div className="font-mono text-emerald-400">
                  {previewItem.category} · {previewItem.resourceType}
                </div>
                <h3 className="text-lg font-extrabold text-white mt-1">{previewItem.title}</h3>
                <div className="text-slate-400 mt-0.5">Muallif: {previewItem.author}</div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">{previewItem.description}</p>

            {previewItem.previewText && (
              <div className="p-4 rounded-2xl bg-[#070D1F] border border-white/10 space-y-1.5">
                <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                  <FileText className="w-4 h-4" />
                  <span>Mundarija / Qisqacha matn</span>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs text-slate-300 leading-relaxed">
                  {previewItem.previewText}
                </pre>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="px-4 py-2 rounded-xl bg-white/[0.06] text-slate-200 font-semibold"
              >
                Yopish
              </button>
              {(previewItem.fileUrl || previewItem.externalUrl) && (
                <button
                  type="button"
                  onClick={() => handleDownload(previewItem)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Manbani ochish / Yuklash</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
