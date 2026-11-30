import React, { useEffect, useState } from 'react';
import { User as UserIcon, Lock, Save, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useDemo } from '../../context/DemoContext.tsx';

export const ProfilePage: React.FC<{ openLoginModal: () => void }> = ({ openLoginModal }) => {
  const { user, isAuthenticated, updateProfile, authFetch } = useAuth();
  const { isDemoMode, demoUser, demoEvents, demoReports, demoVoice } = useDemo();

  const activeUser = isDemoMode ? demoUser : user;

  const [fullName, setFullName] = useState(activeUser?.fullName || '');
  const [className, setClassName] = useState(activeUser?.className || '');
  const [email, setEmail] = useState(activeUser?.email || '');
  const [bio, setBio] = useState(activeUser?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<string | null>(null);
  const [pwdErr, setPwdErr] = useState<string | null>(null);

  const [summary, setSummary] = useState({ reports: 0, events: 0, proposals: 0 });

  useEffect(() => {
    setFullName(activeUser?.fullName || '');
    setClassName(activeUser?.className || '');
    setEmail(activeUser?.email || '');
    setBio(activeUser?.bio || '');
  }, [activeUser?.id]);

  useEffect(() => {
    if (isDemoMode) {
      setSummary({
        reports: demoReports.length,
        events: demoEvents.filter((e) => e.isRegistered).length,
        proposals: demoVoice.length,
      });
      return;
    }
    if (!isAuthenticated) return;
    Promise.all([
      authFetch('/api/reports').then((r) => (r.ok ? r.json() : [])),
      authFetch('/api/events').then((r) => (r.ok ? r.json() : [])),
      authFetch('/api/voice').then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([reps, evts, voice]) => {
        setSummary({
          reports: Array.isArray(reps) ? reps.length : 0,
          events: Array.isArray(evts) ? evts.filter((e: any) => e.isRegistered).length : 0,
          proposals: Array.isArray(voice) ? voice.filter((v: any) => v.userId === user?.id).length : 0,
        });
      })
      .catch(() => {});
  }, [isAuthenticated, isDemoMode, user?.id]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemoMode) return;
    setSavingProfile(true);
    setProfileMsg(null);
    setProfileErr(null);
    try {
      await updateProfile({ fullName, className, email, bio });
      setProfileMsg('Profil ma’lumotlari saqlandi.');
    } catch (err: any) {
      setProfileErr(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemoMode) return;
    setSavingPwd(true);
    setPwdMsg(null);
    setPwdErr(null);
    try {
      const res = await authFetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Parolni yangilashda xatolik');
      setPwdMsg('Parol muvaffaqiyatli yangilandi.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      setPwdErr(err.message);
    } finally {
      setSavingPwd(false);
    }
  };

  if (!isAuthenticated && !isDemoMode) {
    return (
      <div className="glass-panel rounded-3xl p-8 text-center max-w-lg mx-auto space-y-4 my-8">
        <UserIcon className="w-10 h-10 text-cyan-400 mx-auto" />
        <h1 className="text-xl font-extrabold text-white">Shaxsiy profil</h1>
        <p className="text-sm text-slate-300">
          Profil sozlamalari, murojaatlar tarixi va tadbirlar ro‘yxatini ko‘rish uchun tizimga kiring.
        </p>
        <button
          type="button"
          onClick={openLoginModal}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white"
        >
          Tizimga kirish
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="text-xs font-mono uppercase tracking-widest text-cyan-400">
          FOYDALANUVCHI PROFILI VA SOZLAMALARI
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2.5">
          <UserIcon className="w-7 h-7 text-cyan-400" />
          <span>{activeUser?.fullName}</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          @{activeUser?.username} ·{' '}
          {activeUser?.role === 'super_admin'
            ? 'Super Administrator'
            : activeUser?.role === 'admin'
            ? 'Administrator'
            : activeUser?.role === 'teacher'
            ? `O‘qituvchi${activeUser?.subject ? ` (${activeUser.subject})` : ''}`
            : `O‘quvchi${activeUser?.className ? ` (${activeUser.className})` : ''}`}
        </p>
      </div>

      {/* Activity Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Smart Reportlar</div>
          <div className="text-2xl font-extrabold text-white tabular-nums mt-1">{summary.reports}</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Yozilgan tadbirlar</div>
          <div className="text-2xl font-extrabold text-white tabular-nums mt-1">{summary.events}</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400">Student Voice</div>
          <div className="text-2xl font-extrabold text-white tabular-nums mt-1">{summary.proposals}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Edit Profile */}
        <form onSubmit={handleSaveProfile} className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4 text-xs">
          <h2 className="text-base font-bold text-white">Shaxsiy ma’lumotlarni tahrirlash</h2>
          {profileMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{profileMsg}</span>
            </div>
          )}
          {profileErr && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{profileErr}</span>
            </div>
          )}

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Ism va familiya</label>
            <input
              type="text"
              required
              disabled={isDemoMode}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white disabled:opacity-50"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Sinf</label>
              <input
                type="text"
                disabled={isDemoMode}
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Email</label>
              <input
                type="email"
                disabled={isDemoMode}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Qisqacha ma’lumot</label>
            <textarea
              rows={3}
              disabled={isDemoMode}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white disabled:opacity-50"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile || isDemoMode}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isDemoMode ? 'Demo rejimda tahrirlanmaydi' : savingProfile ? 'Saqlanmoqda...' : 'Saqlash'}</span>
          </button>
        </form>

        {/* Change Password */}
        <form onSubmit={handleChangePassword} className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4 text-xs">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-cyan-400" />
            <span>Parolni o‘zgartirish</span>
          </h2>
          {pwdMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
              {pwdMsg}
            </div>
          )}
          {pwdErr && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300">
              {pwdErr}
            </div>
          )}

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Joriy parol</label>
            <input
              type="password"
              required
              disabled={isDemoMode}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Yangi parol (kamida 6 belgi)</label>
            <input
              type="password"
              required
              minLength={6}
              disabled={isDemoMode}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white disabled:opacity-50"
            />
          </div>

          <button
            type="submit"
            disabled={savingPwd || isDemoMode}
            className="w-full py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-white font-bold disabled:opacity-50"
          >
            {savingPwd ? 'Yangilanmoqda...' : 'Parolni yangilash'}
          </button>
        </form>
      </div>
    </div>
  );
};
