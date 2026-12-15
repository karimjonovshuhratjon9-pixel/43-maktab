import React, { useEffect, useState } from 'react';
import { FileBarChart2, Plus, Edit2, Trash2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { DigitalReport, DigitalReportPeriod, DigitalReportStatus, DigitalReportType } from '../../types/index.ts';

const TYPES: DigitalReportType[] = ["Ta'lim faoliyati", 'Maktab hayoti', 'Tadbirlar', 'Digital initiatives'];
const PERIODS: DigitalReportPeriod[] = ['Oylik', 'Choraklik'];
const STATUSES: DigitalReportStatus[] = ['published', 'draft', 'archived'];

export const AdminDigitalReports: React.FC = () => {
  const { authFetch } = useAuth();
  const [reports, setReports] = useState<DigitalReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<DigitalReport | null>(null);

  const [form, setForm] = useState({
    title: '',
    reportType: "Ta'lim faoliyati" as DigitalReportType,
    periodType: 'Oylik' as DigitalReportPeriod,
    periodLabel: '2026-yil dekabr',
    summary: '',
    activitiesText: '',
    achievementsText: '',
    challengesText: '',
    nextStepsText: '',
    supportingUrl: '',
    status: 'published' as DigitalReportStatus,
  });

  const load = () => {
    setLoading(true);
    authFetch('/api/digital-reports?all=true')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => Array.isArray(d) && setReports(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      reportType: "Ta'lim faoliyati",
      periodType: 'Oylik',
      periodLabel: '2026-yil dekabr',
      summary: '',
      activitiesText: '',
      achievementsText: '',
      challengesText: '',
      nextStepsText: '',
      supportingUrl: '',
      status: 'published',
    });
    setShowModal(true);
  };

  const openEdit = (rep: DigitalReport) => {
    setEditing(rep);
    setForm({
      title: rep.title,
      reportType: rep.reportType,
      periodType: rep.periodType,
      periodLabel: rep.periodLabel,
      summary: rep.summary,
      activitiesText: rep.activities.join('\n'),
      achievementsText: rep.achievements.join('\n'),
      challengesText: rep.challenges.join('\n'),
      nextStepsText: rep.nextSteps.join('\n'),
      supportingUrl: rep.supportingUrl || '',
      status: rep.status,
    });
    setShowModal(true);
  };

  const splitLines = (txt: string) =>
    txt
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: form.title,
      reportType: form.reportType,
      periodType: form.periodType,
      periodLabel: form.periodLabel,
      summary: form.summary,
      activities: splitLines(form.activitiesText),
      achievements: splitLines(form.achievementsText),
      challenges: splitLines(form.challengesText),
      nextSteps: splitLines(form.nextStepsText),
      supportingUrl: form.supportingUrl,
      status: form.status,
    };

    const url = editing ? `/api/digital-reports/${editing.id}` : '/api/digital-reports';
    const method = editing ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setShowModal(false);
      load();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await authFetch(`/api/digital-reports/${id}`, { method: 'DELETE' });
    if (res.ok) load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
            <FileBarChart2 className="w-6 h-6 text-blue-400" />
            <span>Digital Report Boshqaruvi</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Maktabning oylik va choraklik raqamli rivojlanish hisobotlarini yaratish va nashr qilish
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-2 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Yangi hisobot yaratish</span>
        </button>
      </div>

      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Yuklanmoqda...</div>
      ) : reports.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-xs text-slate-400">
          Raqamli hisobotlar hali yaratilmagan.
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((rep) => (
            <div key={rep.id} className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-mono text-cyan-400">
                  {rep.reportType} · {rep.periodLabel} · {rep.status}
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">{rep.title}</h3>
                <p className="text-xs text-slate-400 line-clamp-1">{rep.summary}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(rep)}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(rep.id)}
                  className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-[#040814]/80 backdrop-blur-md" onClick={() => setShowModal(false)} />
          <form onSubmit={handleSubmit} className="relative max-w-2xl w-full glass-panel rounded-3xl p-6 z-10 space-y-3.5 my-auto text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-extrabold text-white">
                {editing ? 'Hisobotni tahrirlash' : 'Yangi Digital Report'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-slate-300 font-semibold mb-1">Sarlavha *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Holat</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as DigitalReportStatus })}
                  className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Yo‘nalish</label>
                <select
                  value={form.reportType}
                  onChange={(e) => setForm({ ...form, reportType: e.target.value as DigitalReportType })}
                  className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
                >
                  {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Davr turi</label>
                <select
                  value={form.periodType}
                  onChange={(e) => setForm({ ...form, periodType: e.target.value as DigitalReportPeriod })}
                  className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
                >
                  {PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Davr nomi *</label>
                <input
                  type="text"
                  required
                  value={form.periodLabel}
                  onChange={(e) => setForm({ ...form, periodLabel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Umumiy xulosa *</label>
              <textarea
                rows={2}
                required
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Tadbirlar / Ishlar (har satr yangi band)</label>
                <textarea
                  rows={2}
                  value={form.activitiesText}
                  onChange={(e) => setForm({ ...form, activitiesText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Erishilgan yutuqlar (har satr yangi band)</label>
                <textarea
                  rows={2}
                  value={form.achievementsText}
                  onChange={(e) => setForm({ ...form, achievementsText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Muammolar (har satr yangi band)</label>
                <textarea
                  rows={2}
                  value={form.challengesText}
                  onChange={(e) => setForm({ ...form, challengesText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Keyingi qadamlar (har satr yangi band)</label>
                <textarea
                  rows={2}
                  value={form.nextStepsText}
                  onChange={(e) => setForm({ ...form, nextStepsText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
                />
              </div>
            </div>

            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold">
              {editing ? 'Yangilash' : 'Saqlash'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
