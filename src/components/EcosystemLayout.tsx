import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Activity,
  Bot,
  AlertTriangle,
  CalendarDays,
  BookOpen,
  Megaphone,
  MapPin,
  FileBarChart2,
  User as UserIcon,
  Calendar,
  Globe,
  ShieldCheck,
  Search,
  Bell,
  LogOut,
  LogIn,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  CheckCheck,
  Crown,
  BookOpenCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useDemo } from '../context/DemoContext.tsx';
import { EcosystemNotification, GlobalSearchResult } from '../types/index.ts';
import emblemImage from '../assets/images/school_emblem_43_1796051938292.jpg';

export type EcosystemRoute =
  | 'dashboard'
  | 'pulse'
  | 'ai'
  | 'reports'
  | 'events'
  | 'library'
  | 'voice'
  | 'map'
  | 'digital-reports'
  | 'profile';

interface EcosystemLayoutProps {
  currentRoute: string;
  navigate: (route: string) => void;
  openLoginModal: () => void;
  children: React.ReactNode;
}

const MENU_ITEMS: { id: EcosystemRoute; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'pulse', label: 'School Pulse', icon: Activity },
  { id: 'ai', label: 'AI Assistant', icon: Bot },
  { id: 'reports', label: 'Smart School Report', icon: AlertTriangle },
  { id: 'events', label: 'Event Center', icon: CalendarDays },
  { id: 'library', label: 'Digital Library', icon: BookOpen },
  { id: 'voice', label: 'Student Voice', icon: Megaphone },
  { id: 'map', label: 'Digital Map', icon: MapPin },
  { id: 'digital-reports', label: 'Digital Report', icon: FileBarChart2 },
  { id: 'profile', label: 'Sozlamalar va Profil', icon: UserIcon },
];

