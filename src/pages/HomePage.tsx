import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Calendar,
  BookOpen,
  ArrowRight,
  MapPin,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  UserCheck,
  Bell,
  Code,
  Image as ImageIcon,
  Trophy,
  ExternalLink,
  X,
  Compass,
  Film,
  Play,
  Video,
  Instagram,
  CheckCircle2,
  Activity,
  Bot,
  AlertTriangle,
  CalendarDays,
  Megaphone,
  FileBarChart2,
  Cpu,
} from 'lucide-react';
import { ScheduleView } from '../components/ScheduleView.tsx';
import { Announcement, NewsArticle, GalleryItem, Achievement, SchoolVideo } from '../types/index.ts';
import { InstagramEmbed } from '../components/InstagramEmbed.tsx';
import { TelegramIcon } from '../components/TelegramIcon.tsx';
import { formatTelegramUrl, formatTelegramHandle } from '../utils/telegram.ts';
import campusHeroImg from '../assets/images/campus_hero_43_1796051938055.jpg';
import emblemImg from '../assets/images/school_emblem_43_1796051938292.jpg';

interface HomePageProps {
  navigate: (route: string) => void;
  openLoginModal: () => void;
}

interface SchoolData {
  school: {
    name: string;
    fullName: string;
    address: string;
    creator: string;
    telegramChannel?: string;
  };
  leadership: {
    id: string;
    role: string;
    fullName: string;
    bio?: string;
  }[];
}

const ECOSYSTEM_MODULES = [
  {
    route: 'pulse',
    title: 'School Pulse',
    desc: 'Maktab raqamli faoliyati, tadbirlar va tashabbuslar bo‘yicha real tahlil va grafiklar.',
    icon: Activity,
    accent: 'text-cyan-400 bg-cyan-500/15 border-cyan-500/25',
  },
  {
    route: 'ai',
    title: '43 AI Assistant',
    desc: 'O‘quvchilar va ustozlar uchun barcha maktab fanlari bo‘yicha o‘zbek tilidagi aqlli ta’lim yordamchisi.',
    icon: Bot,
    accent: 'text-violet-400 bg-violet-500/15 border-violet-500/25',
  },
  {
    route: 'reports',
    title: 'Smart School Report',
    desc: 'Texnik va infratuzilma muammolarini tezkor xabar qilish va jarayonni kuzatish.',
    icon: AlertTriangle,
    accent: 'text-amber-400 bg-amber-500/15 border-amber-500/25',
  },
  {
    route: 'events',
    title: 'Event Center',
    desc: 'Fan olimpiadalari, Zakovat bellashuvlari, sport va maktab tadbirlariga onlayn ro‘yxatdan o‘tish.',
    icon: CalendarDays,
    accent: 'text-blue-400 bg-blue-500/15 border-blue-500/25',
  },
  {
    route: 'library',
    title: 'Digital Library',
    desc: 'Barcha umumta’lim fanlari, darsliklar va badiiy adabiyotlar bo‘yicha elektron qo‘llanmalar bazasi.',
    icon: BookOpen,
    accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/25',
  },
  {
    route: 'voice',
    title: 'Student Voice',
    desc: 'O‘quvchilar takliflari, ovoz berish va maktab rahbariyatining rasmiy javoblari.',
    icon: Megaphone,
    accent: 'text-pink-400 bg-pink-500/15 border-pink-500/25',
  },
  {
    route: 'map',
    title: 'Digital Map',
    desc: 'Maktab hududi interaktiv sxemasi va Katput qishlog‘idagi rasmiy geolokatsiya.',
    icon: MapPin,
    accent: 'text-sky-400 bg-sky-500/15 border-sky-500/25',
  },
  {
    route: 'digital-reports',
    title: 'Digital Report',
    desc: 'Choraklik va oylik raqamli natijalar hamda chop etiladigan rasmiy hisobotlar.',
    icon: FileBarChart2,
    accent: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/25',
  },
];

