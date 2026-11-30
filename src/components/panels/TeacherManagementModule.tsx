import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Plus, Search, Trash2, UserPlus, Users, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { SchoolClass, TeacherClassAssignment, User } from '../../types/index.ts';

interface TeacherManagementModuleProps {
  mode: 'admin' | 'super_admin';
}

export const TeacherManagementModule: React.FC<TeacherManagementModuleProps> = ({ mode }) => {
  const { authFetch } = useAuth();
  const [teachers, setTeachers] = useState<User[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [subject, setSubject] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedClassAssign, setSelectedClassAssign] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const teachersUrl =
        mode === 'super_admin' ? '/api/super-admin/users?role=teacher' : '/api/admin/teachers-users';
      const [tRes, cRes] = await Promise.all([authFetch(teachersUrl), authFetch('/api/classes')]);
      if (tRes.ok) setTeachers(await tRes.json());
      if (cRes.ok) setClasses(await cRes.json());
    } finally {
      setLoading(false);
    }
  }, [authFetch, mode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setToast(null);
    setSaving(true);
    try {
      const url = mode === 'super_admin' ? '/api/super-admin/admins' : '/api/admin/teachers-users';
      const res = await authFetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: username.trim(),
          password,
          role: 'teacher',
          subject: subject.trim() || undefined,
          phone: phone.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast({ type: 'err', text: data.error || 'O‘qituvchi hisobini yaratishda xatolik.' });
        return;
      }
      setFullName('');
      setUsername('');
      setPassword('');
      setSubject('');
      setPhone('');
      setToast({ type: 'ok', text: `Yangi o‘qituvchi hisobi yaratildi: ${data.fullName}` });
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleAssignClass = async (teacherId: string) => {
    const className = selectedClassAssign[teacherId] || classes[0]?.name;
    if (!className) return;
    setToast(null);
    const url =
      mode === 'super_admin' ? '/api/super-admin/teacher-classes' : '/api/admin/teacher-classes';
    const res = await authFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ teacherId, className }),
    });
    const data = await res.json();
    if (!res.ok) {
      setToast({ type: 'err', text: data.error || 'Sinf biriktirishda xatolik.' });
      return;
    }
    setToast({ type: 'ok', text: `${className} sinfi o‘qituvchiga biriktirildi.` });
    await loadData();
  };

  const handleRemoveAssignment = async (assignmentId: string) => {
    const url =
      mode === 'super_admin'
        ? `/api/super-admin/teacher-classes/${assignmentId}`
        : `/api/admin/teacher-classes/${assignmentId}`;
    const res = await authFetch(url, { method: 'DELETE' });
    if (res.ok) {
      await loadData();
    }
  };

  const filtered = teachers.filter((t) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      t.fullName.toLowerCase().includes(q) ||
      t.username.toLowerCase().includes(q) ||
      (t.subject || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
          <Users className="w-6 h-6 text-violet-400" />
          <span>O‘qituvchilar Hisoblari va Sinf Biriktiruvi</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          O‘qituvchilarga Teacher Panel hisobi ochish va Smart Davomat uchun sinflarni biriktirish
        </p>
      </div>

      {toast && (
        <div
          className={`p-3.5 rounded-2xl border text-xs flex items-center gap-2 ${
            toast.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {toast.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Create Teacher Form */}
      <form onSubmit={handleCreateTeacher} className="glass-panel rounded-2xl p-5 space-y-3 text-xs">
        <div className="font-bold text-sm text-white flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-cyan-400" />
          <span>Yangi o‘qituvchi hisobi yaratish</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="F.I.Sh *"
            className="px-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
          />
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Login *"
            className="px-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Parol (6+ belgi) *"
            className="px-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
          />
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Fani (masalan: Informatika)"
            className="px-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
          />
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Yaratilmoqda...' : 'Qo‘shish'}</span>
          </button>
        </div>
      </form>

      {/* Search */}
      <div className="relative text-xs">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="O‘qituvchi ismi, logini yoki fani bo‘yicha qidirish..."
          className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
        />
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Yuklanmoqda...</div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-xs text-slate-400">
          O‘qituvchi hisoblari hozircha mavjud emas. Yuqoridagi forma orqali qo‘shing.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => {
            const assigned: TeacherClassAssignment[] = t.assignedClasses || [];
            const selectedCls = selectedClassAssign[t.id] || classes[0]?.name || '8A';
            return (
              <div key={t.id} className="glass-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-white">{t.fullName}</span>
                    <span className="text-xs font-mono text-cyan-400">@{t.username}</span>
                    {t.subject && (
                      <span className="px-2 py-0.5 rounded-lg bg-violet-500/15 text-violet-300 text-[11px] font-semibold">
                        {t.subject}
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                        t.status === 'suspended'
                          ? 'bg-rose-500/15 text-rose-300'
                          : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {t.status === 'suspended' ? 'Bloklangan' : 'Faol'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-slate-400 flex items-center gap-1 mr-1">
                      <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Biriktirilgan sinflar:</span>
                    </span>
                    {assigned.length === 0 ? (
                      <span className="text-xs text-slate-500">Biriktirilmagan</span>
                    ) : (
                      assigned.map((a) => (
                        <span
                          key={a.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-200 text-xs font-bold"
                        >
                          <span>{a.className}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveAssignment(a.id)}
                            className="text-rose-300 hover:text-rose-200"
                            title="Biriktiruvni olib tashlash"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 text-xs">
                  <select
                    value={selectedCls}
                    onChange={(e) =>
                      setSelectedClassAssign((prev) => ({ ...prev, [t.id]: e.target.value }))
                    }
                    className="px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleAssignClass(t.id)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold whitespace-nowrap"
                  >
                    Sinf biriktirish
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
