import React, { useState } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Users,
  BookOpen,
  Bell,
  CalendarDays,
  Award,
  Image as ImageIcon,
  MessageSquare,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  ArrowLeft,
  Film,
  AlertTriangle,
  Megaphone,
  FileBarChart2,
  Sparkles,
  Newspaper,
  ClipboardCheck,
  GraduationCap,
  Crown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

export type AdminTab =
  | 'dashboard'
  | 'attendance'
  | 'students'
  | 'schedule'
  | 'classes'
  | 'teachers'
  | 'events'
  | 'reports'
  | 'library'
  | 'voice'
  | 'digital-reports'
  | 'notifications'
  | 'achievements'
  | 'videos'
  | 'news'
  | 'announcements'
  | 'gallery'
  | 'messages'
  | 'settings';

interface AdminLayoutProps {
  currentTab: AdminTab;
  setTab: (tab: AdminTab) => void;
  navigateHome: () => void;
  navigateEcosystem?: () => void;
  navigateSuperAdmin?: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentTab,
  setTab,
  navigateHome,
  navigateEcosystem,
  navigateSuperAdmin,
  children,
}) => {
  const { user, logout, isSuperAdmin } = useAuth();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const menuItems: { id: AdminTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Boshqaruv paneli', icon: LayoutDashboard },
    { id: 'attendance', label: 'Smart Davomat', icon: ClipboardCheck },
    { id: 'reports', label: 'Hisobotlar markazi', icon: AlertTriangle },
    { id: 'teachers', label: 'O‘qituvchilar', icon: Users },
    { id: 'students', label: 'O‘quvchilar', icon: GraduationCap },
    { id: 'classes', label: 'Sinflar', icon: BookOpen },
    { id: 'schedule', label: 'Dars jadvali', icon: Calendar },
    { id: 'events', label: 'Event Center', icon: CalendarDays },
    { id: 'library', label: 'Digital Library', icon: BookOpen },
    { id: 'voice', label: 'Taklif va murojaatlar', icon: Megaphone },
    { id: 'digital-reports', label: 'Digital Report', icon: FileBarChart2 },
    { id: 'notifications', label: 'Bildirishnomalar', icon: Bell },
    { id: 'achievements', label: 'Maktabimiz faxrlari', icon: Award },
    { id: 'videos', label: 'Maktabimiz videolari', icon: Film },
    { id: 'news', label: 'Yangiliklar', icon: Newspaper },
    { id: 'announcements', label: 'E‘lonlar', icon: Bell },
    { id: 'gallery', label: 'Galereya', icon: ImageIcon },
    { id: 'messages', label: 'Murojaatlar', icon: MessageSquare },
    { id: 'settings', label: 'Sozlamalar', icon: Settings },
  ];

  const handleSelectTab = (tab: AdminTab) => {
    setTab(tab);
    setMobileSidebarOpen(false);
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip ecosystem-ambient text-slate-100 flex flex-col md:flex-row">
      {/* Mobile Topbar */}
      <div className="no-print md:hidden flex items-center justify-between p-4 glass-panel border-b border-white/10 sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-sm text-white">43-Maktab Admin</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          className="p-2 rounded-lg bg-white/5 text-slate-200"
          aria-label="Menyuni ochish"
        >
          {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-[#040814]/80 backdrop-blur-sm md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 w-64 glass-panel border-r border-white/10 p-4 flex flex-col justify-between transition-transform duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0 shrink-0 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="space-y-4 min-h-0 flex-1 flex flex-col">
          <div className="px-2 pt-1 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-amber-500/20">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-white leading-tight">43-Maktab</h3>
                <span className="text-[10px] text-amber-400 font-mono uppercase tracking-wider">
                  Admin Ecosystem
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="md:hidden p-1 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-3 bg-white/[0.04] rounded-2xl border border-white/10 text-xs">
            <div className="text-slate-400">
              {isSuperAdmin ? 'Super Administrator:' : 'Maktab rahbariyati / Admin:'}
            </div>
            <div className="font-bold text-white truncate mt-0.5">{user?.fullName || 'Administrator'}</div>
            <div className="text-[11px] text-amber-400 font-mono mt-0.5">@{user?.username}</div>
          </div>

          <nav className="space-y-1 overflow-y-auto flex-1 pr-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md font-bold'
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
          {isSuperAdmin && navigateSuperAdmin && (
            <button
              type="button"
              onClick={navigateSuperAdmin}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold transition-all"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Super Admin Paneli</span>
            </button>
          )}
          {navigateEcosystem && (
            <button
              type="button"
              onClick={navigateEcosystem}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ekotizim ish maydoni</span>
            </button>
          )}
          <button
            type="button"
            onClick={navigateHome}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 text-xs font-bold transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Maktab saytiga o‘tish</span>
          </button>
          <button
            type="button"
            onClick={() => logout()}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20 text-xs font-bold transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Tizimdan chiqish</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 w-full p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl">
        {children}
      </main>
    </div>
  );
};
