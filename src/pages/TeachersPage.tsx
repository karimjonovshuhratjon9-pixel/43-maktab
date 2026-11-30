import React, { useState, useEffect } from 'react';
import { Search, Phone, Mail, Users } from 'lucide-react';
import { Teacher } from '../types/index.ts';

const DEFAULT_TEACHER_IMAGE = '/default-teacher.png';

export const TeachersPage: React.FC = () => {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [search, setSearch] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('Hammasi');
  const [loading, setLoading] = useState(true);

  const subjectsList = [
    'Hammasi',
    'Matematika',
    'Fizika',
    'Ona tili',
    'Ingliz tili',
    'Biologiya',
    'Kimyo',
    'Tarix',
    'Jismoniy tarbiya',
    'Informatika',
  ];

  useEffect(() => {
    setLoading(true);
    let url = '/api/teachers';
    const params = new URLSearchParams();
    if (search.trim()) params.append('query', search.trim());
    if (selectedSubject !== 'Hammasi') params.append('subject', selectedSubject);
    if (params.toString()) url += `?${params.toString()}`;

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setTeachers(data);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [search, selectedSubject]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="glass-panel rounded-3xl p-8 sm:p-12 text-white">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-bold bg-blue-500/15 text-cyan-300 border border-blue-400/25">
            <Users className="w-3.5 h-3.5" />
            <span>Pedagogik Kengash</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">Maktab o‘qituvchilari</h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
            43-maktabning oliy toifali, boy amaliy tajribaga ega va fidoyi ustozlari bilan tanishing.
          </p>
        </div>
      </div>

      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="O‘qituvchi ismi yoki fan bo‘yicha qidiruv..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#070D1F]/80 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>

          <div className="text-xs text-slate-400 font-semibold self-end md:self-center">
            Topildi: <span className="text-cyan-400 font-bold tabular-nums">{teachers.length} nafar</span> o‘qituvchi
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {subjectsList.map((sub) => {
            const isSelected = selectedSubject === sub;
            return (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubject(sub)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] border border-white/10'
                }`}
              >
                {sub}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400">
          <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          O‘qituvchilar yuklanmoqda...
        </div>
      ) : teachers.length === 0 ? (
        <div className="glass-card rounded-3xl p-16 text-center text-slate-400">
          Qidiruv bo‘yicha hech qanday o‘qituvchi topilmadi.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {teachers.map((teacher) => (
            <div key={teacher.id} className="glass-card glass-card-hover rounded-3xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-4 mb-4">
                  <img
                    src={teacher.imageUrl || DEFAULT_TEACHER_IMAGE}
                    alt={teacher.fullName}
                    className="w-20 h-20 rounded-2xl object-cover border border-white/15 shrink-0 bg-slate-900"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = DEFAULT_TEACHER_IMAGE;
                    }}
                    loading="lazy"
                  />
                  <div>
                    <h4 className="font-extrabold text-white text-base leading-snug">{teacher.fullName}</h4>
                    <div className="text-xs font-bold text-cyan-400 mt-0.5">{teacher.subject}</div>
                    <div className="text-[11px] text-slate-400 mt-1">{teacher.roleTitle}</div>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed line-clamp-4">{teacher.bio}</p>
              </div>

              <div className="pt-4 mt-4 border-t border-white/10 space-y-2 text-xs text-slate-400">
                <div className="flex items-center justify-between font-semibold">
                  <span>Ish staji:</span>
                  <span className="text-white font-bold tabular-nums">{teacher.experienceYears} yil</span>
                </div>

                {teacher.phone && (
                  <div className="flex items-center gap-2 text-slate-300 pt-1">
                    <Phone className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{teacher.phone}</span>
                  </div>
                )}
                {teacher.email && (
                  <div className="flex items-center gap-2 text-slate-300">
                    <Mail className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{teacher.email}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
