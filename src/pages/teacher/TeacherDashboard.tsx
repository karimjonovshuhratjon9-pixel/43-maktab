import React, { useEffect, useState } from 'react';
import {
  BookMarked,
  ClipboardCheck,
  GraduationCap,
  AlertTriangle,
  Users,
  ArrowRight,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { TeacherTab } from './TeacherLayout.tsx';
import { AttendanceDashboardStats, AttendanceSession } from '../../types/index.ts';

interface AssignedClassSummary {
  id: string;
  className: string;
  subject?: string;
  isHomeroom?: boolean;
  studentsCount: number;
}

interface TeacherWorkspaceResponse {
  assignedClasses: AssignedClassSummary[];
  studentsCount: number;
  todayAttendance: AttendanceDashboardStats;
  myReportsCount: number;
  pendingReportsCount: number;
  upcomingEventsCount: number;
  libraryCount: number;
}

interface TeacherDashboardProps {
  setTab: (tab: TeacherTab) => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ setTab }) => {
  const { authFetch, user } = useAuth();
  const [data, setData] = useState<TeacherWorkspaceResponse | null>(null);
  const [recentSessions, setRecentSessions] = useState<AttendanceSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      authFetch('/api/teachers/me/workspace').then((r) => (r.ok ? r.json() : null)),
      authFetch('/api/attendance/sessions').then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([workspace, sessions]) => {
        setData(workspace);
        if (Array.isArray(sessions)) {
          setRecentSessions(sessions.slice(0, 5));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [authFetch]);

  return (
    <div className="space-y-8">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-300 mb-2">
              <BookMarked className="w-4 h-4" />
              <span>O‘qituvchi Ish Maydoni · 43-Maktab</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              Xush kelibsiz, {user?.fullName}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Sizga biriktirilgan sinflar bo‘yicha kunlik Smart Davomatni belgilang va rahbariyatga hisobot yuboring.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setTab('attendance')}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md flex items-center gap-2"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Davomat belgilash</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('reports')}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Hisobot yuborish</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <button
          type="button"
          onClick={() => setTab('classes')}
          className="glass-card glass-card-hover p-5 rounded-2xl text-left"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="text-[11px] text-cyan-300 font-mono">Biriktirilgan</span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {loading ? '...' : data?.assignedClasses.length ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-1">Mening sinflarim</div>
        </button>

        <button
          type="button"
          onClick={() => setTab('classes')}
          className="glass-card glass-card-hover p-5 rounded-2xl text-left"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-[11px] text-slate-400">Jami</span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {loading ? '...' : data?.studentsCount ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-1">O‘quvchilarim soni</div>
        </button>

        <button
          type="button"
          onClick={() => setTab('attendance')}
          className="glass-card glass-card-hover p-5 rounded-2xl text-left"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <span className="text-[11px] text-emerald-300 font-mono">
              {data?.todayAttendance?.todaySessionsCount ?? 0} dars
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {loading ? '...' : `${data?.todayAttendance?.attendanceRate ?? 0}%`}
          </div>
          <div className="text-xs text-slate-400 mt-1">Bugungi davomat ko‘rsatkichi</div>
        </button>

        <button
          type="button"
          onClick={() => setTab('reports')}
          className="glass-card glass-card-hover p-5 rounded-2xl text-left"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <span className="text-[11px] text-amber-300 font-mono">
              {data?.pendingReportsCount ?? 0} kutilmoqda
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {loading ? '...' : data?.myReportsCount ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-1">Yuborilgan hisobotlar</div>
        </button>
      </div>

      {/* Assigned Classes & Recent Sessions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-cyan-400" />
              <span>Biriktirilgan sinflar</span>
            </h3>
            <button
              type="button"
              onClick={() => setTab('classes')}
              className="text-xs font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            >
              <span>Batafsil</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {!data || data.assignedClasses.length === 0 ? (
            <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200">
              Hozircha sizga birorta ham sinf biriktirilmagan. Rahbariyat yoki Super Admin sinf biriktirgandan so‘ng davomat olishingiz mumkin.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {data.assignedClasses.map((cls) => (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => setTab('attendance')}
                  className="px-4 py-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-extrabold text-white flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{cls.className} sinfi ({cls.studentsCount} o‘quvchi)</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-400" />
              <span>Oxirgi davomat sessiyalari</span>
            </h3>
            <button
              type="button"
              onClick={() => setTab('attendance')}
              className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
            >
              <span>Tarixni ko‘rish</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentSessions.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">
              Hali davomat sessiyasi saqlanmagan.
            </div>
          ) : (
            <div className="space-y-2 text-xs">
              {recentSessions.map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between"
                >
                  <div>
                    <div className="font-bold text-white">
                      {s.className} · {s.lessonNumber}-dars
                    </div>
                    <div className="text-slate-400 font-mono text-[11px]">{s.sessionDate}</div>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-emerald-300 font-bold">{s.summary?.present ?? 0} kelgan</span>
                    <div className="text-[10px] text-slate-400">Jami: {s.summary?.total ?? 0}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
