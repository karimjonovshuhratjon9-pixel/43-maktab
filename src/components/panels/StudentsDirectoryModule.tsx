import React, { useCallback, useEffect, useState } from 'react';
import {
  GraduationCap,
  Plus,
  Search,
  Trash2,
  Users,
  KeyRound,
  ShieldCheck,
  Ban,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { SchoolClass, StudentRecord, User } from '../../types/index.ts';

interface StudentsDirectoryModuleProps {
  canManage: boolean;
}

export const StudentsDirectoryModule: React.FC<StudentsDirectoryModuleProps> = ({ canManage }) => {
  const { authFetch } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState<'roster' | 'accounts'>('roster');

  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [selectedClass, setSelectedClass] = useState('Hammasi');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [newName, setNewName] = useState('');
  const [newClass, setNewClass] = useState('8A');
  const [newPhone, setNewPhone] = useState('');
  const [saving, setSaving] = useState(false);

  // Student Login Accounts state (Admin / Super Admin only)
  const [accounts, setAccounts] = useState<User[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [accSearch, setAccSearch] = useState('');
  const [accClassFilter, setAccClassFilter] = useState('Hammasi');
  const [accFullName, setAccFullName] = useState('');
  const [accClassName, setAccClassName] = useState('8A');
  const [accUsername, setAccUsername] = useState('');
  const [accPassword, setAccPassword] = useState('');
  const [accEmail, setAccEmail] = useState('');
  const [accSaving, setAccSaving] = useState(false);
  const [accError, setAccError] = useState<string | null>(null);
  const [accSuccess, setAccSuccess] = useState<string | null>(null);

  const [resetPwdUser, setResetPwdUser] = useState<User | null>(null);
  const [resetPwdValue, setResetPwdValue] = useState('');
  const [resetPwdBusy, setResetPwdBusy] = useState(false);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const clsUrl = canManage ? '/api/classes' : '/api/attendance/classes';
      const clsRes = await authFetch(clsUrl);
      const clsList: SchoolClass[] = clsRes.ok ? await clsRes.json() : [];
      setClasses(clsList);
      if (clsList.length > 0 && newClass === '8A' && !clsList.some((c) => c.name === '8A')) {
        setNewClass(clsList[0].name);
        setAccClassName(clsList[0].name);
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

  const loadAccounts = useCallback(async () => {
    if (!canManage) return;
    setAccountsLoading(true);
    try {
      const res = await authFetch('/api/admin/students-users');
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list)) setAccounts(list);
      }
    } finally {
      setAccountsLoading(false);
    }
  }, [authFetch, canManage]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (canManage && activeSubTab === 'accounts') {
      loadAccounts();
    }
  }, [canManage, activeSubTab, loadAccounts]);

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

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setAccError(null);
    setAccSuccess(null);
    setAccSaving(true);
    try {
      const res = await authFetch('/api/admin/students-users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: accFullName.trim(),
          className: accClassName,
          username: accUsername.trim(),
          password: accPassword,
          email: accEmail.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'O‘quvchi kirish hisobini yaratishda xatolik yuz berdi.');
      }
      setAccSuccess(`"${data.fullName}" (@${data.username}) uchun kirish hisobi yaratildi.`);
      setAccFullName('');
      setAccUsername('');
      setAccPassword('');
      setAccEmail('');
      loadAccounts();
      loadAll();
    } catch (err: any) {
      setAccError(err.message || 'Xatolik yuz berdi.');
    } finally {
      setAccSaving(false);
    }
  };

  const handleToggleAccountStatus = async (acc: User) => {
    const nextStatus = acc.status === 'suspended' ? 'active' : 'suspended';
    const res = await authFetch(`/api/admin/students-users/${acc.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      const updated = await res.json();
      setAccounts((prev) => prev.map((a) => (a.id === acc.id ? updated : a)));
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPwdUser || resetPwdValue.length < 6) return;
    setResetPwdBusy(true);
    setAccError(null);
    try {
      const res = await authFetch(`/api/admin/students-users/${resetPwdUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: resetPwdValue }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Parolni yangilashda xatolik.');
      setAccSuccess(`@${resetPwdUser.username} hisobi uchun yangi parol o‘rnatildi.`);
      setResetPwdUser(null);
      setResetPwdValue('');
    } catch (err: any) {
      setAccError(err.message || 'Xatolik yuz berdi.');
    } finally {
      setResetPwdBusy(false);
    }
  };

  const handleDeleteAccount = async (userId: string) => {
    const res = await authFetch(`/api/admin/students-users/${userId}`, { method: 'DELETE' });
    if (res.ok) {
      setAccounts((prev) => prev.filter((a) => a.id !== userId));
      setConfirmDeleteUserId(null);
      setAccSuccess('O‘quvchi kirish hisobi o‘chirildi.');
    }
  };

  const filteredAccounts = accounts.filter((a) => {
    if (accClassFilter !== 'Hammasi' && (a.className || '') !== accClassFilter) return false;
    const q = accSearch.trim().toLowerCase();
    if (
      q &&
      !a.fullName.toLowerCase().includes(q) &&
      !a.username.toLowerCase().includes(q) &&
      !(a.className || '').toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-cyan-400" />
            <span>O‘quvchilar boshqaruvi</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {canManage
              ? 'Sinflar kontingenti va o‘quvchilar uchun tizimga kirish hisoblarini boshqarish'
              : 'Sizga biriktirilgan sinflar o‘quvchilari ro‘yxati'}
          </p>
        </div>

        <div className="glass-surface-subtle px-4 py-2 rounded-xl text-xs text-slate-300 flex items-center gap-2 self-start sm:self-auto">
          <Users className="w-4 h-4 text-cyan-400" />
          <span>
            {activeSubTab === 'accounts' ? 'Kirish hisoblari:' : 'Jami ko‘rsatilmoqda:'}{' '}
            <strong className="text-white">
              {activeSubTab === 'accounts' ? filteredAccounts.length : students.length}
            </strong>
          </span>
        </div>
      </div>

      {canManage && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveSubTab('roster')}
            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors ${
              activeSubTab === 'roster'
                ? 'bg-blue-600 text-white'
                : 'glass-surface-subtle text-slate-300 hover:text-white'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Sinf ro‘yxati (Kontingent)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('accounts')}
            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors ${
              activeSubTab === 'accounts'
                ? 'bg-blue-600 text-white'
                : 'glass-surface-subtle text-slate-300 hover:text-white'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>O‘quvchi kirish hisoblari (Login / Parol)</span>
          </button>
        </div>
      )}

      {activeSubTab === 'roster' ? (
        <>
          {canManage && (
            <form
              onSubmit={handleAddStudent}
              className="glass-panel rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
            >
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
                  <option key={c.id} value={c.name}>
                    {c.name} sinfi
                  </option>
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
                <option key={c.id} value={c.name}>
                  {c.name} sinfi
                </option>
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
        </>
      ) : (
        <div className="space-y-5">
          {/* Admin-only Student Account Creation Form */}
          <form onSubmit={handleCreateAccount} className="glass-panel rounded-2xl p-5 space-y-4 text-xs">
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  <span>O‘quvchi uchun tizim kirish hisobi yaratish</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Ommaviy ro‘yxatdan o‘tish o‘chirilgan. O‘quvchilarga login va parol faqat Admin tomonidan yaratiladi.
                </p>
              </div>
            </div>

            {accError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300">
                {accError}
              </div>
            )}
            {accSuccess && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{accSuccess}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input
                type="text"
                required
                value={accFullName}
                onChange={(e) => setAccFullName(e.target.value)}
                placeholder="F.I.Sh *"
                className="px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white placeholder-slate-500"
              />
              <select
                value={accClassName}
                onChange={(e) => setAccClassName(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name} sinfi
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                minLength={3}
                value={accUsername}
                onChange={(e) => setAccUsername(e.target.value)}
                placeholder="Login (masalan: ali_9a) *"
                className="px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white placeholder-slate-500"
              />
              <input
                type="password"
                required
                minLength={6}
                value={accPassword}
                onChange={(e) => setAccPassword(e.target.value)}
                placeholder="Parol (6+ belgi) *"
                className="px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white placeholder-slate-500"
              />
              <input
                type="email"
                value={accEmail}
                onChange={(e) => setAccEmail(e.target.value)}
                placeholder="Email (ixtiyoriy)"
                className="px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white placeholder-slate-500"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={accSaving}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold inline-flex items-center gap-2 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{accSaving ? 'Yaratilmoqda...' : 'Hisob yaratish'}</span>
              </button>
            </div>
          </form>

          {/* Search & Class Filter for Accounts */}
          <div className="flex flex-col sm:flex-row gap-3 text-xs">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={accSearch}
                onChange={(e) => setAccSearch(e.target.value)}
                placeholder="Ism, login yoki sinf bo‘yicha qidirish..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
              />
            </div>
            <select
              value={accClassFilter}
              onChange={(e) => setAccClassFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white sm:w-48"
            >
              <option value="Hammasi">Barcha sinflar</option>
              {classes.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name} sinfi
                </option>
              ))}
            </select>
          </div>

          {accountsLoading ? (
            <div className="py-12 text-center text-xs text-slate-400">Yuklanmoqda...</div>
          ) : filteredAccounts.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 text-center text-xs text-slate-400">
              Hozircha yaratilgan o‘quvchi kirish hisoblari topilmadi.
            </div>
          ) : (
            <div className="glass-card rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider">
                      <th className="py-3 px-4">F.I.Sh</th>
                      <th className="py-3 px-4">Login</th>
                      <th className="py-3 px-4">Sinf</th>
                      <th className="py-3 px-4">Holat</th>
                      <th className="py-3 px-4 text-right">Boshqaruv</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-slate-200">
                    {filteredAccounts.map((acc) => (
                      <tr key={acc.id} className="hover:bg-white/[0.03]">
                        <td className="py-3 px-4 font-bold text-white">{acc.fullName}</td>
                        <td className="py-3 px-4 font-mono text-cyan-300">@{acc.username}</td>
                        <td className="py-3 px-4 font-semibold text-slate-200">
                          {acc.className || '—'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                              acc.status === 'suspended'
                                ? 'bg-rose-500/15 text-rose-300'
                                : 'bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {acc.status === 'suspended' ? 'Bloklangan' : 'Faol'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleAccountStatus(acc)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 ${
                                acc.status === 'suspended'
                                  ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300'
                                  : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300'
                              }`}
                              title={acc.status === 'suspended' ? 'Faollashtirish' : 'Bloklash'}
                            >
                              <Ban className="w-3 h-3" />
                              <span className="hidden sm:inline">
                                {acc.status === 'suspended' ? 'Ochish' : 'Bloklash'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResetPwdUser(acc);
                                setResetPwdValue('');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 text-[11px] font-semibold inline-flex items-center gap-1"
                              title="Parolni tiklash"
                            >
                              <KeyRound className="w-3 h-3" />
                              <span className="hidden sm:inline">Parol</span>
                            </button>
                            {confirmDeleteUserId === acc.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAccount(acc.id)}
                                  className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                                >
                                  Tasdiqlash
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteUserId(null)}
                                  className="p-1 rounded-lg bg-white/10 text-slate-300"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUserId(acc.id)}
                                className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                                title="Hisobni o‘chirish"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Reset Password Modal */}
          {resetPwdUser && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
              <div
                className="fixed inset-0 bg-[#040814]/80 backdrop-blur-md"
                onClick={() => setResetPwdUser(null)}
              />
              <form
                onSubmit={handleResetPasswordSubmit}
                className="relative max-w-sm w-full glass-panel rounded-3xl p-6 z-10 space-y-4 my-auto text-xs"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-white">Parolni yangilash</h3>
                    <div className="text-slate-400">
                      {resetPwdUser.fullName} (@{resetPwdUser.username})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setResetPwdUser(null)}
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Yangi parol (kamida 6 belgi)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={resetPwdValue}
                    onChange={(e) => setResetPwdValue(e.target.value)}
                    placeholder="Yangi parol..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setResetPwdUser(null)}
                    className="px-4 py-2 rounded-xl bg-white/[0.06] text-slate-200 font-semibold"
                  >
                    Bekor qilish
                  </button>
                  <button
                    type="submit"
                    disabled={resetPwdBusy || resetPwdValue.length < 6}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold disabled:opacity-50"
                  >
                    {resetPwdBusy ? 'Saqlanmoqda...' : 'Saqlash'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
