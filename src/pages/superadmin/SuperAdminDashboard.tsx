import React, { useEffect, useState } from 'react';
import {
  Crown,
  Users,
  GraduationCap,
  BookOpen,
  ClipboardCheck,
  AlertTriangle,
  ScrollText,
  Database,
  ArrowRight,
  ShieldCheck,
  CalendarDays,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { AttendanceDashboardStats, AuditLogEntry } from '../../types/index.ts';
import { SuperAdminTab } from './SuperAdminLayout.tsx';

interface SuperAdminDashboardProps {
  setTab: (tab: SuperAdminTab) => void;
}

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({ setTab }) => {
  const { authFetch, user } = useAuth();
  const [data, setData] = useState<{
    stats: {
      totalUsers: number;
      totalAdmins: number;
      totalTeachers: number;
      totalStudentAccounts: number;
      totalClasses: number;
      totalStudents: number;
      totalReports: number;
      pendingReports: number;
      totalAuditLogs: number;
    };
    attendanceToday: AttendanceDashboardStats;
    recentAudits: AuditLogEntry[];
    supabase: { configured: boolean; mode: string };
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authFetch('/api/super-admin/dashboard')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setData(d))
      .finally(() => setLoading(false));
  }, [authFetch]);

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 text-white">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-300 mb-2">
              <Crown className="w-4 h-4" />
              <span>Super Admin Boshqaruv Markazi</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              Xush kelibsiz, {user?.fullName}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Platforma rollari, admin vakolatlari, Smart Davomat monitoringi, audit jurnali va tizim sozlamalarini boshqaring.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setTab('admins')}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-md"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Management</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('audit-logs')}
              className="px-4 py-2.5 rounded-xl glass-surface-subtle hover:bg-white/[0.1] text-white font-bold text-xs flex items-center gap-1.5"
            >
              <ScrollText className="w-4 h-4 text-cyan-400" />
              <span>Audit Logs</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setTab('admins')}
          className="glass-card glass-card-hover rounded-2xl p-5 text-left"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center">
              <Crown className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500" />
          </div>
          <div className="text-2xl font-extrabold text-white tabular-nums">
            {loading ? '...' : data?.stats.totalAdmins ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-1">Admin va Super Admin</div>
        </button>

        <button
          type="button"
          onClick={() => setTab('teachers')}
          className="glass-card glass-card-hover rounded-2xl p-5 text-left"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-300 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500" />
          </div>
          <div className="text-2xl font-extrabold text-white tabular-nums">
            {loading ? '...' : data?.stats.totalTeachers ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-1">O‘qituvchi hisoblari</div>
        </button>

        <button
          type="button"
          onClick={() => setTab('students')}
          className="glass-card glass-card-hover rounded-2xl p-5 text-left"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-300 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-mono text-cyan-300">
              {data?.stats.totalClasses ?? 23} sinf
            </span>
          </div>
          <div className="text-2xl font-extrabold text-white tabular-nums">
            {loading ? '...' : data?.stats.totalStudents ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-1">O‘quvchilar bazasi</div>
        </button>

        <button
          type="button"
          onClick={() => setTab('attendance')}
          className="glass-card glass-card-hover rounded-2xl p-5 text-left"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-300 flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-mono text-emerald-300">
              {data?.attendanceToday.markedCount ?? 0}/{data?.attendanceToday.totalClasses ?? 23}
            </span>
          </div>
          <div className="text-2xl font-extrabold text-white tabular-nums">
            {loading ? '...' : `${data?.attendanceToday.attendanceRate ?? 0}%`}
          </div>
          <div className="text-xs text-slate-400 mt-1">Bugungi davomat</div>
        </button>
      </div>

      {/* System Status & Reports Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-cyan-400" />
            <span>Tizim va Saqlash Holati</span>
          </h3>
          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between">
              <span className="text-slate-400">Saqlash rejimi</span>
              <span className="font-mono text-cyan-300 font-bold">
                {data?.supabase.configured ? 'Supabase + JSON' : 'JSON DB (Supabase env kutilmoqda)'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between">
              <span className="text-slate-400">Kutilayotgan hisobotlar</span>
              <span className="font-bold text-amber-300">{data?.stats.pendingReports ?? 0}</span>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between">
              <span className="text-slate-400">Jami Audit yozuvlari</span>
              <span className="font-bold text-white">{data?.stats.totalAuditLogs ?? 0}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTab('settings')}
            className="w-full py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-bold text-slate-200 transition-colors"
          >
            Tizim sozlamalarini ochish
          </button>
        </div>

        <div className="lg:col-span-2 glass-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ScrollText className="w-4 h-4 text-amber-400" />
              <span>Oxirgi Xavfsizlik va Audit Yozuvlari</span>
            </h3>
            <button
              type="button"
              onClick={() => setTab('audit-logs')}
              className="text-xs font-bold text-cyan-400 hover:text-cyan-300"
            >
              Barchasini ko‘rish →
            </button>
          </div>
          <div className="space-y-2 text-xs">
            {!data?.recentAudits?.length ? (
              <div className="py-8 text-center text-slate-400">Audit yozuvlari mavjud emas.</div>
            ) : (
              data.recentAudits.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-white/[0.03] border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[11px] text-amber-300 mr-2">{log.action}</span>
                    <span className="font-bold text-white mr-2">@{log.actorUsername}</span>
                    <span className="text-slate-300">{log.details}</span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-mono shrink-0">
                    {new Date(log.createdAt).toLocaleString('uz-UZ')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Panel Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <button
          type="button"
          onClick={() => setTab('classes')}
          className="glass-card glass-card-hover p-4 rounded-2xl flex items-center justify-between"
        >
          <span className="flex items-center gap-2.5 font-bold text-white">
            <BookOpen className="w-4 h-4 text-cyan-400" />
            <span>Sinflar ro‘yxati</span>
          </span>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </button>
        <button
          type="button"
          onClick={() => setTab('reports')}
          className="glass-card glass-card-hover p-4 rounded-2xl flex items-center justify-between"
        >
          <span className="flex items-center gap-2.5 font-bold text-white">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>Hisobotlar & Excel/PDF</span>
          </span>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </button>
        <button
          type="button"
          onClick={() => setTab('events')}
          className="glass-card glass-card-hover p-4 rounded-2xl flex items-center justify-between"
        >
          <span className="flex items-center gap-2.5 font-bold text-white">
            <CalendarDays className="w-4 h-4 text-violet-400" />
            <span>Event Center boshqaruvi</span>
          </span>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </button>
      </div>
    </div>
  );
};
