import React from 'react';
import { ArrowLeft, ShieldCheck, Sparkles, Cpu, Globe } from 'lucide-react';
import { UserRole } from '../types/index.ts';
import { AuthCard } from '../components/AuthCard.tsx';
import emblemImage from '../assets/images/school_emblem_43_1796051938292.jpg';

interface LoginPageProps {
  navigate: (route: string) => void;
  onSuccess: (role: UserRole, targetClass?: string) => void;
  onDemoEnter: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ navigate, onSuccess, onDemoEnter }) => {
  return (
    <div className="min-h-screen ecosystem-ambient text-slate-100 flex flex-col justify-between p-4 sm:p-8 relative overflow-hidden">
      {/* Top Bar */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between z-10">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl glass-surface-subtle text-xs font-semibold text-slate-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Asosiy saytga qaytish</span>
        </button>
        <span className="text-xs font-mono text-slate-400">Farg‘ona · Katput qishlog‘i</span>
      </div>

      {/* Main Split Glassmorphism Layout */}
      <div className="max-w-6xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center z-10">
        <div className="lg:col-span-5 space-y-6">
          <div className="flex items-center gap-4">
            <img
              src={emblemImage}
              alt="43-Maktab ramzi"
              className="w-16 h-16 rounded-2xl object-cover border border-white/15 shadow-lg shadow-blue-900/40"
            />
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-cyan-400">
                Digital Ecosystem
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                43-MAKTAB
              </h1>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight tracking-tight">
              Rasmiy Maktab Web Platformasi
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              43-umumiy o‘rta ta’lim maktabining IT, sun’iy intellekt, raqamli xizmatlar, tadbirlar va ta’lim resurslarini birlashtiruvchi yagona ekotizim.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="glass-surface-subtle rounded-2xl p-3.5 flex items-center gap-3">
              <Cpu className="w-5 h-5 text-cyan-400 shrink-0" />
              <div className="text-xs">
                <div className="font-bold text-white">43 AI Assistant & School Pulse</div>
                <div className="text-slate-400">Ta’lim bo‘yicha aqlli yordamchi va real ko‘rsatkichlar</div>
              </div>
            </div>
            <div className="glass-surface-subtle rounded-2xl p-3.5 flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              <div className="text-xs">
                <div className="font-bold text-white">Smart School Report & Student Voice</div>
                <div className="text-slate-400">Shaffof murojaatlar va o‘quvchilar tashabbuslari</div>
              </div>
            </div>
            <div className="glass-surface-subtle rounded-2xl p-3.5 flex items-center gap-3">
              <Globe className="w-5 h-5 text-violet-400 shrink-0" />
              <div className="text-xs">
                <div className="font-bold text-white">Digital Library, Event Center & Map</div>
                <div className="text-slate-400">O‘quv resurslari, tadbirlar kalendari va maktab xaritasi</div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <AuthCard onSuccess={onSuccess} onDemoEnter={onDemoEnter} />
        </div>
      </div>

      <div className="max-w-6xl w-full mx-auto text-center text-xs text-slate-500 z-10 flex items-center justify-center gap-2">
        <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
        <span>43-MAKTAB | DIGITAL ECOSYSTEM — Competition Edition</span>
      </div>
    </div>
  );
};
