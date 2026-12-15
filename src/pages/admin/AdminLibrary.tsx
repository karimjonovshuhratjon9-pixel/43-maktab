import React, { useEffect, useState } from 'react';
import { BookOpen, Plus, Edit2, Trash2, Upload, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { LibraryCategory, LibraryResource, LibraryResourceType } from '../../types/index.ts';

const CATEGORIES: LibraryCategory[] = [
  'Fanlar',
  'Elektron kitoblar',
  "Qo'llanmalar",
  'Video darslar',
  'Informatika',
];
const TYPES: LibraryResourceType[] = ['PDF', 'Video', 'Maqola', "Qo'llanma", 'Taqdimot'];

export const AdminLibrary: React.FC = () => {
  const { authFetch } = useAuth();
  const [items, setItems] = useState<LibraryResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<LibraryResource | null>(null);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Fanlar' as LibraryCategory,
    resourceType: 'PDF' as LibraryResourceType,
    author: "43-Maktab Ma'muriyati",
    fileUrl: '',
    externalUrl: '',
    previewText: '',
    fileSize: '',
  });

  const loadItems = () => {
    setLoading(true);
    fetch('/api/library')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => Array.isArray(d) && setItems(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadItems();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      description: '',
      category: 'Fanlar',
      resourceType: 'PDF',
      author: "43-Maktab Ma'muriyati",
      fileUrl: '',
      externalUrl: '',
      previewText: '',
      fileSize: '',
    });
    setShowModal(true);
  };

  const openEdit = (item: LibraryResource) => {
    setEditing(item);
    setForm({
      title: item.title,
      description: item.description,
      category: item.category,
      resourceType: item.resourceType,
      author: item.author,
      fileUrl: item.fileUrl || '',
      externalUrl: item.externalUrl || '',
      previewText: item.previewText || '',
      fileSize: item.fileSize || '',
    });
    setShowModal(true);
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/upload/library-file', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok) {
        setForm((prev) => ({ ...prev, fileUrl: data.url, fileSize: data.fileSize || prev.fileSize }));
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editing ? `/api/library/${editing.id}` : '/api/library';
    const method = editing ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowModal(false);
      loadItems();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await authFetch(`/api/library/${id}`, { method: 'DELETE' });
    if (res.ok) loadItems();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-emerald-400" />
            <span>Digital Library Boshqaruvi</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Elektron kitoblar, darsliklar, fan qo‘llanmalari va o‘quv resurslarini yuklash
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-2 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Yangi resurs qo‘shish</span>
        </button>
      </div>

      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Yuklanmoqda...</div>
      ) : items.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-xs text-slate-400">
          Digital Library katalogi hozircha bo‘sh.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[11px] font-mono text-emerald-400">
                  {item.category} · {item.resourceType} · {item.downloads || 0} yuklash
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">{item.title}</h3>
                <p className="text-xs text-slate-400 truncate">{item.author}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300"
                >
                  <Edit2 className="w-4 h-4" />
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

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-[#040814]/80 backdrop-blur-md" onClick={() => setShowModal(false)} />
          <form onSubmit={handleSubmit} className="relative max-w-xl w-full glass-panel rounded-3xl p-6 z-10 space-y-3.5 my-auto text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-extrabold text-white">
                {editing ? 'Resursni tahrirlash' : 'Yangi resurs qo‘shish'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Sarlavha *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Kategoriya</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as LibraryCategory })}
                  className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
                >
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Turi</label>
                <select
                  value={form.resourceType}
                  onChange={(e) => setForm({ ...form, resourceType: e.target.value as LibraryResourceType })}
                  className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
                >
                  {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Muallif</label>
                <input
                  type="text"
                  value={form.author}
                  onChange={(e) => setForm({ ...form, author: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Fayl yuklash (PDF/DOCX/PPTX)</label>
                <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#080F24] border border-dashed border-white/20 text-slate-300 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{uploading ? 'Yuklanmoqda...' : form.fileUrl ? 'Fayl biriktirildi' : 'Fayl tanlash'}</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f);
                    }}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Tashqi havola (ixtiyoriy)</label>
              <input
                type="url"
                value={form.externalUrl}
                onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Tavsif *</label>
              <textarea
                rows={2}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Oldindan ko‘rish matni (ixtiyoriy)</label>
              <textarea
                rows={2}
                value={form.previewText}
                onChange={(e) => setForm({ ...form, previewText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
              />
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
            >
              {editing ? 'Saqlash' : 'Kutubxonaga qo‘shish'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
