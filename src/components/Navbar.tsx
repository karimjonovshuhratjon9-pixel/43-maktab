import React, { useState, useRef, useEffect } from 'react';
import {
  ShieldCheck,
  Menu,
  X,
  Calendar,
  BookOpen,
  Users,
  Bell,
  Award,
  Image as ImageIcon,
  Phone,
  LogIn,
  LogOut,
  ChevronRight,
  ChevronDown,
  Film,
  Sparkles,
  LayoutDashboard,
  ExternalLink,
  Crown,
  BookOpenCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { TelegramIcon } from './TelegramIcon.tsx';
import { formatTelegramUrl, formatTelegramHandle } from '../utils/telegram.ts';
import emblemImage from '../assets/images/school_emblem_43_1796051938292.jpg';

interface NavbarProps {
  currentRoute: string;
  navigate: (route: string) => void;
  openLoginModal: () => void;
  telegramChannel?: string;
}

export const Navbar: React.FC<NavbarProps> = ({ currentRoute, navigate, openLoginModal, telegramChannel }) => {
  const { user, isSuperAdmin, isAdmin, isTeacher, isStudent, studentProfile, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryNavLinks = [
    { label: 'Bosh sahifa', route: 'home', icon: BookOpen },
    { label: 'Dars jadvali', route: 'schedule', icon: Calendar, highlight: true },
    { label: 'Maktab haqida', route: 'about', icon: Users },
    { label: 'O‘qituvchilar', route: 'teachers', icon: Users },
    { label: 'Yangiliklar', route: 'news', icon: Bell },
  ];

  const secondaryNavLinks = [
    { label: 'School Pulse', route: 'pulse', icon: Sparkles },
    { label: '43 AI Assistant', route: 'ai', icon: Sparkles },
    { label: 'Event Center', route: 'events', icon: Calendar },
    { label: 'Digital Library', route: 'library', icon: BookOpen },
    { label: 'Digital Map', route: 'map', icon: Sparkles },
    { label: 'Maktab faxrlari', route: 'achievements', icon: Award },
    { label: 'Videolar', route: 'videos', icon: Film },
    { label: 'E‘lonlar', route: 'announcements', icon: Bell },
    { label: 'Galereya', route: 'gallery', icon: ImageIcon },
    { label: 'Aloqa', route: 'contact', icon: Phone },
  ];

  const navLinks = [...primaryNavLinks, ...secondaryNavLinks];

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const isSecondaryActive = secondaryNavLinks.some((link) => link.route === currentRoute);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleNavClick = (route: string) => {
    navigate(route);
    setMobileMenuOpen(false);
    setDropdownOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 glass-panel border-b border-white/10 text-white w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20 gap-2 xl:gap-4">
            {/* Logo */}
            <div
              onClick={() => handleNavClick('home')}
              className="flex items-center gap-2.5 cursor-pointer group select-none shrink-0"
            >
              <img
                src={emblemImage}
                alt="43-Maktab"
                className="w-9 h-9 xl:w-10 xl:h-10 rounded-xl object-cover border border-white/15 shadow-lg shadow-blue-900/30 group-hover:scale-105 transition-transform"
              />
              <div className="flex flex-col">
                <span className="font-extrabold text-sm xl:text-base tracking-tight text-white whitespace-nowrap">
                  43-MAKTAB
                </span>
                <span className="text-[10px] font-mono text-cyan-400 hidden xl:inline whitespace-nowrap">
                  DIGITAL ECOSYSTEM
                </span>
              </div>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 shrink-0">
              {primaryNavLinks.map((link) => {
                const isActive = currentRoute === link.route;
                return (
                  <button
                    key={link.route}
                    type="button"
                    onClick={() => handleNavClick(link.route)}
                    className={`px-2 xl:px-2.5 2xl:px-3 py-2 rounded-xl text-xs 2xl:text-sm font-semibold transition-all whitespace-nowrap ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                        : link.highlight
                        ? 'text-cyan-300 hover:text-white bg-cyan-500/10 border border-cyan-500/25'
                        : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    {link.label}
                  </button>
                );
              })}

              {/* Bo'limlar Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className={`px-2 xl:px-2.5 2xl:px-3 py-2 rounded-xl text-xs 2xl:text-sm font-semibold transition-all flex items-center gap-1 whitespace-nowrap ${
                    isSecondaryActive
                      ? 'bg-blue-600 text-white'
                      : dropdownOpen
                      ? 'bg-white/[0.08] text-white'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <span>Bo‘limlar</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 xl:left-0 xl:right-auto mt-2 w-56 rounded-2xl glass-panel border border-white/15 shadow-2xl py-1.5 z-50">
                    {secondaryNavLinks.map((link) => {
                      const Icon = link.icon;
                      const isActive = currentRoute === link.route;
                      return (
                        <button
                          key={link.route}
                          type="button"
                          onClick={() => handleNavClick(link.route)}
                          className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold transition-colors text-left ${
                            isActive
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                          }`}
                        >
                          <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-cyan-400'}`} />
                          <span>{link.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </nav>

            {/* Right Controls */}
            <div className="hidden lg:flex items-center gap-1.5 xl:gap-2 shrink-0">
              <a
                href={formatTelegramUrl(telegramChannel)}
                target="_blank"
                rel="noopener noreferrer"
                title={`Rasmiy Telegram: ${formatTelegramHandle(telegramChannel)}`}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-500/25 text-xs font-semibold transition-all whitespace-nowrap shrink-0"
              >
                <TelegramIcon className="w-4 h-4 text-sky-400 shrink-0" />
                <span className="hidden 2xl:inline">{formatTelegramHandle(telegramChannel)}</span>
              </a>

              <button
                type="button"
                onClick={() => handleNavClick('dashboard')}
                className="flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-bold text-cyan-300 whitespace-nowrap shrink-0 transition-colors"
              >
                <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
                <span>Ekotizim</span>
              </button>

              {user ? (
                <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
                  {isSuperAdmin ? (
                    <button
                      type="button"
                      onClick={() => handleNavClick('super-admin')}
                      className="flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-300 border border-amber-500/35 hover:from-amber-500/30 hover:to-orange-500/30 whitespace-nowrap"
                    >
                      <Crown className="w-4 h-4 shrink-0" />
                      <span>Super Admin</span>
                    </button>
                  ) : isAdmin ? (
                    <button
                      type="button"
                      onClick={() => handleNavClick('admin')}
                      className="flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 whitespace-nowrap"
                    >
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>Admin</span>
                    </button>
                  ) : null}

                  {isTeacher && (
                    <button
                      type="button"
                      onClick={() => handleNavClick('teacher')}
                      className="flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-bold bg-violet-500/15 text-violet-300 border border-violet-500/30 hover:bg-violet-500/25 whitespace-nowrap"
                    >
                      <BookOpenCheck className="w-4 h-4 shrink-0" />
                      <span>
                        O‘qituvchi<span className="hidden xl:inline"> Paneli</span>
                      </span>
                    </button>
                  )}

                  {isStudent && (
                    <button
                      type="button"
                      onClick={() => handleNavClick('dashboard')}
                      className="flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 whitespace-nowrap"
                    >
                      <BookOpenCheck className="w-4 h-4 shrink-0" />
                      <span>{user.className || studentProfile?.className || 'Kabinet'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => logout()}
                    title="Chiqish"
                    aria-label="Chiqish"
                    className="p-2 text-slate-400 hover:text-rose-400 hover:bg-white/[0.06] rounded-xl border border-white/10 shrink-0"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="flex items-center gap-1.5 px-3.5 xl:px-4 py-2 rounded-xl text-xs xl:text-sm font-bold bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white shadow-lg shadow-blue-900/30 whitespace-nowrap shrink-0 transition-all"
                >
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span>Kirish</span>
                </button>
              )}
            </div>

            {/* Mobile Controls */}
            <div className="flex items-center gap-2 lg:hidden">
              {!user && (
                <button
                  type="button"
                  onClick={openLoginModal}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-blue-600 text-white rounded-xl"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Kirish</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Menyuni ochish"
                className="p-2.5 rounded-xl bg-white/[0.06] text-slate-200 border border-white/10"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-[#040814]/80 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <div className="fixed inset-y-0 right-0 max-w-xs w-full glass-panel border-l border-white/10 p-6 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <img src={emblemImage} alt="43-Maktab" className="w-8 h-8 rounded-lg object-cover" />
                  <span className="font-bold text-white text-base">43-MAKTAB</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleNavClick('dashboard')}
                className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-bold"
              >
                <span className="flex items-center gap-2">
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Digital Ecosystem</span>
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>

              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => handleNavClick('super-admin')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold"
                >
                  <span className="flex items-center gap-2">
                    <Crown className="w-4 h-4" />
                    <span>Super Admin Panel</span>
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleNavClick('admin')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-bold"
                >
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Admin Panel</span>
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
              {isTeacher && (
                <button
                  type="button"
                  onClick={() => handleNavClick('teacher')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-300 text-xs font-bold"
                >
                  <span className="flex items-center gap-2">
                    <BookOpenCheck className="w-4 h-4" />
                    <span>O‘qituvchi Paneli</span>
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}

              <div className="space-y-1">
                {navLinks.map((link) => {
                  const Icon = link.icon;
                  const isActive = currentRoute === link.route;
                  return (
                    <button
                      key={link.route}
                      type="button"
                      onClick={() => handleNavClick(link.route)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 text-cyan-400" />
                        <span>{link.label}</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 space-y-3 border-t border-white/10 mt-6">
              <a
                href={formatTelegramUrl(telegramChannel)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between p-3 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300 font-bold text-xs"
              >
                <span className="flex items-center gap-2">
                  <TelegramIcon className="w-4 h-4" />
                  <span>{formatTelegramHandle(telegramChannel)}</span>
                </span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              {!user ? (
                <button
                  type="button"
                  onClick={() => handleNavClick('login')}
                  className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-xs flex items-center justify-center gap-2"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Tizimga kirish</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-3 rounded-xl bg-rose-500/10 text-rose-300 border border-rose-500/20 font-bold text-xs flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Chiqish</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