export const EcosystemLayout: React.FC<EcosystemLayoutProps> = ({
  currentRoute,
  navigate,
  openLoginModal,
  children,
}) => {
  const { user, isSuperAdmin, isAdmin, isTeacher, isAuthenticated, logout, authFetch } = useAuth();
  const {
    isDemoMode,
    demoUser,
    exitDemoMode,
    demoNotifications,
    markDemoNotificationRead,
    markAllDemoNotificationsRead,
  } = useDemo();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GlobalSearchResult[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<EcosystemNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const activeUser = isDemoMode ? demoUser : user;

  // Format Uzbek date
  const todayLabel = new Intl.DateTimeFormat('uz-UZ', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  // Fetch notifications when authenticated (or sync demo notifications)
  useEffect(() => {
    if (isDemoMode) {
      setNotifications(demoNotifications);
      setUnreadCount(demoNotifications.filter((n) => !n.isRead).length);
      return;
    }
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    authFetch('/api/notifications')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.notifications)) {
          setNotifications(data.notifications);
          setUnreadCount(data.unreadCount || 0);
        }
      })
      .catch(() => {});
  }, [isDemoMode, isAuthenticated, demoNotifications, currentRoute, authFetch]);

  // Debounced global search
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      authFetch(`/api/search?q=${encodeURIComponent(searchQuery.trim())}`)
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          if (Array.isArray(data)) setSearchResults(data);
        })
        .catch(() => {});
    }, 240);
    return () => clearTimeout(timer);
  }, [searchQuery, authFetch]);

  // Close popovers on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleMarkRead = async (id: string) => {
    if (isDemoMode) {
      markDemoNotificationRead(id);
      return;
    }
    await authFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const handleMarkAllRead = async () => {
    if (isDemoMode) {
      markAllDemoNotificationsRead();
      return;
    }
    await authFetch('/api/notifications/read-all', { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const handleSelectNav = (route: string) => {
    navigate(route);
    setMobileOpen(false);
  };

  const roleLabel = isDemoMode
    ? 'Demo Rejim'
    : isSuperAdmin
    ? 'Super Administrator'
    : isAdmin
    ? 'Administrator'
    : isTeacher
    ? 'O‘qituvchi'
    : isAuthenticated
    ? `O‘quvchi${activeUser?.className ? ` · ${activeUser.className}` : ''}`
    : 'Mehmon';

  return (
    <div className="min-h-screen ecosystem-ambient text-slate-100 flex w-full overflow-x-clip">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#040814]/80 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Collapsible Glassmorphism Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 lg:sticky lg:top-0 lg:h-screen flex flex-col justify-between glass-panel border-r border-white/10 transition-all duration-200 shrink-0 ${
          collapsed ? 'w-20' : 'w-68'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header */}
          <div className="p-4 flex items-center justify-between border-b border-white/10">
            <button
              type="button"
              onClick={() => handleSelectNav('dashboard')}
              className="flex items-center gap-3 min-w-0 text-left"
            >
              <img
                src={emblemImage}
                alt="43-Maktab"
                className="w-10 h-10 rounded-xl object-cover border border-white/15 shrink-0"
              />
              {!collapsed && (
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-white tracking-tight truncate">
                    43-MAKTAB
                  </div>
                  <div className="text-[11px] font-mono text-cyan-400 truncate">
                    DIGITAL ECOSYSTEM
                  </div>
                </div>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              aria-label={collapsed ? 'Yon panelni ochish' : 'Yon panelni yig‘ish'}
              className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors shrink-0"
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Menyuni yopish"
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Primary Ecosystem Navigation */}
          <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Ekotizim bo‘limlari">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = currentRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    active
                      ? 'bg-gradient-to-r from-blue-600/90 to-violet-600/80 text-white shadow-lg shadow-blue-900/30 border border-white/15'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
                  } ${collapsed ? 'justify-center px-2' : ''}`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}

            <div className="pt-3 mt-3 border-t border-white/10 space-y-1">
              <button
                type="button"
                onClick={() => handleSelectNav('schedule')}
                title={collapsed ? 'Dars jadvali' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/[0.05] transition-all ${
                  collapsed ? 'justify-center px-2' : ''
                }`}
              >
                <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
                {!collapsed && <span className="truncate">Dars jadvali</span>}
              </button>

              <button
                type="button"
                onClick={() => handleSelectNav('home')}
                title={collapsed ? 'Maktab rasmiy sayti' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/[0.05] transition-all ${
                  collapsed ? 'justify-center px-2' : ''
                }`}
              >
                <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
                {!collapsed && <span className="truncate">Maktab rasmiy sayti</span>}
              </button>

              {isSuperAdmin && !isDemoMode && (
                <button
                  type="button"
                  onClick={() => handleSelectNav('super-admin')}
                  title={collapsed ? 'Super Admin Panel' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-amber-300 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 transition-all ${
                    collapsed ? 'justify-center px-2' : ''
                  }`}
                >
                  <Crown className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">Super Admin Panel</span>}
                </button>
              )}

              {isAdmin && !isDemoMode && (
                <button
                  type="button"
                  onClick={() => handleSelectNav('admin')}
                  title={collapsed ? 'Admin boshqaruvi' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 transition-all ${
                    collapsed ? 'justify-center px-2' : ''
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">Admin boshqaruvi</span>}
                </button>
              )}

              {isTeacher && !isDemoMode && (
                <button
                  type="button"
                  onClick={() => handleSelectNav('teacher')}
                  title={collapsed ? 'O‘qituvchi Paneli' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-violet-300 bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/25 transition-all ${
                    collapsed ? 'justify-center px-2' : ''
                  }`}
                >
                  <BookOpenCheck className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">O‘qituvchi Paneli</span>}
                </button>
              )}
            </div>
          </nav>
        </div>

        {/* Footer Auth Control */}
        <div className="p-3 border-t border-white/10">
          {isDemoMode ? (
            <button
              type="button"
              onClick={() => {
                exitDemoMode();
                navigate('login');
              }}
              className={`w-full flex items-center gap-2.5 py-2.5 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold transition-colors ${
                collapsed ? 'justify-center' : 'justify-center'
              }`}
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Demo rejimdan chiqish</span>}
            </button>
          ) : isAuthenticated ? (
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('home');
              }}
              className={`w-full flex items-center gap-2.5 py-2.5 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 text-xs font-bold transition-colors ${
                collapsed ? 'justify-center' : 'justify-center'
              }`}
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Tizimdan chiqish</span>}
            </button>
          ) : (
            <button
              type="button"
              onClick={openLoginModal}
              className={`w-full flex items-center gap-2.5 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors ${
                collapsed ? 'justify-center' : 'justify-center'
              }`}
            >
              <LogIn className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Kirish / Ro‘yxatdan o‘tish</span>}
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Demo Banner */}
        {isDemoMode && (
          <div className="no-print bg-gradient-to-r from-violet-950/90 via-blue-950/90 to-cyan-950/90 border-b border-cyan-500/30 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-cyan-200">
              <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="font-bold">DEMO REJIM (Musobaqa namoyishi):</span>
              <span className="text-slate-300">
                Ko‘rsatilayotgan ma’lumotlar namunaviy demo datasetdir va haqiqiy maktab bazasini o‘zgartirmaydi.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                exitDemoMode();
                navigate('login');
              }}
              className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors whitespace-nowrap"
            >
              Haqiqiy kirishga o‘tish
            </button>
          </div>
        )}

        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 glass-panel border-b border-white/10 px-4 sm:px-6 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Menyuni ochish"
                className="lg:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Global Search */}
              <div ref={searchRef} className="relative w-48 sm:w-72 md:w-88">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Platforma bo‘ylab qidirish..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#080F24]/90 border border-white/10 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
                {searchOpen && searchQuery.trim().length >= 2 && (
                  <div className="absolute left-0 right-0 mt-2 glass-panel rounded-2xl border border-white/15 p-2 shadow-2xl max-h-80 overflow-y-auto z-50">
                    {searchResults.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400">
                        “{searchQuery}” bo‘yicha natija topilmadi.
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {searchResults.map((item) => (
                          <button
                            key={`${item.type}-${item.id}`}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              setSearchQuery('');
                              navigate(item.module);
                            }}
                            className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/[0.06] transition-colors"
                          >
                            <div className="text-xs font-bold text-white truncate">{item.title}</div>
                            <div className="text-[11px] text-slate-400 truncate">{item.subtitle}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
              <span className="hidden md:inline text-xs text-slate-400 whitespace-nowrap">
                {todayLabel}
              </span>

              {/* Notifications Popover */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen(!notifOpen)}
                  aria-label="Bildirishnomalar"
                  className="relative p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-200 transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 glass-panel rounded-2xl border border-white/15 p-3 shadow-2xl z-50">
                    <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-white/10">
                      <span className="text-xs font-bold text-white">Bildirishnomalar</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>Barchasini o‘qilgan deb belgilash</span>
                        </button>
                      )}
                    </div>
                    {!isAuthenticated && !isDemoMode ? (
                      <div className="p-4 text-center text-xs text-slate-400">
                        Shaxsiy bildirishnomalarni ko‘rish uchun tizimga kiring.
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400">
                        Hozircha yangi bildirishnomalar yo‘q.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-72 overflow-y-auto">
                        {notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              handleMarkRead(n.id);
                              setNotifOpen(false);
                              if (n.linkModule) navigate(n.linkModule);
                            }}
                            className={`w-full text-left p-2.5 rounded-xl border transition-colors ${
                              n.isRead
                                ? 'bg-white/[0.02] border-transparent text-slate-400'
                                : 'bg-blue-500/10 border-blue-500/25 text-white'
                            }`}
                          >
                            <div className="text-xs font-bold truncate">{n.title}</div>
                            <div className="text-[11px] text-slate-300 mt-0.5 line-clamp-2">{n.message}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Profile Menu */}
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-colors whitespace-nowrap shrink-0"
                >
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-violet-500 text-white text-xs font-extrabold flex items-center justify-center">
                    {(activeUser?.fullName || 'M')[0].toUpperCase()}
                  </div>
                  <div className="hidden sm:block text-left">
                    <div className="text-xs font-bold text-white leading-tight max-w-[130px] truncate">
                      {activeUser?.fullName || 'Mehmon'}
                    </div>
                    <div className="text-[10px] text-cyan-400 font-medium">{roleLabel}</div>
                  </div>
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 glass-panel rounded-2xl border border-white/15 p-2 shadow-2xl z-50 text-xs">
                    <div className="px-3 py-2 border-b border-white/10 mb-1">
                      <div className="font-bold text-white truncate">{activeUser?.fullName || 'Mehmon'}</div>
                      <div className="text-slate-400">{roleLabel}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('profile');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-slate-200 hover:bg-white/[0.06] flex items-center gap-2"
                    >
                      <UserIcon className="w-4 h-4 text-cyan-400" />
                      <span>Profil va sozlamalar</span>
                    </button>
                    {isSuperAdmin && !isDemoMode && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('super-admin');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-amber-300 hover:bg-amber-500/10 flex items-center gap-2"
                      >
                        <Crown className="w-4 h-4" />
                        <span>Super Admin Panel</span>
                      </button>
                    )}
                    {isAdmin && !isDemoMode && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('admin');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-amber-300 hover:bg-amber-500/10 flex items-center gap-2"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Admin panel</span>
                      </button>
                    )}
                    {isTeacher && !isDemoMode && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('teacher');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-violet-300 hover:bg-violet-500/10 flex items-center gap-2"
                      >
                        <BookOpenCheck className="w-4 h-4" />
                        <span>O‘qituvchi Paneli</span>
                      </button>
                    )}
                    {isAuthenticated && !isDemoMode ? (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          logout();
                          navigate('home');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-rose-300 hover:bg-rose-500/10 flex items-center gap-2 mt-1"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Chiqish</span>
                      </button>
                    ) : !isDemoMode ? (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          openLoginModal();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-cyan-300 hover:bg-cyan-500/10 flex items-center gap-2 mt-1"
                      >
                        <LogIn className="w-4 h-4" />
                        <span>Tizimga kirish</span>
                      </button>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Ecosystem Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
