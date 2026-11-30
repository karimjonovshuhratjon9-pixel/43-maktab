import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Bot,
  BookOpen,
  Megaphone,
  AlertTriangle,
  CalendarDays,
  Newspaper,
  ArrowUpRight,
  Cpu,
  Activity,
  FileBarChart2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useDemo } from '../../context/DemoContext.tsx';
import { NewsArticle, SchoolPulseData, SmartReport } from '../../types/index.ts';

interface DashboardPageProps {
  navigate: (route: string) => void;
  openLoginModal: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ navigate, openLoginModal }) => {
  const { user, isSuperAdmin, isAdmin, isTeacher, isAuthenticated, authFetch } = useAuth();
  const { isDemoMode, demoUser, demoPulse, demoReports } = useDemo();

  const [pulse, setPulse] = useState<SchoolPulseData | null>(null);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [reports, setReports] = useState<SmartReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isDemoMode) {
      setPulse(demoPulse);
      setReports(demoReports);
      fetch('/api/news')
        .then((r) => (r.ok ? r.json() : []))
        .then((n) => Array.isArray(n) && setNews(n.slice(0, 4)))
        .catch(() => {})
        .finally(() => setLoading(false));
      return;
    }

    setLoading(true);
    Promise.all([
      fetch('/api/pulse').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/news').then((r) => (r.ok ? r.json() : [])),
      isAuthenticated ? authFetch('/api/reports').then((r) => (r.ok ? r.json() : [])) : Promise.resolve([]),
    ])
      .then(([pulseData, newsData, reportsData]) => {
        if (pulseData) setPulse(pulseData);
        if (Array.isArray(newsData)) setNews(newsData.slice(0, 4));
        if (Array.isArray(reportsData)) setReports(reportsData.slice(0, 4));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isDemoMode, isAuthenticated, demoPulse, demoReports, authFetch]);

  const activeUser = isDemoMode ? demoUser : user;
  const greetingRole = isDemoMode
    ? 'Musobaqa hakami uchun interaktiv ko‘rgazma rejimi'
    : isSuperAdmin
    ? 'Super Admin boshqaruv markazi va tizim xavfsizligi'
    : isAdmin
    ? 'Maktab ma’muriyati boshqaruv va monitoring markazi'
    : isTeacher
    ? 'O‘qituvchi ish maydoni · Smart Davomat va hisobotlar'
    : isAuthenticated
    ? `${activeUser?.className ? `${activeUser.className}-sinf o‘quvchisi` : 'O‘quvchi'} shaxsiy raqamli ish maydoni`
    : '43-Maktab raqamli xizmatlari va ta’lim ekotizimi';

  const stats = pulse?.overview;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-mono uppercase tracking-widest text-cyan-400">
              {isDemoMode ? 'DEMO REJIM · NAMUNAVIY KO‘RSATKICHLAR' : '43-MAKTAB DIGITAL ECOSYSTEM'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Xush kelibsiz{activeUser ? `, ${activeUser.fullName}` : ''}!
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">{greetingRole}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('ai')}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-xs font-bold text-white shadow-lg shadow-blue-900/30 inline-flex items-center gap-2 transition-all"
            >
              <Bot className="w-4 h-4" />
              <span>43 AI Assistant</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('reports')}
              className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-bold text-white inline-flex items-center gap-2 transition-all"
            >
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Smart Report</span>
            </button>
            {!isAuthenticated && !isDemoMode && (
              <button
                type="button"
                onClick={openLoginModal}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white inline-flex items-center gap-2 transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>Kirish</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* School Pulse & IT/AI KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Faol sinflar</span>
            <Activity className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {loading ? '—' : stats?.totalClasses ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
            {stats?.totalScheduleLessons ?? 0} ta dars jadvali elementi
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Tadbirlar</span>
            <CalendarDays className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {loading ? '—' : stats?.totalEvents ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
            {stats?.totalEventRegistrations ?? 0} ta ishtirokchi ro‘yxatda
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Digital Library</span>
            <BookOpen className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {loading ? '—' : stats?.totalLibraryResources ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
            {stats?.totalLibraryDownloads ?? 0} marta yuklab olingan
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>IT / AI va Murojaatlar</span>
            <Cpu className="w-4 h-4 text-violet-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {loading ? '—' : (stats?.totalAiQueries ?? 0) + (stats?.totalReports ?? 0)}
          </div>
          <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
            {stats?.totalAiQueries ?? 0} AI so‘rov · {stats?.resolvedReports ?? 0} yechilgan report
          </div>
        </div>
      </section>

      {/* Quick Module Shortcuts */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => navigate('ai')}
          className="glass-card glass-card-hover rounded-2xl p-5 text-left flex items-start justify-between gap-4"
        >
          <div className="space-y-1.5">
            <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/25 text-blue-400 flex items-center justify-center mb-2">
              <Bot className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-white">43 AI Assistant</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Darslar, IT, dasturlash va maktab loyihalari bo‘yicha aqlli suhbat.
            </p>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => navigate('library')}
          className="glass-card glass-card-hover rounded-2xl p-5 text-left flex items-start justify-between gap-4"
        >
          <div className="space-y-1.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 flex items-center justify-center mb-2">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-white">Digital Library</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              IT, AI, informatika va fanlar bo‘yicha elektron qo‘llanmalar katalogi.
            </p>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => navigate('voice')}
          className="glass-card glass-card-hover rounded-2xl p-5 text-left flex items-start justify-between gap-4"
        >
          <div className="space-y-1.5">
            <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/25 text-violet-400 flex items-center justify-center mb-2">
              <Megaphone className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-white">Student Voice</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Maktabni rivojlantirish bo‘yicha taklif yuborish va ovoz berish.
            </p>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>
      </section>

      {/* Main Widgets Grid: Events, News, Smart Report Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Events */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-cyan-400" />
              <span>Yaqin tadbirlar</span>
            </h2>
            <button
              type="button"
              onClick={() => navigate('events')}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
            >
              Barchasi
            </button>
          </div>

          {!pulse?.recentEvents || pulse.recentEvents.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 rounded-xl bg-white/[0.02] border border-dashed border-white/10">
              Hozircha rejalashtirilgan tadbirlar kiritilmagan.
            </div>
          ) : (
            <div className="space-y-2.5">
              {pulse.recentEvents.slice(0, 3).map((ev) => (
                <div
                  key={ev.id}
                  onClick={() => navigate('events')}
                  className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 cursor-pointer transition-colors"
                >
                  <div className="text-[11px] font-mono text-cyan-300">
                    {ev.eventDate} · {ev.startTime} · {ev.category}
                  </div>
                  <div className="text-xs font-bold text-white mt-0.5 truncate">{ev.title}</div>
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">{ev.location}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* School News */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-blue-400" />
              <span>Maktab yangiliklari</span>
            </h2>
            <button
              type="button"
              onClick={() => navigate('news')}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
            >
              Barchasi
            </button>
          </div>

          {news.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 rounded-xl bg-white/[0.02] border border-dashed border-white/10">
              Yangiliklar hali qo‘shilmagan.
            </div>
          ) : (
            <div className="space-y-2.5">
              {news.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  onClick={() => navigate(`news/${item.slug}`)}
                  className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 cursor-pointer transition-colors"
                >
                  <div className="text-[11px] text-slate-400">
                    {item.category || 'Yangilik'} · {new Date(item.publishedAt).toLocaleDateString('uz-UZ')}
                  </div>
                  <div className="text-xs font-bold text-white mt-0.5 line-clamp-2">{item.title}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Smart School Report Summary */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <FileBarChart2 className="w-4 h-4 text-amber-400" />
              <span>Smart School Report</span>
            </h2>
            <button
              type="button"
              onClick={() => navigate('reports')}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
            >
              Ochish
            </button>
          </div>

          {!isAuthenticated && !isDemoMode ? (
            <div className="py-6 px-4 text-center space-y-3 rounded-xl bg-white/[0.02] border border-dashed border-white/10">
              <p className="text-xs text-slate-400">
                Texnik muammo yoki taklif yuborish va holatini kuzatish uchun tizimga kiring.
              </p>
              <button
                type="button"
                onClick={openLoginModal}
                className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white transition-colors"
              >
                Kirish
              </button>
            </div>
          ) : reports.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 rounded-xl bg-white/[0.02] border border-dashed border-white/10">
              Sizda hali yuborilgan texnik murojaatlar yo‘q.
            </div>
          ) : (
            <div className="space-y-2.5">
              {reports.slice(0, 3).map((rep) => (
                <div
                  key={rep.id}
                  onClick={() => navigate('reports')}
                  className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-400">{rep.category}</span>
                    <span className="font-semibold text-cyan-300">{rep.status}</span>
                  </div>
                  <div className="text-xs font-bold text-white mt-0.5 truncate">{rep.title}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
