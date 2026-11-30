import React from 'react';
import { GraduationCap, Calendar, ShieldAlert, LogOut, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { ScheduleView } from '../components/ScheduleView.tsx';

interface StudentPortalPageProps {
  navigate: (route: string) => void;
}

export const StudentPortalPage: React.FC<StudentPortalPageProps> = ({ navigate }) => {
  const { user, studentProfile, logout } = useAuth();

  const studentClass = studentProfile?.className || user?.className || '8A';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="glass-panel rounded-3xl p-8 sm:p-12 text-white border-emerald-400/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>O‘quvchi Shaxsiy Kabineti</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Xush kelibsiz, {user?.fullName || 'O‘quvchi'}!
            </h1>
            <p className="text-sm text-emerald-200">
              Sinf: <strong className="text-white text-base font-extrabold">{studentClass}</strong> · ID:{' '}
              <span className="font-mono">{studentProfile?.studentId || 'ST-001'}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white text-xs font-bold transition-colors flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Digital Ecosystem</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('news')}
              className="px-4 py-2.5 rounded-xl glass-surface-subtle hover:bg-white/[0.08] text-white text-xs font-bold transition-colors"
            >
              Yangiliklar
            </button>
            <button
              type="button"
              onClick={() => navigate('announcements')}
              className="px-4 py-2.5 rounded-xl glass-surface-subtle hover:bg-white/[0.08] text-white text-xs font-bold transition-colors"
            >
              E‘lonlar
            </button>
            <button
              type="button"
              onClick={() => logout()}
              className="px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Chiqish</span>
            </button>
          </div>
        </div>
      </div>

      <div className="p-4 rounded-2xl glass-card text-slate-300 text-xs flex items-center gap-3">
        <ShieldAlert className="w-4 h-4 text-cyan-400 shrink-0" />
        <span>
          O‘quvchi rejimi faol. Siz o‘z dars jadvalingiz, Digital Ecosystem modullari, yangiliklar va e‘lonlardan foydalanishingiz mumkin. Admin boshqaruv funksiyalari faqat maktab ma‘muriyati uchun cheklangan.
        </span>
      </div>

      <div className="space-y-4">
        <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
          <Calendar className="w-6 h-6 text-emerald-400" />
          <span>{studentClass} sinfi dars jadvali</span>
        </h2>
        <ScheduleView initialClass={studentClass} />
      </div>
    </div>
  );
};
