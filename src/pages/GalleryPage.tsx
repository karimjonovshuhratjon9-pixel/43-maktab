import React, { useState, useEffect } from 'react';
import { Image as ImageIcon, X } from 'lucide-react';
import { GalleryItem } from '../types/index.ts';

export const GalleryPage: React.FC = () => {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Hammasi');
  const [activePhoto, setActivePhoto] = useState<GalleryItem | null>(null);
  const [loading, setLoading] = useState(true);

  const categories = ['Hammasi', 'Maktab', 'Tadbirlar', 'Sport', 'Olimpiadalar', "O'quv jarayoni"];

  useEffect(() => {
    setLoading(true);
    let url = '/api/gallery';
    if (selectedCategory !== 'Hammasi') {
      url += `?category=${encodeURIComponent(selectedCategory)}`;
    }

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setItems(data);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [selectedCategory]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="glass-panel rounded-3xl p-8 sm:p-12 text-white">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-bold bg-blue-500/15 text-cyan-300 border border-blue-400/25">
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Foto lavhalar</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">Maktab galereyasi</h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
            Maktabimizning o‘quv jarayoni, sport musobaqalari, bayram tadbirlari va kundalik hayotidan yorqin foto lavhalar.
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
          Fotolar yuklanmoqda...
        </div>
      ) : items.length === 0 ? (
        <div className="glass-card rounded-3xl p-16 text-center text-slate-400">
          Ushbu toifada rasmlar mavjud emas.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((photo) => (
            <div
              key={photo.id}
              onClick={() => setActivePhoto(photo)}
              className="group relative bg-slate-900 rounded-3xl overflow-hidden border border-white/10 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer h-72"
            >
              <img
                src={photo.imageUrl}
                alt={photo.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060B18] via-[#060B18]/20 to-transparent opacity-85 group-hover:opacity-95 transition-opacity" />
              <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-blue-600 text-white uppercase tracking-wider mb-2 inline-block">
                  {photo.category}
                </span>
                <h4 className="font-bold text-base leading-snug text-white">{photo.title}</h4>
                {photo.description && (
                  <p className="text-xs text-slate-300 mt-1 line-clamp-2">{photo.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {activePhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-[#040814]/90 backdrop-blur-md" onClick={() => setActivePhoto(null)} />
          <div className="relative max-w-4xl w-full glass-panel rounded-3xl overflow-hidden z-10 shadow-2xl my-auto">
            <button
              type="button"
              onClick={() => setActivePhoto(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-[#060B18]/70 hover:bg-[#060B18] text-white z-20"
            >
              <X className="w-6 h-6" />
            </button>
            <img src={activePhoto.imageUrl} alt={activePhoto.title} className="w-full max-h-[75vh] object-contain bg-black" />
            <div className="p-6 text-white border-t border-white/10">
              <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">{activePhoto.category}</span>
              <h3 className="text-xl font-bold mt-1">{activePhoto.title}</h3>
              {activePhoto.description && <p className="text-sm text-slate-300 mt-1">{activePhoto.description}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
