import React from 'react';
import { MapPin, User, ShieldCheck, ExternalLink } from 'lucide-react';
import { TelegramIcon } from './TelegramIcon.tsx';
import { formatTelegramUrl, formatTelegramHandle } from '../utils/telegram.ts';
import emblemImage from '../assets/images/school_emblem_43_1796051938292.jpg';

interface FooterProps {
  navigate: (route: string) => void;
  telegramChannel?: string;
}

export const Footer: React.FC<FooterProps> = ({ navigate, telegramChannel }) => {
  return (
    <footer className="bg-[#040814] text-slate-400 border-t border-white/10 pt-14 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-10 border-b border-white/10">
          {/* Col 1: School Identity */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={emblemImage}
                alt="43-Maktab"
                className="w-10 h-10 rounded-xl object-cover border border-white/15"
              />
              <div>
                <div className="font-extrabold text-lg text-white tracking-tight">43-MAKTAB</div>
                <div className="text-[11px] font-mono text-cyan-400">DIGITAL ECOSYSTEM</div>
              </div>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-400">
              Farg‘ona viloyati 43-umumiy o‘rta ta’lim maktabining rasmiy raqamli ta’lim va boshqaruv ekotizimi.
            </p>
            <p className="text-xs font-semibold text-cyan-300">“Bilim, tarbiya va kelajak sari”</p>
          </div>

          {/* Col 2: Ecosystem & Public Modules */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Raqamli Bo‘limlar</h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <button type="button" onClick={() => navigate('dashboard')} className="hover:text-cyan-400 transition-colors">
                  Ekotizim Boshqaruv Paneli
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('pulse')} className="hover:text-cyan-400 transition-colors">
                  School Pulse Statistikasi
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('ai')} className="hover:text-cyan-400 transition-colors">
                  43 AI Assistant
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('schedule')} className="hover:text-cyan-400 transition-colors">
                  Dars jadvali (1A – 11A)
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('library')} className="hover:text-cyan-400 transition-colors">
                  Digital Library
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('events')} className="hover:text-cyan-400 transition-colors">
                  Event Center
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('map')} className="hover:text-cyan-400 transition-colors">
                  Digital Map
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('contact')} className="hover:text-cyan-400 transition-colors">
                  Bog‘lanish & Murojaat
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Verified Contact & Address */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Rasmiy Manzil</h4>
            <ul className="space-y-3 text-xs sm:text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span className="text-slate-300 leading-relaxed">
                  88GG+522, Katput qishlog‘i, Farg‘ona viloyati, O‘zbekiston
                </span>
              </li>
              <li className="flex items-start gap-2.5 pt-1">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>O‘zbekiston Respublikasi Maktabgacha va maktab ta’limi vazirligi tasarrufida</span>
              </li>
              <li className="pt-2">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Rasmiy Telegram Kanal
                </div>
                <a
                  href={formatTelegramUrl(telegramChannel)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-500/25 transition-all font-bold text-xs"
                >
                  <TelegramIcon className="w-4 h-4 text-sky-400" />
                  <span>{formatTelegramHandle(telegramChannel)}</span>
                  <ExternalLink className="w-3 h-3 text-sky-400" />
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Leadership & Project Creator */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Rahbariyat & Muallif</h4>
            <div className="space-y-2.5 text-xs text-slate-300">
              <div className="p-3 rounded-xl glass-surface-subtle">
                <div className="text-[11px] text-slate-400 uppercase">Maktab direktori</div>
                <div className="font-bold text-white text-sm mt-0.5">Sheraliyev Axrorbek</div>
              </div>
              <div className="p-3 rounded-xl glass-surface-subtle">
                <div className="text-[11px] text-slate-400 uppercase">Direktor o‘rinbosari</div>
                <div className="font-bold text-white text-sm mt-0.5">Boymatov To‘lqinjon</div>
              </div>
              <div className="p-3 rounded-xl glass-surface-subtle">
                <div className="text-[11px] text-amber-400 uppercase flex items-center gap-1">
                  <User className="w-3 h-3" />
                  <span>Loyiha yaratuvchisi</span>
                </div>
                <div className="font-bold text-amber-300 text-sm mt-0.5">Karimjonov Shuhratjon</div>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            © {new Date().getFullYear()} 43-Umumiy o‘rta ta’lim maktabi. Barcha huquqlar himoyalangan.
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <span>Platforma yaratuvchisi:</span>
            <span className="font-bold text-slate-200">Karimjonov Shuhratjon</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
