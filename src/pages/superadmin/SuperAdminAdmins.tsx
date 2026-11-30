import React, { useCallback, useEffect, useState } from 'react';
import {
  Crown,
  Search,
  UserPlus,
  ShieldCheck,
  ShieldOff,
  CheckCircle2,
  AlertCircle,
  Ban,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { User, UserRole, UserStatus } from '../../types/index.ts';

export const SuperAdminAdmins: React.FC = () => {
  const { authFetch, user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [roleFilter, setRoleFilter] = useState('Hammasi');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'teacher'>('admin');
  const [subject, setSubject] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter !== 'Hammasi') params.set('role', roleFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await authFetch(`/api/super-admin/users?${params.toString()}`);
      if (res.ok) setUsers(await res.json());
    } finally {
      setLoading(false);
    }
  }, [authFetch, roleFilter, search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const res = await authFetch('/api/super-admin/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: username.trim(),
          password,
          role: newRole,
          subject: subject.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast({ type: 'err', text: data.error || 'Hisob yaratishda xatolik.' });
        return;
      }
      setFullName('');
      setUsername('');
      setPassword('');
      setSubject('');
      setToast({
        type: 'ok',
        text: `Yangi ${newRole === 'admin' ? 'Admin' : 'O‘qituvchi'} yaratildi: ${data.fullName}`,
      });
      loadUsers();
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (userId: string, nextRole: UserRole) => {
    setToast(null);
    const res = await authFetch(`/api/super-admin/users/${userId}/role`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: nextRole }),
    });
    const data = await res.json();
    if (!res.ok) {
      setToast({ type: 'err', text: data.error || 'Rolni o‘zgartirishda xatolik.' });
      return;
    }
    setToast({ type: 'ok', text: `@${data.username} roli "${data.role}" ga o‘zgartirildi.` });
    loadUsers();
  };

  const handleStatusToggle = async (target: User) => {
    const nextStatus: UserStatus = target.status === 'suspended' ? 'active' : 'suspended';
    setToast(null);
    const res = await authFetch(`/api/super-admin/users/${target.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      setToast({ type: 'err', text: data.error || 'Statusni yangilashda xatolik.' });
      return;
    }
    setToast({
      type: 'ok',
      text: `@${data.username} holati "${nextStatus === 'suspended' ? 'Bloklangan' : 'Faol'}" ga o‘zgartirildi.`,
    });
    loadUsers();
  };

  const handleRevokeAdmin = async (target: User) => {
    setToast(null);
    const res = await authFetch(`/api/super-admin/admins/${target.id}?fallback=teacher`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) {
      setToast({ type: 'err', text: data.error || 'Admin rolini bekor qilishda xatolik.' });
      return;
    }
    setToast({ type: 'ok', text: `@${target.username} admin vakolati bekor qilindi.` });
    loadUsers();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
          <Crown className="w-6 h-6 text-amber-400" />
          <span>Adminlar va Rollar Boshqaruvi</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Admin qo‘shish, admin rolini bekor qilish, rollarni boshqarish va foydalanuvchi holatini faollashtirish/bloklash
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

      {/* Create Admin or Teacher */}
      <form onSubmit={handleCreateUser} className="glass-panel rounded-2xl p-5 space-y-3 text-xs">
        <div className="font-bold text-sm text-white flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-amber-400" />
          <span>Yangi Admin yoki O‘qituvchi tayinlash</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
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
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as 'admin' | 'teacher')}
            className="px-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
          >
            <option value="admin">Admin (Rahbariyat)</option>
            <option value="teacher">O‘qituvchi (Teacher)</option>
          </select>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Lavozim / Fan"
            className="px-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
          />
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-extrabold"
          >
            {saving ? 'Saqlanmoqda...' : 'Qo‘shish'}
          </button>
        </div>
      </form>

      {/* Search & Role Filter */}
      <div className="flex flex-col sm:flex-row gap-3 text-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ism, login yoki fan bo‘yicha qidirish..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white sm:w-52"
        >
          <option value="Hammasi">Barcha rollar</option>
          <option value="super_admin">Super Admin</option>
          <option value="admin">Admin</option>
          <option value="teacher">O‘qituvchi</option>
          <option value="student">O‘quvchi</option>
        </select>
      </div>

      {/* Users Table */}
      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Yuklanmoqda...</div>
      ) : (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Foydalanuvchi</th>
                  <th className="py-3 px-4">Rol</th>
                  <th className="py-3 px-4">Holat</th>
                  <th className="py-3 px-4 text-right">Boshqaruv amallari</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  const isTargetSuper = u.role === 'super_admin';
                  return (
                    <tr key={u.id} className="hover:bg-white/[0.03]">
                      <td className="py-3 px-4">
                        <div className="font-bold text-white">{u.fullName}</div>
                        <div className="text-[11px] font-mono text-slate-400">
                          @{u.username} {u.subject ? `· ${u.subject}` : u.className ? `· ${u.className}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {isTargetSuper ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-bold border border-amber-500/35">
                            <Crown className="w-3.5 h-3.5" />
                            <span>super_admin</span>
                          </span>
                        ) : (
                          <select
                            value={u.role}
                            disabled={isSelf}
                            onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#080F24] border border-white/10 text-white text-xs"
                          >
                            <option value="admin">admin</option>
                            <option value="teacher">teacher</option>
                            <option value="student">student</option>
                          </select>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold ${
                            u.status === 'suspended'
                              ? 'bg-rose-500/15 text-rose-300'
                              : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {u.status === 'suspended' ? 'Bloklangan' : 'Faol'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {isSelf || isTargetSuper ? (
                          <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                            <span>Himoyalangan</span>
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            {u.role === 'admin' && (
                              <button
                                type="button"
                                onClick={() => handleRevokeAdmin(u)}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-bold inline-flex items-center gap-1"
                                title="Admin vakolatini bekor qilish"
                              >
                                <ShieldOff className="w-3.5 h-3.5" />
                                <span>Adminni bekor qilish</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleStatusToggle(u)}
                              className={`px-2.5 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 ${
                                u.status === 'suspended'
                                  ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300'
                                  : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300'
                              }`}
                            >
                              {u.status === 'suspended' ? (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>Faollashtirish</span>
                                </>
                              ) : (
                                <>
                                  <Ban className="w-3.5 h-3.5" />
                                  <span>Bloklash</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
