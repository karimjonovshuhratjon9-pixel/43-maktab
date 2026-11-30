import React, { useEffect, useState } from 'react';
import { Settings, Database, CheckCircle2, AlertCircle, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

export const SuperAdminSettings: React.FC = () => {
  const { authFetch } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [currentTerm, setCurrentTerm] = useState(1);
  const [editWindowHours, setEditWindowHours] = useState(48);
  const [smartAttendanceEnabled, setSmartAttendanceEnabled] = useState(true);
  const [supabaseInfo, setSupabaseInfo] = useState<{
    configured: boolean;
    mode: string;
    connection?: { connected: boolean; schemaReady: boolean; error?: string };
  } | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    authFetch('/api/super-admin/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        const s = data.systemSettings;
        if (s) {
          setAcademicYear(s.academicYear || '2026-2027');
          setCurrentTerm(s.currentTerm || 1);
          setEditWindowHours(s.attendanceEditWindowHours || 48);
          setSmartAttendanceEnabled(s.smartAttendanceEnabled !== false);
        }
        setSupabaseInfo({
          configured: Boolean(data.supabaseStatus?.configured),
          mode: data.supabaseStatus?.mode || 'local-json-fallback',
          connection: data.supabaseConnection,
        });
      })
      .finally(() => setLoading(false));
  }, [authFetch]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const res = await authFetch('/api/super-admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          academicYear,
          currentTerm,
          attendanceEditWindowHours: editWindowHours,
          smartAttendanceEnabled,
        }),
      });
      if (res.ok) {
        setToast({ type: 'ok', text: 'Tizim sozlamalari saqlandi va audit logga yozildi.' });
      } else {
        setToast({ type: 'err', text: 'Sozlamalarni saqlashda xatolik.' });
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-xs text-slate-400">Sozlamalar yuklanmoqda...</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-cyan-400" />
          <span>Tizim va Supabase Sozlamalari</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          O‘quv yili parametrlari, Smart Davomat siyosati va Supabase integratsiyasi holati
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

      {/* Supabase Readiness Card */}
      <div className="glass-card rounded-3xl p-6 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-cyan-400" />
            <span>Supabase Integratsiya Holati</span>
          </h3>
          <span
            className={`px-2.5 py-1 rounded-lg font-bold ${
              supabaseInfo?.configured
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'bg-amber-500/15 text-amber-300'
            }`}
          >
            {supabaseInfo?.configured ? 'Ulangan' : 'Env kalitlari sozlanmagan'}
          </span>
        </div>
        <p className="text-slate-300 leading-relaxed">
          Rejim: <strong className="text-white font-mono">{supabaseInfo?.mode}</strong>.{' '}
          {supabaseInfo?.connection?.error && (
            <span className="text-amber-300">{supabaseInfo.connection.error}</span>
          )}
        </p>
        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-slate-400 leading-relaxed">
          Supabase to‘liq jonli sinxronizatsiyasi uchun server <code className="text-cyan-300">.env</code> faylida{' '}
          <code className="text-cyan-300">SUPABASE_URL</code>,{' '}
          <code className="text-cyan-300">SUPABASE_ANON_KEY</code> va{' '}
          <code className="text-cyan-300">SUPABASE_SERVICE_ROLE_KEY</code> ni kiriting hamda{' '}
          <code className="text-cyan-300">supabase/migrations/001_digital_ecosystem_rbac_attendance.sql</code> faylini Supabase SQL Editor da ishga tushiring.
        </div>
      </div>

      {/* System Policy Form */}
      <form onSubmit={handleSave} className="glass-panel rounded-3xl p-6 space-y-4 text-xs">
        <h3 className="text-base font-bold text-white">Akademik va Davomat Siyosati</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">O‘quv yili</label>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Joriy chorak (1–4)</label>
            <select
              value={currentTerm}
              onChange={(e) => setCurrentTerm(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
            >
              {[1, 2, 3, 4].map((t) => (
                <option key={t} value={t}>{t}-chorak</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Davomat tahrir oynasi (soat)</label>
            <input
              type="number"
              min={1}
              max={720}
              value={editWindowHours}
              onChange={(e) => setEditWindowHours(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-slate-200 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={smartAttendanceEnabled}
            onChange={(e) => setSmartAttendanceEnabled(e.target.checked)}
            className="rounded border-white/20 bg-[#080F24] text-cyan-500"
          />
          <span>Smart Attendance MVP moduli faol</span>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold inline-flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saqlanmoqda...' : 'Sozlamalarni saqlash'}</span>
        </button>
      </form>
    </div>
  );
};
