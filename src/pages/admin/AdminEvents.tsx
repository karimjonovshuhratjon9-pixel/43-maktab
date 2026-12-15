import React, { useState, useEffect } from 'react';
import { CalendarDays, Plus, Edit2, Trash2, X, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { SchoolEvent } from '../../types/index.ts';

const EVENT_CATEGORIES = ["Ta'lim", 'Zakovat', 'Sport', 'Maktab tadbirlari', 'Boshqa'];

export const AdminEvents: React.FC = () => {
  const { authFetch } = useAuth();
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<SchoolEvent | null>(null);
  const [participantsModal, setParticipantsModal] = useState<{ title: string; list: any[] } | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    eventDate: '2026-12-10',
    startTime: '14:00',
    endTime: '16:00',
    location: 'Maktab faollar zali',
    category: "Ta'lim",
    maxParticipants: '',
    imageUrl: '',
  });

  const fetchItems = () => {
    setLoading(true);
    fetch('/api/events')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setEvents(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleOpenCreate = () => {
    setEditingItem(null);
    setFormData({
      title: '',
      description: '',
      eventDate: '2026-12-10',
      startTime: '14:00',
      endTime: '16:00',
      location: 'Maktab faollar zali',
      category: "Ta'lim",
      maxParticipants: '',
      imageUrl: '',
    });
    setShowModal(true);
  };

  const handleOpenEdit = (e: SchoolEvent) => {
    setEditingItem(e);
    setFormData({
      title: e.title,
      description: e.description,
      eventDate: e.eventDate,
      startTime: e.startTime,
      endTime: e.endTime || '',
      location: e.location,
      category: e.category,
      maxParticipants: e.maxParticipants ? String(e.maxParticipants) : '',
      imageUrl: e.imageUrl || '',
    });
    setShowModal(true);
  };

  const handleViewParticipants = async (ev: SchoolEvent) => {
    const res = await authFetch(`/api/events/${ev.id}/participants`);
    if (res.ok) {
      const list = await res.json();
      setParticipantsModal({ title: ev.title, list: Array.isArray(list) ? list : [] });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...formData,
      maxParticipants: formData.maxParticipants ? Number(formData.maxParticipants) : undefined,
    };

    const url = editingItem ? `/api/events/${editingItem.id}` : '/api/events';
    const method = editingItem ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setShowModal(false);
      fetchItems();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await authFetch(`/api/events/${id}`, { method: 'DELETE' });
    if (res.ok) fetchItems();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-blue-400" />
            <span>Event Center Boshqaruvi</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Fan olimpiadalari, Zakovat, sport va maktab tadbirlarini boshqarish hamda ishtirokchilarni ko‘rish
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-2 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Yangi tadbir qo‘shish</span>
        </button>
      </div>

      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Yuklanmoqda...</div>
      ) : events.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-xs text-slate-400">
          Hozircha tadbirlar kiritilmagan.
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((item) => (
            <div
              key={item.id}
              className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1 text-[11px] font-mono">
                  <span className="text-blue-400">{item.category}</span>
                  <span className="text-slate-500">·</span>
                  <span className="text-emerald-400">
                    {item.eventDate} ({item.startTime}{item.endTime ? ` – ${item.endTime}` : ''})
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="text-cyan-300 tabular-nums">{item.participantsCount || 0} ishtirokchi</span>
                </div>
                <h4 className="font-bold text-white text-base">{item.title}</h4>
                <p className="text-xs text-slate-400 mt-0.5">{item.location}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleViewParticipants(item)}
                  className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-cyan-300 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Qatnashuvchilar</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenEdit(item)}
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
          <div className="relative max-w-lg w-full glass-panel rounded-3xl p-6 text-white z-10 space-y-4 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="font-extrabold text-base">
                {editingItem ? 'Tadbirni tahrirlash' : 'Yangi tadbir qo‘shish'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Tadbir nomi *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-[#080F24] border border-white/10 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Sana *</label>
                  <input
                    type="date"
                    required
                    value={formData.eventDate}
                    onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                    className="w-full bg-[#080F24] border border-white/10 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Boshlanishi</label>
                  <input
                    type="time"
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="w-full bg-[#080F24] border border-white/10 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Tugashi</label>
                  <input
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="w-full bg-[#080F24] border border-white/10 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Manzil</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full bg-[#080F24] border border-white/10 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Toifa</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-[#080F24] border border-white/10 rounded-xl px-3 py-2 text-white"
                  >
                    {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Maks. o‘rin</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.maxParticipants}
                    onChange={(e) => setFormData({ ...formData, maxParticipants: e.target.value })}
                    placeholder="Cheksiz"
                    className="w-full bg-[#080F24] border border-white/10 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Tavsif</label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-[#080F24] border border-white/10 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 font-bold text-white"
              >
                {editingItem ? 'Saqlash' : 'Tadbirni kiritish'}
              </button>
            </form>
          </div>
        </div>
      )}

      {participantsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-[#040814]/80 backdrop-blur-md" onClick={() => setParticipantsModal(null)} />
          <div className="relative max-w-md w-full glass-panel rounded-3xl p-6 z-10 space-y-4 my-auto text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-bold text-white truncate">{participantsModal.title} — Ishtirokchilar</h3>
              <button type="button" onClick={() => setParticipantsModal(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            {participantsModal.list.length === 0 ? (
              <div className="py-6 text-center text-slate-400">Hali hech kim yozilmagan.</div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {participantsModal.list.map((p, idx) => (
                  <div key={p.id} className="p-2.5 rounded-xl bg-white/[0.03] flex items-center justify-between">
                    <span className="font-semibold text-white">
                      {idx + 1}. {p.fullName}
                    </span>
                    <span className="text-cyan-400 font-mono">{p.className || '—'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
