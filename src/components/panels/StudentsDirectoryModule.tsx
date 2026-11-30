import React, { useCallback, useEffect, useState } from 'react';
import { GraduationCap, Plus, Search, Trash2, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { SchoolClass, StudentRecord } from '../../types/index.ts';

interface StudentsDirectoryModuleProps {
  canManage: boolean;
}

export const StudentsDirectoryModule: React.FC<StudentsDirectoryModuleProps> = ({ canManage }) => {
  const { authFetch } = useAuth();
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [selectedClass, setSelectedClass] = useState('Hammasi');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [newName, setNewName] = useState('');
  const [newClass, setNewClass] = useState('8A');
  const [newPhone, setNewPhone] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const clsUrl = canManage ? '/api/classes' : '/api/attendance/classes';
      const clsRes = await authFetch(clsUrl);
      const clsList: SchoolClass[] = clsRes.ok ? await clsRes.json() : [];
      setClasses(clsList);
      if (clsList.length > 0 && newClass === '8A' && !clsList.some((c) => c.name === '8A')) {
        setNewClass(clsList[0].name);
      }

      if (canManage) {
        const params = new URLSearchParams();
        if (selectedClass !== 'Hammasi') params.set('className', selectedClass);
        if (search.trim()) params.set('search', search.trim());
        const res = await authFetch(`/api/admin/students?${params.toString()}`);
        if (res.ok) setStudents(await res.json());
      } else {
        const targetClasses =
          selectedClass !== 'Hammasi' ? [selectedClass] : clsList.map((c) => c.name);
        const allResults = await Promise.all(
          targetClasses.map((cn) =>
            authFetch(`/api/attendance/students?className=${encodeURIComponent(cn)}`).then((r) =>
              r.ok ? r.json() : []
            )
          )
        );
        let merged = allResults.flat() as StudentRecord[];
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          merged = merged.filter((s) => s.fullName.toLowerCase().includes(q));
        }
        setStudents(merged);
      }
    } finally {
      setLoading(false);
    }
  }, [authFetch, canManage, selectedClass, search, newClass]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || newName.trim().length < 3) return;
    setSaving(true);
    try {
      const res = await authFetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: newName.trim(),
          className: newClass,
          parentPhone: newPhone.trim() || undefined,
        }),
      });
      if (res.ok) {
        setNewName('');
        setNewPhone('');
        loadAll();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!canManage) return;
    const res = await authFetch(`/api/admin/students/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setStudents((prev) => prev.filter((s) => s.id !== id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-cyan-400" />
            <span>O‘quvchilar Kontingenti</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {canManage
              ? 'Sinflar kesimida o‘quvchilar ro‘yxatini ko‘rish va boshqarish'
              : 'Sizga biriktirilgan sinflar o‘quvchilari ro‘yxati'}
          </p>
        </div>

        <div className="glass-surface-subtle px-4 py-2 rounded-xl text-xs text-slate-300 flex items-center gap-2">
          <Users className="w-4 h-4 text-cyan-400" />
          <span>Jami ko‘rsatilmoqda: <strong className="text-white">{students.length}</strong></span>
        </div>
      </div>

      {canManage && (
        <form onSubmit={handleAddStudent} className="glass-panel rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Yangi o‘quvchi F.I.Sh..."
            className="px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white placeholder-slate-500"
          />
          <select
            value={newClass}
            onChange={(e) => setNewClass(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.name}>{c.name} sinfi</option>
            ))}
          </select>
          <input
            type="text"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder="Ota-ona telefoni (ixtiyoriy)"
            className="px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white placeholder-slate-500"
          />
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Qo‘shilmoqda...' : 'O‘quvchi qo‘shish'}</span>
          </button>
        </form>
      )}

      <div className="flex flex-col sm:flex-row gap-3 text-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ism yoki kod bo‘yicha qidirish..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
          />
        </div>
        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white sm:w-48"
        >
          <option value="Hammasi">Barcha sinflar</option>
          {classes.map((c) => (
            <option key={c.id} value={c.name}>{c.name} sinfi</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Yuklanmoqda...</div>
      ) : students.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-xs text-slate-400">
          O‘quvchilar topilmadi.
        </div>
      ) : (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">F.I.Sh</th>
                  <th className="py-3 px-4">Sinf</th>
                  <th className="py-3 px-4">O‘quvchi kodi</th>
                  <th className="py-3 px-4">Holat</th>
                  {canManage && <th className="py-3 px-4 text-right">Amal</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {students.slice(0, 100).map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 px-4 font-bold text-white">{s.fullName}</td>
                    <td className="py-3 px-4 text-cyan-300 font-semibold">{s.className}</td>
                    <td className="py-3 px-4 font-mono text-slate-400">{s.studentCode || '—'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 text-[11px]">
                        Faol
                      </span>
                    </td>
                    {canManage && (
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(s.id)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                          title="O‘chirish"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
