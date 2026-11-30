import React, { useEffect, useState } from 'react';
import { Activity, BookOpen, Bot, CalendarDays, AlertTriangle, Megaphone, FileBarChart2, RefreshCw } from 'lucide-react';
import { useDemo } from '../../context/DemoContext.tsx';
import { SchoolPulseData } from '../../types/index.ts';
import { ChartDatum, PulseBarChart, PulseDonutChart, PulseLineChart } from '../../components/PulseCharts.tsx';

export const SchoolPulsePage: React.FC = () => {
  const { isDemoMode, demoPulse } = useDemo();
  const [pulse, setPulse] = useState<SchoolPulseData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadPulse = () => {
    if (isDemoMode) {
      setPulse(demoPulse);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch('/api/pulse')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setPulse(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPulse();
  }, [isDemoMode, demoPulse]);

  const toChartData = (record: Record<string, number> | undefined): ChartDatum[] => {
    if (!record) return [];
    return Object.entries(record).map(([label, value]) => ({ label, value }));
  };

  const reportStatusData = toChartData(pulse?.reportStatusCounts);
  const libraryCategoryData = toChartData(pulse?.libraryCategoryCounts);
  const eventCategoryData = toChartData(pulse?.eventCategoryCounts);
  const voiceStatusData = toChartData(pulse?.voiceStatusCounts);

  const activityTrendData: ChartDatum[] = pulse
    ? [
        { label: 'Yangiliklar', value: pulse.overview.totalNews },
        { label: 'Tadbirlar', value: pulse.overview.totalEvents },
        { label: 'Reportlar', value: pulse.overview.totalReports },
        { label: 'Kutubxona', value: pulse.overview.totalLibraryResources },
        { label: 'Student Voice', value: pulse.overview.totalStudentVoice },
        { label: 'AI so‘rovlar', value: pulse.overview.totalAiQueries },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-cyan-400">
            {isDemoMode ? 'DEMO DATASET · NAMUNA' : 'REAL VAQT STATISTIKASI'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2.5">
            <Activity className="w-7 h-7 text-cyan-400" />
            <span>School Pulse</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Maktabning raqamli faoliyati, IT tashabbuslar, tadbirlar, kutubxona va murojaatlar tahlili.
          </p>
        </div>

        <button
          type="button"
          onClick={loadPulse}
          className="px-4 py-2 rounded-xl glass-surface-subtle hover:bg-white/[0.08] text-xs font-semibold text-slate-200 inline-flex items-center gap-2 self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Yangilash</span>
        </button>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <CalendarDays className="w-3.5 h-3.5 text-blue-400" />
            <span>Tadbirlar</span>
          </div>
          <div className="text-2xl font-extrabold text-white tabular-nums mt-2">
            {pulse?.overview.totalEvents ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {pulse?.overview.totalEventRegistrations ?? 0} ro‘yxat
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span>Smart Report</span>
          </div>
          <div className="text-2xl font-extrabold text-white tabular-nums mt-2">
            {pulse?.overview.totalReports ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {pulse?.overview.resolvedReports ?? 0} hal qilindi
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
            <span>Resurslar</span>
          </div>
          <div className="text-2xl font-extrabold text-white tabular-nums mt-2">
            {pulse?.overview.totalLibraryResources ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {pulse?.overview.totalLibraryDownloads ?? 0} yuklash
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Megaphone className="w-3.5 h-3.5 text-violet-400" />
            <span>Student Voice</span>
          </div>
          <div className="text-2xl font-extrabold text-white tabular-nums mt-2">
            {pulse?.overview.totalStudentVoice ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">O‘quvchi takliflari</div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Bot className="w-3.5 h-3.5 text-cyan-400" />
            <span>43 AI Faoliyati</span>
          </div>
          <div className="text-2xl font-extrabold text-white tabular-nums mt-2">
            {pulse?.overview.totalAiQueries ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Muvaffaqiyatli so‘rov</div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <FileBarChart2 className="w-3.5 h-3.5 text-pink-400" />
            <span>Digital Report</span>
          </div>
          <div className="text-2xl font-extrabold text-white tabular-nums mt-2">
            {pulse?.overview.totalDigitalReports ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Nashr qilingan</div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PulseDonutChart
          title="Smart School Report holatlari"
          subtitle="Murojaatlarning joriy bajarilish taqsimoti"
          data={reportStatusData}
          centerLabel="Murojaat"
          emptyMessage="Hozircha Smart School Report murojaatlari kiritilmagan."
        />

        <PulseBarChart
          title="Digital Library yo‘nalishlari"
          subtitle="Kategoriyalar bo‘yicha mavjud o‘quv materiallari"
          data={libraryCategoryData}
          emptyMessage="Digital Library bo‘limiga hali resurslar yuklanmagan."
        />

        <PulseLineChart
          title="Ekotizim modullari faolligi"
          subtitle="Platformadagi haqiqiy ma’lumotlar va so‘rovlar profili"
          data={activityTrendData}
          emptyMessage="Modullar bo‘yicha faollik ma’lumotlari hali mavjud emas."
        />

        <PulseBarChart
          title="Tadbirlar va Student Voice holati"
          subtitle="Rejalashtirilgan tadbirlar toifalari bo‘yicha"
          data={eventCategoryData.length > 0 ? eventCategoryData : voiceStatusData}
          emptyMessage="Hozircha tadbirlar yoki Student Voice takliflari mavjud emas."
        />
      </div>
    </div>
  );
};
