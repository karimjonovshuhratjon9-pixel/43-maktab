import React, { useState, useEffect } from 'react';
import { Bell, ArrowRight, Calendar, Eye } from 'lucide-react';
import { NewsArticle } from '../types/index.ts';
import campusHeroImg from '../assets/images/campus_hero_43_1796051938055.jpg';

interface NewsPageProps {
  navigate: (route: string) => void;
}

export const NewsPage: React.FC<NewsPageProps> = ({ navigate }) => {
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Hammasi');
  const [loading, setLoading] = useState(true);

  const categories = ['Hammasi', "O'quv jarayoni", 'Yutuqlar', "Ma'naviyat", "E'lonlar"];

  useEffect(() => {
    setLoading(true);
    let url = '/api/news';
    if (selectedCategory !== 'Hammasi') {
      url += `?category=${encodeURIComponent(selectedCategory)}`;
    }

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setNews(data);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [selectedCategory]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="glass-panel rounded-3xl p-8 sm:p-12 text-white">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-bold bg-blue-500/15 text-cyan-300 border border-blue-400/25">
            <Bell className="w-3.5 h-3.5" />
            <span>Maktab Hayoti</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">Yangiliklar va xabarlar</h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
            43-maktabda o‘tkazilayotgan so‘nggi tadbirlar, ilmiy anjumanlar va muhim hodisalar.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                isSelected
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'glass-surface-subtle text-slate-300 hover:text-white'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400">
          <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Yangiliklar yuklanmoqda...
        </div>
      ) : news.length === 0 ? (
        <div className="glass-card rounded-3xl p-16 text-center text-slate-400">
          Ushbu toifada yangiliklar mavjud emas.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {news.map((item) => (
            <article
              key={item.id}
              onClick={() => navigate(`news/${item.slug}`)}
              className="group glass-card glass-card-hover rounded-3xl overflow-hidden cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="relative h-52 overflow-hidden bg-slate-900">
                  <img
                    src={item.coverImage || campusHeroImg}
                    alt={item.title}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = campusHeroImg;
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-lg text-xs font-bold bg-[#060B18]/80 backdrop-blur-md text-cyan-300 border border-white/15">
                    {item.category}
                  </span>
                </div>
                <div className="p-6">
                  <div className="flex items-center gap-3 text-xs text-slate-400 mb-2 tabular-nums">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(item.publishedAt).toLocaleDateString('uz-UZ')}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      {item.views}
                    </span>
                  </div>
                  <h3 className="font-bold text-white text-lg group-hover:text-cyan-300 transition-colors line-clamp-2 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-300 mt-2.5 line-clamp-3 leading-relaxed">{item.summary}</p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-0 flex items-center justify-between text-xs font-bold text-cyan-400">
                <span>Batafsil o‘qish</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