export const HomePage: React.FC<HomePageProps> = ({ navigate, openLoginModal }) => {
  const [schoolData, setSchoolData] = useState<SchoolData | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [videos, setVideos] = useState<SchoolVideo[]>([]);
  const [selectedAchievement, setSelectedAchievement] = useState<Achievement | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<SchoolVideo | null>(null);
  const [selectedGalleryItem, setSelectedGalleryItem] = useState<GalleryItem | null>(null);

  useEffect(() => {
    fetch('/api/school')
      .then((res) => res.json())
      .then((data) => {
        if (data.school) setSchoolData(data);
      })
      .catch((err) => console.error(err));

    fetch('/api/announcements')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setAnnouncements(data.slice(0, 3));
      })
      .catch((err) => console.error(err));

    fetch('/api/news')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setNews(data.slice(0, 3));
      })
      .catch((err) => console.error(err));

    fetch('/api/gallery')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setGallery(data.slice(0, 4));
      })
      .catch((err) => console.error(err));

    fetch('/api/achievements')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setAchievements(data.slice(0, 3));
      })
      .catch((err) => console.error(err));

    fetch('/api/videos')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setVideos(data.slice(0, 3));
      })
      .catch((err) => console.error(err));
  }, []);

  return (
    <div className="space-y-16 pb-20">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden pt-10 pb-16 sm:pt-14 sm:pb-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Col: Hero Information */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-400/25">
                <Sparkles className="w-3.5 h-3.5" />
                <span>43-MAKTAB · DIGITAL ECOSYSTEM</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-white">
                Bilim, texnologiya va <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400">
                  raqamli kelajak
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                Farg‘ona viloyati 43-umumiy o‘rta ta’lim maktabining rasmiy raqamli ekotizimi: dars jadvali, School Pulse tahlillari, AI yordamchi, elektron kutubxona va o‘quvchilar tashabbuslari yagona platformada.
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('dashboard')}
                  className="px-6 py-3.5 rounded-xl font-bold text-sm bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white shadow-xl shadow-blue-900/40 transition-all flex items-center gap-2"
                >
                  <Cpu className="w-4 h-4" />
                  <span>Digital Ecosystem</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('ai')}
                  className="px-5 py-3.5 rounded-xl font-bold text-sm bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-400/30 transition-all flex items-center gap-2"
                >
                  <Bot className="w-4 h-4" />
                  <span>43 AI Assistant</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('schedule')}
                  className="px-5 py-3.5 rounded-xl font-bold text-sm glass-surface-subtle hover:bg-white/[0.08] text-white transition-all flex items-center gap-2"
                >
                  <Calendar className="w-4 h-4 text-blue-400" />
                  <span>Dars jadvali</span>
                </button>
                <a
                  href={formatTelegramUrl(schoolData?.school?.telegramChannel)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-3.5 rounded-xl font-bold text-sm bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-400/25 transition-all flex items-center gap-2"
                >
                  <TelegramIcon className="w-4 h-4 text-sky-400" />
                  <span>Telegram</span>
                </a>
              </div>

              {/* Verified School Facts */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-6 border-t border-white/10">
                <div>
                  <div className="text-lg sm:text-2xl font-extrabold text-white tabular-nums">23 ta</div>
                  <div className="text-[11px] sm:text-xs text-slate-400 font-medium">Sinflar (1A – 11A)</div>
                </div>
                <div>
                  <div className="text-lg sm:text-2xl font-extrabold text-cyan-400 tabular-nums">6 kun</div>
                  <div className="text-[11px] sm:text-xs text-slate-400 font-medium">Haftalik ta’lim tartibi</div>
                </div>
                <div>
                  <div className="text-lg sm:text-2xl font-extrabold text-emerald-400 font-mono tabular-nums">08:00</div>
                  <div className="text-[11px] sm:text-xs text-slate-400 font-medium">1-dars boshlanish vaqti</div>
                </div>
              </div>
            </div>

            {/* Right Col: Verified School Card + Campus Preview */}
            <div className="lg:col-span-5">
              <div className="relative rounded-3xl overflow-hidden glass-panel shadow-2xl">
                <div className="relative h-44 overflow-hidden border-b border-white/10">
                  <img
                    src={campusHeroImg}
                    alt="43-maktab zamonaviy raqamli kampusi"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#060B18] via-[#060B18]/40 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={emblemImg}
                        alt="43-maktab ramzi"
                        className="w-10 h-10 rounded-xl object-cover border border-white/20 shadow-md"
                      />
                      <div>
                        <div className="text-[11px] text-cyan-300 font-mono">Rasmiy portal</div>
                        <div className="text-sm font-extrabold text-white">43-maktab ma’lumotlari</div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      Faol
                    </span>
                  </div>
                </div>

                <div className="p-6 space-y-3.5 text-xs text-slate-300">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-white">Rasmiy manzil:</div>
                      <div className="text-slate-400 mt-0.5">
                        88GG+522, Katput qishlog‘i, Farg‘ona viloyati, O‘zbekiston
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <UserCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-white">Maktab rahbariyati:</div>
                      <div className="text-slate-400 mt-0.5 leading-relaxed">
                        Direktor: <strong className="text-slate-200">Sheraliyev Axrorbek</strong> <br />
                        Direktor o‘rinbosari: <strong className="text-slate-200">Boymatov To‘lqinjon</strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Code className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-white">Loyiha yaratuvchisi:</div>
                      <div className="text-amber-300 font-bold mt-0.5">Karimjonov Shuhratjon</div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <TelegramIcon className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-white">Rasmiy Telegram kanal:</div>
                      <a
                        href={formatTelegramUrl(schoolData?.school?.telegramChannel)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-300 hover:text-sky-200 font-bold mt-0.5 inline-flex items-center gap-1 group"
                      >
                        <span>{formatTelegramHandle(schoolData?.school?.telegramChannel)}</span>
                        <ExternalLink className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                      </a>
                    </div>
                  </div>

                  <div className="pt-2 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => navigate('dashboard')}
                      className="py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5"
                    >
                      <span>Ekotizimga kirish</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={openLoginModal}
                      className="py-2.5 px-3 rounded-xl glass-surface-subtle hover:bg-white/[0.08] text-slate-200 font-bold text-xs transition-colors"
                    >
                      Shaxsiy kabinet
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1.5. DIGITAL ECOSYSTEM MODULES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-400 mb-1">
              <Cpu className="w-3.5 h-3.5" />
              <span>Yagona raqamli muhit</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Digital Ecosystem modullari
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Maktabning o‘quv jarayoni, tahlil, kutubxona va raqamli xizmatlarini birlashtiruvchi interaktiv bo‘limlar
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/25 text-cyan-300 text-xs font-bold transition-all self-start sm:self-auto"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>Ekotizimni ochish</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ECOSYSTEM_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.route}
                type="button"
                onClick={() => navigate(mod.route)}
                className="glass-card glass-card-hover rounded-2xl p-5 text-left flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-3">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${mod.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{mod.desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-xs font-bold text-cyan-400">
                  <span>Ochish</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. DARS JADVALI SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-400 mb-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>Asosiy modul</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Dars jadvali
            </h3>
            <p className="text-sm text-slate-400">
              Sinfingizni tanlang va haftalik darslar ro‘yxatini ko‘ring (1A – 11A)
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('schedule')}
            className="inline-flex items-center gap-2 text-sm font-bold text-cyan-400 hover:text-cyan-300 transition-colors"
          >
            <span>To‘liq dars jadvali sahifasi</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <ScheduleView initialClass="8A" />
      </section>

      {/* 3. RASMIY E'LONLAR SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1 flex items-center gap-1">
              <Bell className="w-3.5 h-3.5" />
              <span>Axborot</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Rasmiy e‘lonlar
            </h3>
          </div>
          <button
            type="button"
            onClick={() => navigate('announcements')}
            className="text-sm font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5"
          >
            <span>Barcha e‘lonlar</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {announcements.length === 0 ? (
          <div className="glass-card rounded-3xl p-10 text-center text-slate-400">
            Hozircha rasmiy e‘lonlar kiritilmagan.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {announcements.map((ann) => (
              <div
                key={ann.id}
                className="glass-card glass-card-hover rounded-3xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-blue-500/15 text-blue-300 border border-blue-400/25">
                      {ann.category || 'Rasmiy e‘lon'}
                    </span>
                    <span className="text-xs text-slate-400 tabular-nums">
                      {new Date(ann.createdAt).toLocaleDateString('uz-UZ', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </span>
                  </div>
                  <h4 className="font-bold text-white text-lg leading-snug mb-2">{ann.title}</h4>
                  <p className="text-xs text-slate-300 leading-relaxed line-clamp-4">{ann.content}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. YANGILIKLAR SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-blue-400 mb-1 flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Maktab Hayoti</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Maktab yangiliklari
            </h3>
          </div>
          <button
            type="button"
            onClick={() => navigate('news')}
            className="text-sm font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5"
          >
            <span>Barcha yangiliklar</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {news.length === 0 ? (
          <div className="glass-card rounded-3xl p-10 text-center text-slate-400">
            Hozircha yangiliklar kiritilmagan.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {news.map((item) => (
              <div
                key={item.id}
                onClick={() => navigate(`news/${item.slug}`)}
                className="glass-card glass-card-hover rounded-3xl overflow-hidden cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-48 bg-slate-900 overflow-hidden">
                    <img
                      src={item.coverImage || campusHeroImg}
                      alt={item.title}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = campusHeroImg;
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#060B18]/80 text-cyan-300 border border-white/15 backdrop-blur-sm">
                      {item.category || "O'quv jarayoni"}
                    </span>
                  </div>
                  <div className="p-6">
                    <div className="text-xs text-slate-400 mb-2 tabular-nums">
                      {new Date(item.publishedAt || item.createdAt).toLocaleDateString('uz-UZ', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                    <h4 className="font-bold text-white text-lg leading-snug group-hover:text-cyan-300 transition-colors">
                      {item.title}
                    </h4>
                    {item.summary && (
                      <p className="text-xs text-slate-300 leading-relaxed line-clamp-3 mt-2">{item.summary}</p>
                    )}
                  </div>
                </div>
                <div className="p-6 pt-0 flex items-center gap-1.5 text-xs font-bold text-cyan-400">
                  <span>Batafsil o‘qish</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. MAKTABIMIZ FAXRLARI */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1 flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5" />
              <span>Iqtidorli yoshlar</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Maktabimiz faxrlari
            </h3>
          </div>
          <button
            type="button"
            onClick={() => navigate('achievements')}
            className="text-sm font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5"
          >
            <span>Barchasini ko‘rish</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {achievements.length === 0 ? (
          <div className="glass-card rounded-3xl p-10 text-center text-slate-400">
            Maktabimiz faxrlari ro‘yxati admin tomonidan kiritilmoqda.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {achievements.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedAchievement(item)}
                className="glass-card glass-card-hover rounded-3xl overflow-hidden cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-52 bg-slate-900 overflow-hidden">
                    <img
                      src={item.imageUrl || '/default-teacher.png'}
                      alt={item.studentName || item.fullName}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/default-teacher.png';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-3 right-3 px-3 py-1 rounded-lg text-xs font-extrabold bg-amber-400 text-slate-950 shadow-md">
                      {item.place}
                    </span>
                  </div>
                  <div className="p-6">
                    <div className="text-xs font-bold text-cyan-400 mb-1">
                      {item.className ? `${item.className} sinf o‘quvchisi` : 'Maktab faxri'}
                    </div>
                    <h4 className="font-bold text-white text-lg leading-snug">
                      {item.studentName || item.fullName}
                    </h4>
                    <p className="text-xs text-amber-300 mt-2 font-medium flex items-center gap-1.5">
                      <Trophy className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {item.contest || item.title} ({item.year}-yil)
                      </span>
                    </p>
                    {(item.description || item.achievementDetails) && (
                      <p className="text-xs text-slate-400 mt-2 line-clamp-2">
                        {item.description || item.achievementDetails}
                      </p>
                    )}
                  </div>
                </div>
                <div className="p-6 pt-0 text-xs font-bold text-cyan-400 flex items-center gap-1">
                  <span>Batafsil ma’lumot</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. MAKTABIMIZ VIDEOLARI */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-violet-400 mb-1 flex items-center gap-1">
              <Film className="w-3.5 h-3.5" />
              <span>Videolavhalar</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Maktabimiz videolari
            </h3>
          </div>
          <button
            type="button"
            onClick={() => navigate('videos')}
            className="text-sm font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5"
          >
            <span>Barcha videolar</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {videos.length === 0 ? (
          <div className="glass-card rounded-3xl p-10 text-center text-slate-400">
            Maktabimiz videolari ro‘yxati admin tomonidan kiritilmoqda.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {videos.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedVideo(item)}
                className="glass-card glass-card-hover rounded-3xl overflow-hidden cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-48 bg-[#050914] flex items-center justify-center overflow-hidden">
                    {item.thumbnailUrl ? (
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-slate-900 via-indigo-950/60 to-slate-950 flex items-center justify-center">
                        {item.videoType === 'instagram' ? (
                          <Instagram className="w-12 h-12 text-pink-400/70" />
                        ) : (
                          <Film className="w-12 h-12 text-violet-400/70" />
                        )}
                      </div>
                    )}

                    <div className="absolute inset-0 bg-[#060B18]/35 group-hover:bg-[#060B18]/15 flex items-center justify-center transition-all">
                      <div className="w-11 h-11 rounded-full bg-white/95 text-slate-950 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <Play className="w-4 h-4 ml-0.5 fill-current" />
                      </div>
                    </div>

                    <div className="absolute top-3 left-3">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-md ${
                          item.videoType === 'instagram'
                            ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white'
                            : 'bg-indigo-600 text-white'
                        }`}
                      >
                        {item.videoType === 'instagram' ? (
                          <>
                            <Instagram className="w-3 h-3" />
                            <span>Instagram</span>
                          </>
                        ) : (
                          <>
                            <Video className="w-3 h-3" />
                            <span>Maktab videosi</span>
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="text-[11px] text-slate-400 mb-1 tabular-nums">
                      {new Date(item.createdAt).toLocaleDateString('uz-UZ', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                    <h4 className="font-bold text-white text-base leading-snug group-hover:text-cyan-300 transition-colors line-clamp-2">
                      {item.title}
                    </h4>
                    {item.description && (
                      <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">{item.description}</p>
                    )}
                  </div>
                </div>

                <div className="p-6 pt-0 text-xs font-bold text-cyan-400 flex items-center gap-1">
                  <span>Videoni ko‘rish</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 7. GALEREYA SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-blue-400 mb-1 flex items-center gap-1">
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Fotolavhalar</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Maktab galereyasi
            </h3>
          </div>
          <button
            type="button"
            onClick={() => navigate('gallery')}
            className="text-sm font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5"
          >
            <span>Barcha fotolavhalar</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {gallery.length === 0 ? (
          <div className="glass-card rounded-3xl p-10 text-center text-slate-400">
            Hozircha fotogalereyaga rasmlar kiritilmagan.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {gallery.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedGalleryItem(item)}
                className="group relative h-48 rounded-3xl overflow-hidden bg-slate-900 border border-white/10 cursor-pointer shadow-sm hover:shadow-lg transition-all"
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060B18]/90 via-transparent to-transparent flex flex-col justify-end p-4">
                  <span className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider">
                    {item.category || 'Maktab'}
                  </span>
                  <h5 className="text-xs font-bold text-white truncate mt-0.5">{item.title}</h5>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 8. RASMIY TELEGRAM KANALI BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl glass-panel p-8 sm:p-12 border border-sky-400/25">
          <div className="absolute right-6 top-1/2 -translate-y-1/2 opacity-10 hidden md:block pointer-events-none text-sky-300">
            <TelegramIcon className="w-64 h-64" />
          </div>

          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-sky-500/15 text-sky-300 border border-sky-400/25">
              <TelegramIcon className="w-4 h-4 text-sky-400" />
              <span>Rasmiy Telegram Kanalimiz</span>
            </div>

            <h3 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-snug">
              43-maktab hayotini Telegramda birinchi bo‘lib kuzating
            </h3>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Barcha rasmiy yangiliklar, dars jadvali yangilanishlari, e’lonlar, fotolavhalar va bayram tabriklari rasmiy Telegram kanalimizda e’lon qilib boriladi.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <a
                href={formatTelegramUrl(schoolData?.school?.telegramChannel)}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm shadow-xl transition-all flex items-center gap-2.5 group"
              >
                <TelegramIcon className="w-5 h-5" />
                <span>Kanalga a’zo bo‘lish ({formatTelegramHandle(schoolData?.school?.telegramChannel)})</span>
                <ExternalLink className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </a>

              <span className="text-xs text-slate-300 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Doimiy yangilanib boruvchi rasmiy manba</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 9. RAHBARIYAT SECTION */}
      <section className="py-12 border-y border-white/10 bg-white/[0.02]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-blue-500/15 text-cyan-300 border border-blue-400/25">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Tasdiqlangan ma’lumotlar</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white">Maktab rahbariyati</h3>
            <p className="text-xs sm:text-sm text-slate-400">
              43-umumiy o‘rta ta’lim maktabi ma’muriy tarkibi
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            <div className="glass-card glass-card-hover rounded-3xl p-6 text-center space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-blue-500/15 text-blue-300 border border-blue-400/25 mx-auto flex items-center justify-center font-extrabold text-xl">
                SA
              </div>
              <div>
                <span className="text-xs font-bold text-blue-400 uppercase tracking-wider block">
                  Maktab direktori
                </span>
                <h4 className="text-lg font-extrabold text-white mt-1">Sheraliyev Axrorbek</h4>
                <p className="text-xs text-slate-400 mt-1">
                  43-umumiy o‘rta ta’lim maktabi direktori
                </p>
              </div>
            </div>

            <div className="glass-card glass-card-hover rounded-3xl p-6 text-center space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-violet-500/15 text-violet-300 border border-violet-400/25 mx-auto flex items-center justify-center font-extrabold text-xl">
                BT
              </div>
              <div>
                <span className="text-xs font-bold text-violet-400 uppercase tracking-wider block">
                  Direktor o‘rinbosari
                </span>
                <h4 className="text-lg font-extrabold text-white mt-1">Boymatov To‘lqinjon</h4>
                <p className="text-xs text-slate-400 mt-1">
                  O‘quv-tarbiyaviy ishlar bo‘yicha direktor o‘rinbosari
                </p>
              </div>
            </div>

            <div className="glass-card glass-card-hover rounded-3xl p-6 text-center space-y-3 border-amber-400/25">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-300 border border-amber-400/25 mx-auto flex items-center justify-center font-extrabold text-xl">
                KS
              </div>
              <div>
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider block">
                  Loyiha yaratuvchisi
                </span>
                <h4 className="text-lg font-extrabold text-white mt-1">Karimjonov Shuhratjon</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Maktab rasmiy elektron platformasi muallifi
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. XARITA VA RASMIY MANZIL SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-1 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" />
            <span>Geolokatsiya</span>
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Maktab joylashuvi va xarita
          </h3>
          <p className="text-sm text-slate-400 mt-1">
            Katput qishlog‘i, Farg‘ona viloyati hududidagi 43-maktab binosi
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 bg-slate-900 rounded-3xl overflow-hidden shadow-lg border border-white/10 min-h-[320px] relative">
            <iframe
              title="43-Maktab xaritasi"
              src="https://maps.google.com/maps?q=88GG%2B522+Katput+Fergana&t=&z=15&ie=UTF8&iwloc=&output=embed"
              className="w-full h-full min-h-[320px] border-0"
              loading="lazy"
              allowFullScreen
            />
          </div>

          <div className="lg:col-span-5 glass-card rounded-3xl p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-400 border border-blue-400/25 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-white text-base">Rasmiy manzil:</h4>
                  <p className="text-sm text-slate-300 mt-1 leading-relaxed">
                    88GG+522, Katput qishlog‘i, Farg‘ona viloyati, O‘zbekiston
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2 text-xs text-slate-300">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-400">Google Plus Code:</span>
                  <span className="font-mono font-bold text-cyan-400">88GG+522</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-400">Hudud:</span>
                  <span>Katput qishlog‘i</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-400">Viloyat:</span>
                  <span>Farg‘ona viloyati</span>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <a
                href="https://www.google.com/maps/search/?api=1&query=88GG%2B522+Katput+Fergana"
                target="_blank"
                rel="noreferrer"
                className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2"
              >
                <Compass className="w-4 h-4" />
                <span>Google Maps’da ochish</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => navigate('map')}
                className="w-full py-3 px-4 rounded-xl glass-surface-subtle hover:bg-white/[0.08] text-slate-200 font-bold text-xs transition-colors flex items-center justify-center gap-2"
              >
                <span>Maktab ichki interaktiv xaritasi (Digital Map)</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 11. QUICK CONTACT CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="glass-panel rounded-3xl p-8 sm:p-12 text-white shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-8 border border-white/15">
          <div className="space-y-3 max-w-xl">
            <h3 className="text-2xl sm:text-3xl font-extrabold">43-maktab bilan bog‘lanish</h3>
            <p className="text-sm text-slate-300 leading-relaxed flex items-start gap-2">
              <MapPin className="w-4 h-4 shrink-0 text-cyan-400 mt-0.5" />
              <span>88GG+522, Katput qishlog‘i, Farg‘ona viloyati, O‘zbekiston</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('contact')}
              className="px-6 py-3.5 rounded-xl bg-white text-slate-950 hover:bg-slate-200 font-extrabold text-sm shadow-lg transition-all"
            >
              Murojaat yuborish
            </button>
            <button
              type="button"
              onClick={() => navigate('about')}
              className="px-6 py-3.5 rounded-xl glass-surface-subtle hover:bg-white/[0.1] text-white font-bold text-sm transition-all"
            >
              Maktab haqida
            </button>
          </div>
        </div>
      </section>

      {/* Achievement Lightbox */}
      {selectedAchievement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-[#040814]/80 backdrop-blur-md" onClick={() => setSelectedAchievement(null)} />
          <div className="relative max-w-lg w-full glass-panel rounded-3xl p-6 sm:p-8 text-white z-10 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Maktabimiz faxri</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAchievement(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center gap-4">
              <img
                src={selectedAchievement.imageUrl || '/default-teacher.png'}
                alt={selectedAchievement.studentName}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/default-teacher.png';
                }}
                className="w-20 h-20 rounded-2xl object-cover border border-white/15 shrink-0"
              />
              <div>
                <h4 className="text-lg font-extrabold text-white">{selectedAchievement.studentName}</h4>
                <div className="text-xs font-bold text-cyan-400 mt-0.5">
                  {selectedAchievement.className} sinf o‘quvchisi
                </div>
                <div className="text-xs text-amber-400 font-bold mt-1 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>
                    {selectedAchievement.place} ({selectedAchievement.year}-yil)
                  </span>
                </div>
              </div>
            </div>
            <div className="p-4 bg-white/[0.04] rounded-2xl border border-white/10 text-xs text-slate-200 leading-relaxed">
              <div className="font-bold text-white mb-1">{selectedAchievement.contest}</div>
              {selectedAchievement.description}
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedAchievement(null)}
                className="px-4 py-2 rounded-xl glass-surface-subtle text-xs font-bold text-slate-200"
              >
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Video Modal */}
      {selectedVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-[#040814]/85 backdrop-blur-md" onClick={() => setSelectedVideo(null)} />
          <div className="relative max-w-3xl w-full glass-panel rounded-3xl p-6 text-white z-10 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <span
                className={`px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider ${
                  selectedVideo.videoType === 'instagram'
                    ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white'
                    : 'bg-indigo-600 text-white'
                }`}
              >
                {selectedVideo.videoType === 'instagram' ? 'Instagram Video' : 'Maktab videosi'}
              </span>
              <button
                type="button"
                onClick={() => setSelectedVideo(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedVideo.videoType === 'instagram' ? (
              <div className="w-full">
                <InstagramEmbed url={selectedVideo.videoUrl} title={selectedVideo.title} minHeight="520px" />
              </div>
            ) : (
              <div className="rounded-2xl overflow-hidden bg-black border border-white/10 aspect-video flex items-center justify-center">
                <video
                  src={selectedVideo.videoUrl}
                  controls
                  autoPlay
                  poster={selectedVideo.thumbnailUrl}
                  className="w-full h-full object-contain"
                >
                  Sizning brauzeringiz ushbu videoni ijro eta olmaydi.
                </video>
              </div>
            )}

            <div>
              <h3 className="text-lg font-extrabold text-white">{selectedVideo.title}</h3>
              {selectedVideo.description && (
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">{selectedVideo.description}</p>
              )}
              <div className="text-[11px] text-slate-400 mt-2">
                Yuklangan sana:{' '}
                {new Date(selectedVideo.createdAt).toLocaleDateString('uz-UZ', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedVideo(null)}
                className="px-5 py-2.5 rounded-xl glass-surface-subtle text-xs font-bold text-slate-200 cursor-pointer"
              >
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gallery Lightbox */}
      {selectedGalleryItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-[#040814]/85 backdrop-blur-md" onClick={() => setSelectedGalleryItem(null)} />
          <div className="relative max-w-2xl w-full glass-panel rounded-3xl p-6 sm:p-8 text-white z-10 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                {selectedGalleryItem.category || 'Maktab'}
              </span>
              <button
                type="button"
                onClick={() => setSelectedGalleryItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={selectedGalleryItem.imageUrl}
              alt={selectedGalleryItem.title}
              className="w-full max-h-96 object-contain rounded-2xl bg-black/40"
            />
            <div>
              <h3 className="text-lg font-extrabold text-white">{selectedGalleryItem.title}</h3>
              {selectedGalleryItem.description && (
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">{selectedGalleryItem.description}</p>
              )}
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedGalleryItem(null)}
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
