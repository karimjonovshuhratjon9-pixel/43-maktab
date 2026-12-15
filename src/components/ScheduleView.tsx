import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  User,
  MapPin,
  Download,
  Filter,
  AlertCircle,
  Flame,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import { ScheduleItem, WeekDay, SchoolClass } from '../types/index.ts';

interface TodayResponse {
  className: string;
  currentDay: WeekDay;
  dayName: string;
  isSunday: boolean;
  isWeekendNotice: string | null;
  currentTime: string;
  currentLesson: ScheduleItem | null;
  nextLesson: ScheduleItem | null;
  isBreak?: boolean;
  breakLabel?: string;
  breakRemainingMinutes?: number;
  lessons: (ScheduleItem & { status: 'past' | 'current' | 'upcoming' })[];
}

interface ScheduleViewProps {
  initialClass?: string;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({ initialClass = '8A' }) => {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlClass = params.get('class');
      if (urlClass) return urlClass;
    }
    return initialClass;
  });
  const [viewMode, setViewMode] = useState<'weekly' | 'today'>('weekly');
  const [selectedDayMobile, setSelectedDayMobile] = useState<WeekDay>('Du');

  const [weeklySchedules, setWeeklySchedules] = useState<ScheduleItem[]>([]);
  const [scheduleVersionTitle, setScheduleVersionTitle] = useState<string>('');
  const [loadingWeekly, setLoadingWeekly] = useState<boolean>(true);

  const [todayData, setTodayData] = useState<TodayResponse | null>(null);
  const [loadingToday, setLoadingToday] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const days: { key: WeekDay; label: string; short: string }[] = [
    { key: 'Du', label: 'Dushanba', short: 'Dush' },
    { key: 'Se', label: 'Seshanba', short: 'Sesh' },
    { key: 'Ch', label: 'Chorshanba', short: 'Chor' },
    { key: 'Pa', label: 'Payshanba', short: 'Pay' },
    { key: 'Ju', label: 'Juma', short: 'Jum' },
    { key: 'Sh', label: 'Shanba', short: 'Shan' },
  ];

  const periods = [
    { num: 1, time: '08:00–08:45' },
    { num: 2, time: '08:50–09:35' },
    { num: 3, time: '09:40–10:25' },
    { num: 4, time: '10:35–11:20' },
    { num: 5, time: '11:25–12:10' },
    { num: 6, time: '12:15–13:00' },
    { num: 7, time: '13:05–13:50' },
  ];

  useEffect(() => {
    fetch('/api/classes')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setClasses(data);
          if (!data.some((c) => c.name === initialClass) && data.length > 0) {
            setSelectedClass(data[0].name);
          }
        }
      })
      .catch((err) => console.error('Error fetching classes:', err));
  }, [initialClass]);

  useEffect(() => {
    if (!selectedClass) return;

    setLoadingWeekly(true);
    setError(null);

    fetch(`/api/schedule?class=${encodeURIComponent(selectedClass)}`)
      .then((res) => {
        if (!res.ok) throw new Error('Jadvalni yuklashda xatolik yuz berdi.');
        return res.json();
      })
      .then((data) => {
        setWeeklySchedules(data.schedule || []);
        if (data.version) {
          setScheduleVersionTitle(data.version.title);
        }
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setLoadingWeekly(false);
      });
  }, [selectedClass]);

  useEffect(() => {
    if (!selectedClass || viewMode !== 'today') return;

    const fetchToday = () => {
      const now = new Date();
      const clientTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      fetch(`/api/schedule/today?class=${encodeURIComponent(selectedClass)}&clientTime=${clientTime}`)
        .then((res) => res.json())
        .then((data) => {
          setTodayData(data);
          if (data.currentDay) {
            setSelectedDayMobile(data.currentDay);
          }
        })
        .catch((err) => console.error('Error fetching today schedule:', err))
        .finally(() => setLoadingToday(false));
    };

    setLoadingToday(true);
    fetchToday();

    const interval = setInterval(fetchToday, 20000);
    return () => clearInterval(interval);
  }, [selectedClass, viewMode]);

  const scheduleMatrix: Record<string, ScheduleItem | undefined> = {};
  weeklySchedules.forEach((item) => {
    scheduleMatrix[`${item.day}_${item.period}`] = item;
  });

  return (
    <div className="space-y-6">
      {/* Top Controller Bar */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-bold bg-blue-500/15 text-cyan-300 border border-blue-400/25 mb-2">
              <Calendar className="w-3.5 h-3.5" />
              <span>Tasdiqlangan dars jadvali</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5 flex-wrap">
              <span className="tabular-nums">{selectedClass}-sinf</span>
              <span className="text-slate-500 font-normal">|</span>
              <span className="text-slate-200 font-bold text-xl sm:text-2xl">
                {viewMode === 'weekly' ? 'Haftalik dars jadvali' : 'Bugungi darslar'}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              {scheduleVersionTitle || "2026-2027 o‘quv yili 1-chorak asosiy dars jadvali"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex p-1.5 bg-[#060B18]/80 rounded-2xl border border-white/10">
              <button
                type="button"
                onClick={() => setViewMode('weekly')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
                  viewMode === 'weekly'
                    ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Haftalik jadval</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('today')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
                  viewMode === 'today'
                    ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Flame className="w-4 h-4 text-amber-400" />
                <span>Bugun</span>
              </button>
            </div>

            <a
              href="/api/schedule/template"
              download
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-bold glass-surface-subtle hover:bg-white/[0.08] text-slate-200 transition-all"
              title="Excel formatida yuklab olish"
            >
              <Download className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline">Excel namuna</span>
            </a>
          </div>
        </div>

        {/* CLASS SELECTOR */}
        <div className="mt-7 pt-6 border-t border-white/10">
          <div className="flex items-center justify-between mb-3">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-cyan-400" />
              <span>Sinfni tanlang:</span>
            </label>
            <span className="text-xs text-slate-400 tabular-nums">Jami {classes.length} ta sinf</span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
            {classes.map((cls) => {
              const isSelected = selectedClass === cls.name;
              return (
                <button
                  key={cls.name}
                  type="button"
                  onClick={() => setSelectedClass(cls.name)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all duration-150 select-none tabular-nums ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-900/40'
                      : 'bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 border border-white/10 hover:text-white'
                  }`}
                >
                  {cls.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {viewMode === 'weekly' ? (
        <div className="space-y-4">
          {/* Desktop Table */}
          <div className="hidden lg:block glass-panel rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#060B18]/80 text-white text-xs font-bold uppercase tracking-wider border-b border-white/10">
                    <th className="py-4 px-4 w-12 text-center text-slate-400">№</th>
                    <th className="py-4 px-4 w-32 text-slate-300">Vaqt</th>
                    {days.map((d) => (
                      <th key={d.key} className="py-4 px-4 font-bold text-cyan-300">
                        {d.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-sm">
                  {loadingWeekly ? (
                    <tr>
                      <td colSpan={8} className="py-16 text-center text-slate-400">
                        <div className="flex flex-col items-center justify-center gap-3">
                          <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                          <span className="font-semibold text-sm">
                            {selectedClass}-sinf dars jadvali yuklanmoqda...
                          </span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    periods.map((p) => (
                      <tr key={p.num} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-4 px-4 text-center font-bold text-slate-400 tabular-nums bg-white/[0.015]">
                          {p.num}
                        </td>
                        <td className="py-4 px-4 font-semibold text-slate-300 text-xs whitespace-nowrap bg-white/[0.01]">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] text-slate-200 border border-white/10 font-mono tabular-nums">
                            <Clock className="w-3 h-3 text-cyan-400" />
                            {p.time}
                          </span>
                        </td>
                        {days.map((d) => {
                          const item = scheduleMatrix[`${d.key}_${p.num}`];
                          return (
                            <td key={d.key} className="py-3 px-2.5 align-top min-w-[145px]">
                              {item ? (
                                <div className="p-3 rounded-xl bg-blue-500/[0.08] hover:bg-blue-500/[0.14] border border-blue-400/20 transition-all">
                                  <div className="font-bold text-white text-sm leading-tight">
                                    {item.subject}
                                  </div>
                                  {item.teacherName && (
                                    <div className="flex items-center gap-1.5 text-xs text-slate-300 mt-1.5 truncate">
                                      <User className="w-3 h-3 text-slate-400 shrink-0" />
                                      <span className="truncate">
                                        {item.teacherName.split(' ')[0]} {item.teacherName.split(' ')[1] || ''}
                                      </span>
                                    </div>
                                  )}
                                  {item.room && (
                                    <div className="flex items-center gap-1.5 text-[11px] text-cyan-300 font-semibold mt-1">
                                      <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                                      <span>{item.room}</span>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="p-3 rounded-xl bg-white/[0.015] border border-dashed border-white/10 text-center text-xs text-slate-500">
                                  —
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet View */}
          <div className="block lg:hidden space-y-4">
            <div className="glass-card rounded-2xl p-2 flex items-center justify-between gap-1 overflow-x-auto">
              {days.map((d) => {
                const isActive = selectedDayMobile === d.key;
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setSelectedDayMobile(d.key)}
                    className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all text-center whitespace-nowrap ${
                      isActive ? 'bg-blue-600 text-white shadow-md' : 'text-slate-300 hover:bg-white/[0.05]'
                    }`}
                  >
                    {d.short}
                  </button>
                );
              })}
            </div>

            <div className="glass-panel rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <h4 className="font-bold text-white text-base flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-cyan-400" />
                  <span>{days.find((d) => d.key === selectedDayMobile)?.label} darslari</span>
                </h4>
                <span className="text-xs font-bold text-cyan-300 bg-cyan-500/15 px-2.5 py-1 rounded-lg border border-cyan-400/25">
                  {selectedClass}-sinf
                </span>
              </div>

              {loadingWeekly ? (
                <div className="py-12 text-center text-slate-400">Yuklanmoqda...</div>
              ) : (
                <div className="space-y-2.5 pt-1">
                  {periods.map((p) => {
                    const item = scheduleMatrix[`${selectedDayMobile}_${p.num}`];
                    return (
                      <div
                        key={p.num}
                        className={`p-4 rounded-2xl border transition-all ${
                          item
                            ? 'bg-white/[0.04] border-white/10 hover:border-cyan-400/30'
                            : 'bg-white/[0.015] border-dashed border-white/10 opacity-60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0 tabular-nums">
                              {p.num}
                            </span>
                            <div>
                              <div className="font-bold text-white text-sm sm:text-base">
                                {item ? item.subject : 'Dars belgilanmagan'}
                              </div>
                              <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5 font-mono tabular-nums">
                                <Clock className="w-3 h-3 text-cyan-400" />
                                {p.time}
                              </div>
                            </div>
                          </div>

                          {item?.room && (
                            <span className="px-2 py-0.5 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-400/25 text-[11px] font-bold shrink-0">
                              {item.room}
                            </span>
                          )}
                        </div>

                        {item?.teacherName && (
                          <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center gap-1.5 text-xs text-slate-300">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            <span>{item.teacherName}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* TODAY'S LESSONS VIEW */
        <div className="space-y-6">
          {loadingToday ? (
            <div className="glass-card rounded-3xl p-16 text-center text-slate-400">
              <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Bugungi darslar aniqlanmoqda...
            </div>
          ) : todayData ? (
            <div className="space-y-6">
              <div className="glass-panel rounded-3xl p-6 sm:p-8 text-white">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-bold bg-blue-500/15 text-cyan-300 border border-blue-400/25 mb-2 font-mono tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Hozirgi vaqt: {todayData.currentTime}</span>
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-extrabold">Bugun — {todayData.dayName}</h3>
                    <p className="text-xs sm:text-sm text-slate-300 mt-1">
                      {selectedClass} sinfining bugungi darslari va holati
                    </p>
                  </div>

                  {todayData.currentLesson ? (
                    <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-100 max-w-sm">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Hozirgi dars jarayoni</span>
                      </div>
                      <div className="text-lg font-extrabold text-white mt-1">
                        {todayData.currentLesson.subject}
                      </div>
                      <div className="text-xs text-emerald-200 mt-0.5 font-mono tabular-nums">
                        {todayData.currentLesson.startTime} – {todayData.currentLesson.endTime} |{' '}
                        {todayData.currentLesson.room || 'Xona belgilanmagan'}
                      </div>
                    </div>
                  ) : todayData.isBreak ? (
                    <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-400/35 text-amber-100 max-w-sm">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                        <Clock className="w-4 h-4" />
                        <span>{todayData.breakLabel || 'Tanaffus'}</span>
                      </div>
                      <div className="text-sm font-bold text-white mt-1">
                        {todayData.breakRemainingMinutes
                          ? `Dars boshlanishiga taxminan ${todayData.breakRemainingMinutes} daqiqa qoldi`
                          : 'Tanaffus vaqti'}
                      </div>
                      {todayData.nextLesson && (
                        <div className="text-xs text-amber-200 mt-1">
                          Keyingi: {todayData.nextLesson.period}-dars ({todayData.nextLesson.subject},{' '}
                          {todayData.nextLesson.startTime})
                        </div>
                      )}
                    </div>
                  ) : todayData.nextLesson ? (
                    <div className="p-4 rounded-2xl bg-blue-500/15 border border-blue-400/35 text-blue-100 max-w-sm">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Keyingi dars</span>
                      </div>
                      <div className="text-lg font-extrabold text-white mt-1">
                        {todayData.nextLesson.subject}
                      </div>
                      <div className="text-xs text-blue-200 mt-0.5 font-mono tabular-nums">
                        {todayData.nextLesson.startTime} – {todayData.nextLesson.endTime}
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 text-slate-300 text-xs">
                      Hozirda faol dars jarayoni yo‘q
                    </div>
                  )}
                </div>

                {todayData.isWeekendNotice && (
                  <div className="mt-4 p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs">
                    {todayData.isWeekendNotice}
                  </div>
                )}
              </div>

              <div className="glass-panel rounded-3xl p-6 sm:p-8">
                <h4 className="text-lg font-extrabold text-white mb-4 flex items-center justify-between">
                  <span className="tabular-nums">Darslar jadvali ({todayData.lessons.length} ta dars)</span>
                  <span className="text-xs text-slate-400 font-semibold">{todayData.dayName}</span>
                </h4>

                <div className="space-y-3">
                  {todayData.lessons.length === 0 ? (
                    <div className="py-12 text-center text-slate-400">
                      Bugungi kunda darslar belgilanmagan.
                    </div>
                  ) : (
                    todayData.lessons.map((item) => {
                      const isCurrent = item.status === 'current';
                      const isPast = item.status === 'past';
                      const isUpcoming = item.status === 'upcoming';

                      return (
                        <div
                          key={item.id}
                          className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                            isCurrent
                              ? 'bg-emerald-500/15 border-emerald-400/40'
                              : isPast
                              ? 'bg-white/[0.02] border-white/5 opacity-60'
                              : 'bg-white/[0.04] border-white/10 hover:border-cyan-400/30'
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <div
                              className={`w-10 h-10 rounded-xl font-bold text-sm flex items-center justify-center shrink-0 tabular-nums ${
                                isCurrent
                                  ? 'bg-emerald-500 text-slate-950'
                                  : isPast
                                  ? 'bg-white/10 text-slate-400'
                                  : 'bg-blue-600 text-white'
                              }`}
                            >
                              {item.period}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-base sm:text-lg text-white">
                                  {item.subject}
                                </span>
                                {isCurrent && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-emerald-500 text-slate-950">
                                    Hozirgi dars
                                  </span>
                                )}
                                {isPast && (
                                  <span className="text-[11px] font-semibold text-slate-400 bg-white/5 px-2 py-0.5 rounded-md">
                                    O‘tgan
                                  </span>
                                )}
                                {isUpcoming && todayData.nextLesson && item.id === todayData.nextLesson.id && (
                                  <span className="text-[11px] font-bold text-cyan-300 bg-cyan-500/15 px-2 py-0.5 rounded-md border border-cyan-400/25">
                                    Keyingi dars
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-400 flex items-center gap-3 mt-1">
                                <span className="flex items-center gap-1 font-mono text-slate-300 tabular-nums">
                                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                                  {item.startTime} – {item.endTime}
                                </span>
                                {item.teacherName && (
                                  <span className="flex items-center gap-1 text-slate-300">
                                    <User className="w-3.5 h-3.5 text-slate-400" />
                                    {item.teacherName}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {item.room && (
                            <div className="sm:text-right shrink-0">
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-cyan-300 bg-cyan-500/15 px-3 py-1 rounded-xl border border-cyan-400/25">
                                <MapPin className="w-3.5 h-3.5" />
                                {item.room}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
