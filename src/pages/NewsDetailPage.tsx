import React, { useState, useEffect } from 'react';
import { ArrowLeft, Calendar, User, Eye, Share2, Sparkles, Check } from 'lucide-react';
import { NewsArticle } from '../types/index.ts';
import campusHeroImg from '../assets/images/campus_hero_43_1796051938055.jpg';

interface NewsDetailPageProps {
  slug: string;
  navigate: (route: string) => void;
}

export const NewsDetailPage: React.FC<NewsDetailPageProps> = ({ slug, navigate }) => {
  const [article, setArticle] = useState<NewsArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/news/${slug}`)
      .then((res) => {
        if (!res.ok) throw new Error('Yangilik topilmadi');
        return res.json();
      })
      .then((data) => setArticle(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-slate-400">
        <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        Yangilik yuklanmoqda...
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-white">Yangilik topilmadi</h2>
        <button
          type="button"
          onClick={() => navigate('news')}
          className="mt-4 px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-sm"
        >
          Yangiliklar ro‘yxatiga qaytish
        </button>
      </div>
    );
  }

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <button
          type="button"
          onClick={() => navigate('news')}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-cyan-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Barcha yangiliklar</span>
        </button>
      </div>

      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-bold bg-blue-500/15 text-cyan-300 border border-blue-400/25">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{article.category}</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight">
          {article.title}
        </h1>

        <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-white/10 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5 font-semibold text-slate-200">
              <User className="w-4 h-4 text-cyan-400" />
              {article.author}
            </span>
            <span className="flex items-center gap-1.5 tabular-nums">
              <Calendar className="w-4 h-4 text-slate-400" />
              {new Date(article.publishedAt).toLocaleDateString('uz-UZ', { year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
            <span className="flex items-center gap-1.5 tabular-nums">
              <Eye className="w-4 h-4 text-slate-400" />
              {article.views} marta o‘qildi
            </span>
          </div>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-surface-subtle hover:bg-white/[0.08] text-slate-200 font-bold transition-all"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copied ? 'Nusxa olindi!' : 'Ulashish'}</span>
          </button>
        </div>
      </div>

      <div className="rounded-3xl overflow-hidden shadow-lg border border-white/10">
        <img
          src={article.coverImage || campusHeroImg}
          alt={article.title}
          onError={(e) => {
            (e.target as HTMLImageElement).src = campusHeroImg;
          }}
          className="w-full h-80 sm:h-96 object-cover"
        />
      </div>

      <div className="glass-panel rounded-3xl p-8 sm:p-12">
        <div className="text-base sm:text-lg text-slate-200 leading-relaxed whitespace-pre-line space-y-4 font-normal">
          {article.content}
        </div>
      </div>
    </article>
  );
};
