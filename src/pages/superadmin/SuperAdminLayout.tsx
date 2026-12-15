import React, { useState } from 'react';
import {
  LayoutDashboard,
  Crown,
  Users,
  GraduationCap,
  BookOpen,
  ClipboardCheck,
  AlertTriangle,
  CalendarDays,
  Megaphone,
  ScrollText,
  Settings,
  LogOut,
  Menu,
  X,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

export type SuperAdminTab =
  | 'dashboard'
  | 'admins'
  | 'teachers'
  | 'students'
  | 'classes'
  | 'attendance'
  | 'reports'
  | 'events'
  | 'suggestions'
  | 'audit-logs'
  | 'settings';

interface SuperAdminLayoutProps {
  currentTab: SuperAdminTab;
  setTab: (tab: SuperAdminTab) => void;
  navigateHome: () => void;
  navigateAdmin: () => void;
  navigateEcosystem: () => void;
  children: React.ReactNode;
}

export const SuperAdminLayout: React.FC<SuperAdminLayoutProps> = ({
  currentTab,
  setTab,
  navigateHome,
  navigateAdmin,
  navigateEcosystem,
  children,
}) => {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const menuItems: { id: SuperAdminTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Boshqaruv paneli', icon: LayoutDashboard },
    { id: 'admins', label: 'Adminlar boshqaruvi', icon: Crown },
    { id: 'teachers', label: 'O‘qituvchilar', icon: Users },
    { id: 'students', label: 'O‘quvchilar', icon: GraduationCap },
    { id: 'classes', label: 'Sinflar', icon: BookOpen },
    { id: 'attendance', label: 'Smart Davomat', icon: ClipboardCheck },
    { id: 'reports', label: 'Hisobotlar markazi', icon: AlertTriangle },
    { id: 'events', label: 'Tadbirlar', icon: CalendarDays },
    { id: 'suggestions', label: 'Taklif va murojaatlar', icon: Megaphone },
    { id: 'audit-logs', label: 'Audit loglar', icon: ScrollText },
    { id: 'settings', label: 'Tizim sozlamalari', icon: Settings },
  ];

  const handleSelect = (tab: SuperAdminTab) => {
    setTab(tab);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip ecosystem-ambient text-slate-100 flex flex-col md:flex-row">
      {/* Mobile Topbar */}
      <div className="md:hidden flex items-center justify-between p-4 glass-panel border-b border-white/10 sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center font-bold">
            <Crown className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-sm text-white">Super Admin</span>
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
          className="fixed inset-0 z-40 bg-[#040814]/80 backdrop-blur-sm md:hidden"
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
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-amber-500/20">
                <Crown className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-white leading-tight">43-MAKTAB</h3>
                <span className="text-[10px] text-amber-300 font-mono uppercase tracking-wider">
                  Super Admin Console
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

          <div className="p-3 bg-gradient-to-br from-amber-500/10 to-orange-500/5 rounded-2xl border border-amber-500/25 text-xs">
            <div className="text-amber-300 font-semibold">Super Administrator:</div>
            <div className="font-bold text-white truncate mt-0.5">{user?.fullName}</div>
            <div className="text-[11px] text-slate-300 font-mono mt-0.5">@{user?.username}</div>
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
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-md font-extrabold'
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
            onClick={navigateAdmin}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold transition-all"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Maktab Admin Paneli</span>
          </button>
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
