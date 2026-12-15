import React, { useState, useEffect } from 'react';
import {
  Building2,
  Target,
  Compass,
  ShieldCheck,
  MapPin,
  Code,
  ExternalLink,
} from 'lucide-react';
import { TelegramIcon } from '../components/TelegramIcon.tsx';
import { formatTelegramUrl, formatTelegramHandle } from '../utils/telegram.ts';

interface SchoolData {
  school: {
    name: string;
    fullName: string;
    address: string;
    creator: string;
    telegramChannel?: string;
  };
  leadership: {
    id: string;
    role: string;
    fullName: string;
    bio?: string;
  }[];
}

export const AboutPage: React.FC = () => {
  const [data, setData] = useState<SchoolData>({
    school: {
      name: '43-maktab',
      fullName: 'Farg‘ona viloyati 43-umumiy o‘rta ta’lim maktabi',
      address: '88GG+522, Katput qishlog‘i, Farg‘ona viloyati, O‘zbekiston',
      creator: 'Karimjonov Shuhratjon',
    },
    leadership: [
      {
        id: 'ldr-1',
        role: 'Maktab direktori',
        fullName: 'Sheraliyev Axrorbek',
        bio: '43-umumiy o‘rta ta’lim maktabi direktori',
      },
      {
        id: 'ldr-2',
        role: 'Direktor o‘rinbosari',
        fullName: 'Boymatov To‘lqinjon',
        bio: 'O‘quv-tarbiyaviy ishlar bo‘yicha direktor o‘rinbosari',
      },
      {
        id: 'ldr-3',
        role: 'Maktab psixologi',
        fullName: 'Abdullayev Anvarjon',
        bio: '43-umumiy o‘rta ta’lim maktabi amaliyotchi psixologi',
      },
    ],
  });

  useEffect(() => {
    fetch('/api/school')
      .then((res) => res.json())
      .then((resData) => {
        if (resData.school) {
          setData(resData);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div className="glass-panel rounded-3xl p-8 sm:p-12">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
            <Building2 className="w-3.5 h-3.5" />
            <span>Maktab haqida rasmiy ma’lumot</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            {data.school.fullName}
          </h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
            Bizning maktabimiz — sifatli ta’lim, mustahkam ma’naviyat va zamonaviy raqamli tafakkur uyg‘unlashgan ilm maskani.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2 text-cyan-300">
              <MapPin className="w-4 h-4 shrink-0 text-cyan-400" />
              <span>{data.school.address}</span>
            </div>

            <a
              href={formatTelegramUrl(data.school.telegramChannel)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-400/30 font-bold transition-all"
            >
              <TelegramIcon className="w-4 h-4 text-sky-400" />
              <span>Rasmiy Telegram: {formatTelegramHandle(data.school.telegramChannel)}</span>
              <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
            </a>
          </div>
        </div>
      </div>

      {/* Rahbariyat */}
      <section className="space-y-6">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-cyan-400 mb-1">Ma’muriyat</div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">Maktab rahbariyati</h2>
          <p className="text-sm text-slate-400">
            43-umumiy o‘rta ta’lim maktabining tasdiqlangan rahbariyati
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {data.leadership.map((leader) => (
            <div key={leader.id} className="glass-card rounded-3xl p-6 space-y-4 flex flex-col justify-between">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-blue-500/15 text-blue-300 border border-blue-500/25 flex items-center justify-center font-extrabold text-lg mb-4">
                  {leader.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                </div>
                <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider block mb-1">
                  {leader.role}
                </span>
                <h4 className="text-lg font-extrabold text-white">{leader.fullName}</h4>
                {leader.bio && <p className="text-xs text-slate-400 mt-2 leading-relaxed">{leader.bio}</p>}
              </div>
            </div>
          ))}

          <div className="glass-card rounded-3xl p-6 border-amber-500/25 space-y-4 flex flex-col justify-between">
            <div>
              <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-300 border border-amber-500/25 flex items-center justify-center font-extrabold text-lg mb-4">
                KS
              </div>
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider block mb-1 flex items-center gap-1">
                <Code className="w-3.5 h-3.5" />
                <span>Loyiha yaratuvchisi</span>
              </span>
              <h4 className="text-lg font-extrabold text-white">{data.school.creator}</h4>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                43-maktab rasmiy web-platformasi va raqamli ta’lim ekotizimi yaratuvchisi.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Missiya va Maqsadlar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card rounded-3xl p-7 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/15 text-blue-400 flex items-center justify-center">
            <Compass className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-extrabold text-white">Maktab missiyasi</h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            Har bir o‘quvchining shaxsiy layoqati va iqtidorini kashf etish, ularga chuqur bilim berish va komil inson sifatida kamol toptirish.
          </p>
        </div>

        <div className="glass-card rounded-3xl p-7 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/15 text-violet-400 flex items-center justify-center">
            <Target className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-extrabold text-white">Asosiy maqsadlar</h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            O‘quvchilarning mustaqil fikrlashi, barcha fanlardan chuqur bilim olishi va zamonaviy ko‘nikmalarini rivojlantirish.
          </p>
        </div>

        <div className="glass-card rounded-3xl p-7 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-extrabold text-white">Qadriyatlarimiz</h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            Adolat, halollik, o‘zaro hurmat, ilmga muhabbat, pedagoglar va ota-onalar o‘rtasidagi doimiy hamkorlik.
          </p>
        </div>
      </div>
    </div>
  );
};
