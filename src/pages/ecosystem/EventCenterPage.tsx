import React, { useEffect, useState } from 'react';
import { CalendarDays, MapPin, Clock, Users, CheckCircle2, LayoutGrid, Calendar, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useDemo } from '../../context/DemoContext.tsx';
import { SchoolEvent } from '../../types/index.ts';
import defaultEventImg from '../../assets/images/event_ai_hackathon_1796051936963.jpg';

const CATEGORIES = ['Hammasi', 'IT', 'AI', 'Zakovat', "Ta'lim", 'Sport', 'Maktab tadbirlari', 'Boshqa'];

export const EventCenterPage: React.FC<{ openLoginModal: () => void }> = ({ openLoginModal }) => {
  const { isAuthenticated, authFetch } = useAuth();
  const { isDemoMode, demoEvents, toggleDemoEventRegistration } = useDemo();

  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('Hammasi');
  const [timeFilter, setTimeFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [selectedEvent, setSelectedEvent] = useState<SchoolEvent | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadEvents = () => {
    if (isDemoMode) {
      setEvents(demoEvents);
      setLoading(false);
      return;
    }
    setLoading(true);
    authFetch('/api/events')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setEvents(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadEvents();
  }, [isDemoMode, isAuthenticated, demoEvents]);

  const handleToggleRegistration = async (ev: SchoolEvent) => {
    if (isDemoMode) {
      toggleDemoEventRegistration(ev.id);
      if (selectedEvent?.id === ev.id) {
        setSelectedEvent({
          ...ev,
          isRegistered: !ev.isRegistered,
          participantsCount: Math.max(0, (ev.participantsCount || 0) + (ev.isRegistered ? -1 : 1)),
        });
      }
      return;
    }
    if (!isAuthenticated) {
      openLoginModal();
      return;
    }
    setBusyId(ev.id);
    try {
      const method = ev.isRegistered ? 'DELETE' : 'POST';
      const res = await authFetch(`/api/events/${ev.id}/register`, { method });
      if (res.ok) {
        loadEvents();
        if (selectedEvent?.id === ev.id) {
          setSelectedEvent((prev) =>
            prev
              ? {
                  ...prev,
                  isRegistered: !prev.isRegistered,
                  participantsCount: Math.max(0, (prev.participantsCount || 0) + (prev.isRegistered ? -1 : 1)),
                }
              : null
          );
        }
      }
    } finally {
      setBusyId(null);
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const filtered = events.filter((e) => {
    if (category !== 'Hammasi' && e.category.toLowerCase() !== category.toLowerCase()) return false;
    if (timeFilter === 'upcoming' && e.eventDate < today) return false;
    if (timeFilter === 'past' && e.eventDate >= today) return false;
    return true;
  });

  // Group by month-day for clean Calendar summary view
  const eventsByDate = filtered.reduce<Record<string, SchoolEvent[]>>((acc, ev) => {
    if (!acc[ev.eventDate]) acc[ev.eventDate] = [];
    acc[ev.eventDate].push(ev);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-blue-400">
            MAKTAB TADBIRLARI VA MUSOBAQALAR
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2.5">
            <CalendarDays className="w-7 h-7 text-blue-400" />
            <span>Event Center</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            IT hackathonlar, Zakovat o‘yinlari, ilmiy seminarlar va maktab tadbirlariga ro‘yxatdan o‘ting.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              viewMode === 'list' ? 'bg-blue-600 text-white' : 'glass-surface-subtle text-slate-300'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Ro‘yxat</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              viewMode === 'calendar' ? 'bg-blue-600 text-white' : 'glass-surface-subtle text-slate-300'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Kalendar</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                category === cat
                  ? 'bg-blue-600 text-white'
                  : 'glass-surface-subtle text-slate-300 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <select
          value={timeFilter}
          onChange={(e) => setTimeFilter(e.target.value as any)}
          className="bg-[#080F24] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white"
        >
          <option value="all">Barcha sanalar</option>
          <option value="upcoming">Yaqin tadbirlar</option>
          <option value="past">O‘tgan tadbirlar</option>
        </select>
      </div>

      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Yuklanmoqda...</div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center space-y-2">
          <CalendarDays className="w-8 h-8 text-slate-500 mx-auto" />
          <div className="text-sm font-bold text-white">Tadbirlar topilmadi</div>
          <p className="text-xs text-slate-400">Hozircha bu toifada rejalashtirilgan tadbirlar mavjud emas.</p>
        </div>
      ) : viewMode === 'calendar' ? (
        <div className="space-y-4">
          {Object.entries(eventsByDate)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([date, list]) => (
              <div key={date} className="glass-card rounded-2xl p-5 space-y-3">
                <div className="text-xs font-mono text-cyan-400 border-b border-white/10 pb-2">{date}</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {list.map((ev) => (
                    <div
                      key={ev.id}
                      onClick={() => setSelectedEvent(ev)}
                      className="p-3.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-400">{ev.category} · {ev.startTime}</div>
                        <div className="text-sm font-bold text-white truncate">{ev.title}</div>
                        <div className="text-xs text-slate-400 truncate">{ev.location}</div>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-cyan-300 shrink-0">
                        {ev.participantsCount || 0} ishtirokchi
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((ev) => (
            <div key={ev.id} className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col justify-between">
              <div>
                <div className="h-40 w-full overflow-hidden bg-[#080F24]">
                  <img
                    src={ev.imageUrl || defaultEventImg}
                    alt={ev.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-cyan-300">{ev.category}</span>
                    <span className="text-slate-400">{ev.eventDate}</span>
                  </div>
                  <h3
                    onClick={() => setSelectedEvent(ev)}
                    className="text-base font-bold text-white hover:text-cyan-300 cursor-pointer transition-colors"
                  >
                    {ev.title}
                  </h3>
                  <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">{ev.description}</p>
                  <div className="pt-2 space-y-1 text-[11px] text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-blue-400" />
                      <span>{ev.startTime}{ev.endTime ? ` – ${ev.endTime}` : ''}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                      <span className="truncate">{ev.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5 tabular-nums">
                      <Users className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        {ev.participantsCount || 0}
                        {ev.maxParticipants ? ` / ${ev.maxParticipants}` : ''} nafar ro‘yxatdan o‘tgan
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 pb-5 pt-2 flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === ev.id}
                  onClick={() => handleToggleRegistration(ev)}
                  className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    ev.isRegistered
                      ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 hover:bg-rose-500/20 hover:border-rose-500/40 hover:text-rose-300'
                      : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  {ev.isRegistered ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Ro‘yxatdansiz (Bekor qilish)</span>
                    </>
                  ) : (
                    <span>Qatnashish uchun yozilish</span>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-[#040814]/80 backdrop-blur-md" onClick={() => setSelectedEvent(null)} />
          <div className="relative max-w-lg w-full glass-panel rounded-3xl overflow-hidden z-10 my-auto">
            <img
              src={selectedEvent.imageUrl || defaultEventImg}
              alt={selectedEvent.title}
              className="w-full h-48 object-cover"
            />
            <button
              type="button"
              onClick={() => setSelectedEvent(null)}
              className="absolute top-3 right-3 p-2 rounded-xl bg-slate-950/70 text-white"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="p-6 space-y-4 text-xs">
              <div className="font-mono text-cyan-400">
                {selectedEvent.category} · {selectedEvent.eventDate} ({selectedEvent.startTime})
              </div>
              <h3 className="text-xl font-extrabold text-white">{selectedEvent.title}</h3>
              <p className="text-sm text-slate-200 leading-relaxed">{selectedEvent.description}</p>
              <div className="text-slate-400 space-y-1">
                <div>Manzil: {selectedEvent.location}</div>
                <div className="tabular-nums">
                  Ishtirokchilar: {selectedEvent.participantsCount || 0}
                  {selectedEvent.maxParticipants ? ` / ${selectedEvent.maxParticipants}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleToggleRegistration(selectedEvent)}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs"
              >
                {selectedEvent.isRegistered ? 'Ishtirokni bekor qilish' : 'Tadbirga ro‘yxatdan o‘tish'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
