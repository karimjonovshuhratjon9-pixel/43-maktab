import React, { useEffect, useState } from 'react';
import {
  GraduationCap,
  ShieldCheck,
  UserPlus,
  Eye,
  EyeOff,
  Lock,
  User as UserIcon,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Calendar,
  ArrowRight,
  ArrowLeft,
  Crown,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useDemo } from '../context/DemoContext.tsx';
import { UserRole } from '../types/index.ts';

type AuthMode = 'select' | 'student-login' | 'student-register' | 'staff-login' | 'super-bootstrap';

const CLASS_LIST = [
  '1A', '1B', '1D', '2A', '2B', '2D', '3A', '3B', '4A', '4B',
  '5A', '5B', '6A', '6B', '7A', '7B', '8A', '8B', '9A', '9B', '10A', '10B', '11A',
];

interface AuthCardProps {
  onSuccess: (role: UserRole, targetClass?: string) => void;
  onDemoEnter: () => void;
  onClose?: () => void;
}

export const AuthCard: React.FC<AuthCardProps> = ({ onSuccess, onDemoEnter, onClose }) => {
  const { login, register, bootstrapSuperAdmin } = useAuth();
  const { enterDemoMode, exitDemoMode } = useDemo();

  const [mode, setMode] = useState<AuthMode>('select');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [className, setClassName] = useState('10A');
  const [email, setEmail] = useState('');
  const [bootstrapSecret, setBootstrapSecret] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [quickClass, setQuickClass] = useState('8A');

  const [bootstrapAvailable, setBootstrapAvailable] = useState(false);
  const [bootstrapSecretRequired, setBootstrapSecretRequired] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/bootstrap-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setBootstrapAvailable(!data.bootstrapped);
          setBootstrapSecretRequired(Boolean(data.secretRequired));
        }
      })
      .catch(() => {});
  }, []);

  const resetForm = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setUsername('');
    setPassword('');
    setBootstrapSecret('');
    setShowPassword(false);
  };

  const handleLoginSubmit = async (e: React.FormEvent, roleScope: 'student' | 'staff') => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Login va parol kiritilishi shart.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      exitDemoMode();
      const user = await login(username.trim(), password, roleScope, rememberMe);
      onSuccess(user.role);
      onClose?.();
    } catch (err: any) {
      setError(err.message || "Kirishda xatolik yuz berdi. Ma'lumotlarni tekshiring.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setError("Ism va familiya kamida 2 belgidan iborat bo'lishi kerak.");
      return;
    }
    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username.trim())) {
      setError("Login 3–32 ta lotin harfi, raqam yoki _ . - dan iborat bo'lishi kerak.");
      return;
    }
    if (password.length < 6) {
      setError("Parol kamida 6 ta belgidan iborat bo'lishi kerak.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      exitDemoMode();
      const user = await register({
        username: username.trim(),
        password,
        fullName: fullName.trim(),
        className,
        email: email.trim() || undefined,
      });
      onSuccess(user.role);
      onClose?.();
    } catch (err: any) {
      setError(err.message || "Ro'yxatdan o'tishda xatolik yuz berdi.");
    } finally {
      setLoading(false);
    }
  };

  const handleBootstrapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 3 || !username.trim() || password.length < 8) {
      setError('Ism-familiya (3+ belgi), login va kamida 8 belgili parol kiritilishi shart.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      exitDemoMode();
      const user = await bootstrapSuperAdmin({
        username: username.trim(),
        password,
        fullName: fullName.trim(),
        bootstrapSecret: bootstrapSecret.trim() || undefined,
      });
      setBootstrapAvailable(false);
      onSuccess(user.role);
      onClose?.();
    } catch (err: any) {
      setError(err.message || 'Super Admin faollashtirishda xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  };

  const handleEnterDemo = () => {
    enterDemoMode();
    onDemoEnter();
    onClose?.();
  };

  return (
    <div className="glass-panel rounded-3xl p-6 sm:p-8 text-white w-full">
      {mode !== 'select' && (
        <button
          type="button"
          onClick={() => resetForm('select')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white mb-5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Orqaga qaytish</span>
        </button>
      )}

      {mode === 'select' && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              Ekotizimga kirish
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              O‘quvchi, o‘qituvchi, maktab rahbariyati yoki Demo rejim sifatida davom eting.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => resetForm('student-login')}
              className="group p-5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 hover:border-cyan-400/40 text-left transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-11 h-11 rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-500/25 flex items-center justify-center mb-3.5">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div className="text-base font-bold text-white">O‘quvchi kirishi</div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  43 AI Assistant, Smart Report, tadbirlar va Student Voice moduli.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-cyan-300">
                <span>Hisobga kirish</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => resetForm('staff-login')}
              className="group p-5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 hover:border-violet-400/40 text-left transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-11 h-11 rounded-xl bg-violet-500/15 text-violet-300 border border-violet-500/25 flex items-center justify-center mb-3.5">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="text-base font-bold text-white">O‘qituvchi / Rahbariyat</div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Teacher Panel (Smart Davomat), Admin Panel va Super Admin boshqaruvi.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-violet-300">
                <span>Xodim sifatida kirish</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => resetForm('student-register')}
              className="py-3 px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-bold text-slate-200 flex items-center justify-center gap-2 transition-all"
            >
              <UserPlus className="w-4 h-4 text-emerald-400" />
              <span>Yangi o‘quvchi ro‘yxatdan o‘tishi</span>
            </button>

            <button
              type="button"
              onClick={handleEnterDemo}
              className="py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-xs font-bold text-white shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>Demo Rejim (Musobaqa)</span>
            </button>
          </div>

          {bootstrapAvailable && (
            <button
              type="button"
              onClick={() => resetForm('super-bootstrap')}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-center gap-2 transition-all"
            >
              <Crown className="w-4 h-4" />
              <span>Super Admin birinchi marta faollashtirish (Bootstrap)</span>
            </button>
          )}

          {/* Quick public schedule access */}
          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Tezkor dars jadvali (kirishsiz):</span>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={quickClass}
                onChange={(e) => setQuickClass(e.target.value)}
                aria-label="Sinfni tanlang"
                className="bg-[#080F24] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                {CLASS_LIST.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  onSuccess('student', quickClass);
                  onClose?.();
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold transition-colors"
              >
                Ko‘rish
              </button>
            </div>
          </div>
        </div>
      )}

      {(mode === 'student-login' || mode === 'staff-login') && (
        <form
          onSubmit={(e) => handleLoginSubmit(e, mode === 'staff-login' ? 'staff' : 'student')}
          className="space-y-4"
        >
          <div className="flex items-center gap-3 mb-2">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                mode === 'staff-login'
                  ? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
                  : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
              }`}
            >
              {mode === 'staff-login' ? <ShieldCheck className="w-5 h-5" /> : <GraduationCap className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-white">
                {mode === 'staff-login' ? 'O‘qituvchi va Ma’muriyat kirishi' : 'O‘quvchi kirishi'}
              </h3>
              <p className="text-xs text-slate-400">
                {mode === 'staff-login'
                  ? 'Tizim rolingizga mos panelga (Super Admin / Admin / Teacher) yo‘naltiradi'
                  : 'Shaxsiy login va parolingiz bilan tizimga kiring'}
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Foydalanuvchi nomi (Login)
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Loginni kiriting"
                className="w-full pl-10 pr-4 py-2.5 bg-[#080F24]/90 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Parol</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Parolni kiriting"
                className="w-full pl-10 pr-10 py-2.5 bg-[#080F24]/90 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-white/20 bg-[#080F24] text-blue-500 focus:ring-blue-500"
              />
              <span>Meni eslab qolish (7 kun)</span>
            </label>
            {mode === 'student-login' && (
              <button
                type="button"
                onClick={() => resetForm('student-register')}
                className="text-cyan-400 hover:text-cyan-300 font-semibold"
              >
                Ro‘yxatdan o‘tish
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Tizimga kirish</span>
              </>
            )}
          </button>
        </form>
      )}

      {mode === 'super-bootstrap' && (
        <form onSubmit={handleBootstrapSubmit} className="space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center justify-center">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-white">Super Admin Bootstrap</h3>
              <p className="text-xs text-slate-400">
                Bir martalik xavfsiz faollashtirish. Yakunlangach bu oyna avtomatik yopiladi.
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">To‘liq ism-familiya *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Masalan: Karimjonov Shuhratjon"
              className="w-full px-3.5 py-2.5 bg-[#080F24]/90 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Super Admin logini *</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="super_admin"
              className="w-full px-3.5 py-2.5 bg-[#080F24]/90 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Parol (kamida 8 belgi) *</label>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Kuchli parol kiriting"
              className="w-full px-3.5 py-2.5 bg-[#080F24]/90 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {bootstrapSecretRequired && (
            <div>
              <label className="block text-xs font-semibold text-amber-300 mb-1 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" />
                <span>Bootstrap maxfiy kaliti (SUPER_ADMIN_BOOTSTRAP_SECRET) *</span>
              </label>
              <input
                type="password"
                required
                value={bootstrapSecret}
                onChange={(e) => setBootstrapSecret(e.target.value)}
                placeholder="Server env dagi bootstrap kalitni kiriting"
                className="w-full px-3.5 py-2.5 bg-[#080F24]/90 border border-amber-500/30 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? 'Faollashtirilmoqda...' : 'Super Adminni faollashtirish'}
          </button>
        </form>
      )}

      {mode === 'student-register' && (
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-white">O‘quvchi ro‘yxatdan o‘tishi</h3>
              <p className="text-xs text-slate-400">Raqamli ekotizim xizmatlari uchun shaxsiy hisob yarating</p>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Ism va familiya *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Masalan: Azizbek Aliyev"
                className="w-full px-3.5 py-2.5 bg-[#080F24]/90 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Sinfingiz</label>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#080F24]/90 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {CLASS_LIST.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Login *</label>
              <input
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="azizbek_10a"
                className="w-full px-3.5 py-2.5 bg-[#080F24]/90 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Email (ixtiyoriy)</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@maktab.uz"
                className="w-full px-3.5 py-2.5 bg-[#080F24]/90 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Parol (kamida 6 belgi) *</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Yangi parol o‘ylab toping"
                className="w-full pl-3.5 pr-10 py-2.5 bg-[#080F24]/90 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Hisob yaratish</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
};
