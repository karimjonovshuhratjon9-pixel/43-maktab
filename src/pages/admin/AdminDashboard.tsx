import React, { useState, useEffect } from 'react';
import {
  Users,
  BookOpen,
  Calendar,
  Bell,
  CalendarDays,
  MessageSquare,
  Activity,
  Upload,
  Plus,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Megaphone,
  FileBarChart2,
  ClipboardCheck,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { AdminStats, ActivityLog, AttendanceDashboardStats } from '../../types/index.ts';
import { AdminTab } from './AdminLayout.tsx';

interface AdminDashboardProps {
  setTab: (tab: AdminTab) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ setTab }) => {
  const { authFetch, user, isSuperAdmin } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [attendanceStats, setAttendanceStats] = useState<AttendanceDashboardStats | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [statsRes, attRes, logsRes] = await Promise.all([
          authFetch('/api/admin/stats'),
          authFetch('/api/attendance/dashboard'),
          authFetch('/api/admin/activity-logs'),
        ]);

        if (statsRes.ok) {
          setStats(await statsRes.json());
        }
        if (attRes.ok) {
          setAttendanceStats(await attRes.json());
        }
        if (logsRes.ok) {
          setLogs(await logsRes.json());
        }
      } catch (err) {
        console.error('Failed to load stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [authFetch]);

  return (
    <div className="space-y-8">
      {/* Top Welcome Card */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-300 mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>
                {isSuperAdmin ? 'Super Admin · Maktab Rahbariyati Paneli' : 'Maktab Rahbariyati · Admin Boshqaruv Markazi'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              Assalomu alaykum, {user?.fullName}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Smart Davomat, hisobotlar markazi, o‘qituvchilar boshqaruvi, dars jadvallari va o‘quvchi murojaatlarini boshqaring.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTab('attendance')}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Davomat monitoringi</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('schedule')}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Excel Jadval Yuklash</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('news')}
              className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white font-bold text-xs border border-white/10 transition-all flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Yangilik qo‘shish</span>
            </button>
          </div>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
        <button
          type="button"
          onClick={() => setTab('attendance')}
          className="glass-card glass-card-hover p-5 rounded-2xl text-left border border-emerald-500/20"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-mono text-emerald-300">
              {attendanceStats?.todaySessionsCount ?? 0} dars
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {loading ? '...' : `${attendanceStats?.attendanceRate ?? 0}%`}
          </div>
          <div className="text-xs text-slate-400 mt-1">Bugungi davomat</div>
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
            <span className="text-xs font-mono tabular-nums text-amber-300">
              {stats?.pendingReports ?? 0} kutilmoqda
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {loading ? '...' : stats?.totalReports ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-1">Hisobotlar markazi</div>
        </button>

        <button
          type="button"
          onClick={() => setTab('students')}
          className="glass-card glass-card-hover p-5 rounded-2xl text-left"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="text-xs text-slate-400">Bazalar</span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {loading ? '...' : stats?.totalStudents ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-1">O‘quvchilar ro‘yxati</div>
        </button>

        <button
          type="button"
          onClick={() => setTab('events')}
          className="glass-card glass-card-hover p-5 rounded-2xl text-left"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center">
              <CalendarDays className="w-5 h-5" />
            </div>
            <span className="text-xs text-slate-400">Boshqarish</span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {loading ? '...' : stats?.totalEvents ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-1">Event Center tadbirlari</div>
        </button>

        <button
          type="button"
          onClick={() => setTab('voice')}
          className="glass-card glass-card-hover p-5 rounded-2xl text-left"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-400 flex items-center justify-center">
              <Megaphone className="w-5 h-5" />
            </div>
            <span className="text-xs text-slate-400">Moderatsiya</span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {loading ? '...' : stats?.totalStudentVoice ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-1">Taklif va murojaatlar</div>
        </button>
      </div>

      {/* Legacy & Schedule Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-400" />
              <span>Faol Dars Jadvali Holati</span>
            </h3>
            <button
              type="button"
              onClick={() => setTab('schedule')}
              className="text-xs font-bold text-cyan-400 hover:text-cyan-300"
            >
              Jadvalni boshqarish →
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-400">Amaldagi versiya:</div>
              <div className="text-sm sm:text-base font-bold text-white mt-0.5">
                {stats?.activeScheduleVersion || "Boshlang'ich dars jadvali"}
              </div>
              <div className="text-xs text-emerald-400 flex items-center gap-1 mt-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{stats?.totalClasses || 23} ta sinf uchun jadval faol</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTab('schedule')}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shrink-0"
            >
              Excel yangilash
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-center text-xs">
            <button
              type="button"
              onClick={() => setTab('teachers')}
              className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10"
            >
              <div className="font-bold text-white text-base tabular-nums">{stats?.totalTeachers || 0}</div>
              <div className="text-slate-400 mt-0.5">O‘qituvchilar</div>
            </button>
            <button
              type="button"
              onClick={() => setTab('news')}
              className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10"
            >
              <div className="font-bold text-white text-base tabular-nums">{stats?.totalNews || 0}</div>
              <div className="text-slate-400 mt-0.5">Yangiliklar</div>
            </button>
            <button
              type="button"
              onClick={() => setTab('digital-reports')}
              className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10"
            >
              <div className="font-bold text-cyan-300 text-base tabular-nums">{stats?.totalDigitalReports || 0}</div>
              <div className="text-slate-400 mt-0.5">Digital Reports</div>
            </button>
            <button
              type="button"
              onClick={() => setTab('messages')}
              className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10"
            >
              <div className="font-bold text-amber-300 text-base tabular-nums">{stats?.unreadMessages || 0}</div>
              <div className="text-slate-400 mt-0.5">Yangi xabarlar</div>
            </button>
          </div>
        </div>

        {/* Quick Operations panel */}
        <div className="glass-card rounded-3xl p-6 space-y-3">
          <h3 className="font-bold text-base text-white">Tezkor amallar</h3>
          <div className="space-y-2 text-xs">
            <button
              type="button"
              onClick={() => setTab('attendance')}
              className="w-full text-left p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border border-white/10 flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-emerald-400" />
                <span>Davomat va Excel eksport</span>
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => setTab('reports')}
              className="w-full text-left p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border border-white/10 flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <FileBarChart2 className="w-4 h-4 text-cyan-400" />
                <span>Hisobotlar PDF/Excel eksport</span>
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => setTab('teachers')}
              className="w-full text-left p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border border-white/10 flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-400" />
                <span>O‘qituvchi hisoblari va sinflar</span>
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => setTab('notifications')}
              className="w-full text-left p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border border-white/10 flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-violet-400" />
                <span>Bildirishnoma yuborish</span>
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => setTab('messages')}
              className="w-full text-left p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border border-white/10 flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-amber-400" />
                <span>Aloqa murojaatlari</span>
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Activity Logs Table */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-400" />
            <span>Oxirgi Admin Harakatlari Tarixi</span>
          </h3>
          <span className="text-xs text-slate-400">Xavfsizlik auditi</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-3">Vaqt</th>
                <th className="py-3 px-3">Admin</th>
                <th className="py-3 px-3">Harakat</th>
                <th className="py-3 px-3">Batafsil ma’lumot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-300">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-500">
                    Harakatlar tarixi bo‘sh.
                  </td>
                </tr>
              ) : (
                logs.slice(0, 10).map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 px-3 whitespace-nowrap text-slate-400 tabular-nums">
                      {new Date(log.timestamp).toLocaleString('uz-UZ')}
                    </td>
                    <td className="py-3 px-3 font-bold text-white">{log.adminUsername}</td>
                    <td className="py-3 px-3 font-mono text-[11px] text-amber-300">{log.action}</td>
                    <td className="py-3 px-3 text-slate-300">{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
