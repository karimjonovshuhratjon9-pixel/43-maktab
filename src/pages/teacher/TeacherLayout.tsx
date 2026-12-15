import React, { useState } from 'react';
import {
  LayoutDashboard,
  GraduationCap,
  ClipboardCheck,
  AlertTriangle,
  CalendarDays,
  BookOpen,
  Megaphone,
  User as UserIcon,
  LogOut,
  Menu,
  X,
  ArrowLeft,
  Sparkles,
  BookMarked,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

export type TeacherTab =
  | 'dashboard'
  | 'classes'
  | 'attendance'
  | 'reports'
  | 'events'
  | 'library'
  | 'suggestions'
  | 'profile';

interface TeacherLayoutProps {
  currentTab: TeacherTab;
  setTab: (tab: TeacherTab) => void;
  navigateHome: () => void;
  navigateEcosystem: () => void;
  children: React.ReactNode;
}

export const TeacherLayout: React.FC<TeacherLayoutProps> = ({
  currentTab,
  setTab,
  navigateHome,
  navigateEcosystem,
  children,
}) => {
  const { user, assignedClasses, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const menuItems: { id: TeacherTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Boshqaruv paneli', icon: LayoutDashboard },
    { id: 'classes', label: 'Mening sinflarim', icon: GraduationCap },
    { id: 'attendance', label: 'Smart Davomat', icon: ClipboardCheck },
    { id: 'reports', label: 'Mening hisobotlarim', icon: AlertTriangle },
    { id: 'events', label: 'Tadbirlar', icon: CalendarDays },
    { id: 'library', label: 'Kutubxona', icon: BookOpen },
    { id: 'suggestions', label: 'Takliflar', icon: Megaphone },
    { id: 'profile', label: 'Profil', icon: UserIcon },
  ];

  const handleSelect = (tab: TeacherTab) => {
    setTab(tab);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip ecosystem-ambient text-slate-100 flex flex-col md:flex-row">
      {/* Mobile Topbar */}
      <div className="no-print md:hidden flex items-center justify-between p-4 glass-panel border-b border-white/10 sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 flex items-center justify-center font-bold">
            <BookMarked className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-sm text-white">O‘qituvchi Paneli</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg bg-white/5 text-slate-200"
          aria-label="Menyuni ochish"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-[#040814]/80 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 w-64 glass-panel border-r border-white/10 p-4 flex flex-col justify-between transition-transform duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0 shrink-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="space-y-4 min-h-0 flex-1 flex flex-col">
          <div className="px-2 pt-1 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-cyan-500/20">
                <BookMarked className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-white leading-tight">43-MAKTAB</h3>
                <span className="text-[10px] text-cyan-300 font-mono uppercase tracking-wider">
                  Teacher Workspace
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="md:hidden p-1 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-3 bg-gradient-to-br from-cyan-500/10 to-blue-500/5 rounded-2xl border border-cyan-500/25 text-xs space-y-1">
            <div className="text-cyan-300 font-semibold">O‘qituvchi:</div>
            <div className="font-bold text-white truncate">{user?.fullName}</div>
            <div className="text-[11px] text-slate-300 font-mono">
              @{user?.username} {user?.subject ? `· ${user.subject}` : ''}
            </div>
            {assignedClasses.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {assignedClasses.map((cls) => (
                  <span
                    key={cls}
                    className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-bold text-cyan-200"
                  >
                    {cls}
                  </span>
                ))}
              </div>
            )}
          </div>

          <nav className="space-y-1 overflow-y-auto flex-1 pr-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md font-bold'
                      : 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={navigateEcosystem}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ekotizim ish maydoni</span>
          </button>
          <button
            type="button"
            onClick={navigateHome}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 text-xs font-bold transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Maktab sayti</span>
          </button>
          <button
            type="button"
            onClick={() => logout()}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20 text-xs font-bold transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Chiqish</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 w-full p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl">
        {children}
      </main>
    </div>
  );
};
