import React, { useEffect, useState } from 'react';
import { ClipboardCheck, GraduationCap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { SchoolClass } from '../../types/index.ts';
import { StudentsDirectoryModule } from '../../components/panels/StudentsDirectoryModule.tsx';
import { TeacherTab } from './TeacherLayout.tsx';

interface TeacherClassesPageProps {
  setTab: (tab: TeacherTab) => void;
}

export const TeacherClassesPage: React.FC<TeacherClassesPageProps> = ({ setTab }) => {
  const { authFetch } = useAuth();
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authFetch('/api/attendance/classes')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => Array.isArray(data) && setClasses(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [authFetch]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-cyan-400" />
            <span>Mening sinflarim va o‘quvchilarim</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Sizga biriktirilgan sinflar va ularning o‘quvchilar ro‘yxati
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTab('attendance')}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 self-start"
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Davomat belgilashga o‘tish</span>
        </button>
      </div>

      {loading ? (
        <div className="py-10 text-center text-xs text-slate-400">Yuklanmoqda...</div>
      ) : classes.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-amber-200 border border-amber-500/20">
          Sizga hali birorta sinf biriktirilmagan.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {classes.map((cls) => (
            <div key={cls.id} className="glass-card rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-lg font-extrabold text-white">{cls.name}</span>
                <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/25 text-cyan-300 text-[11px] font-bold">
                  {cls.shift}
                </span>
              </div>
              <div className="text-xs text-slate-400">
                Xona: {cls.room || '—'} · Sinf rahbari: {cls.classTeacher || '—'}
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setTab('attendance')}
                  className="text-xs font-bold text-emerald-400 hover:text-emerald-300"
                >
                  Ushbu sinf davomatini belgilash →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <StudentsDirectoryModule canManage={false} />
    </div>
  );
};
