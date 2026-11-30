import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Plus,
  MapPin,
  Clock,
  Image as ImageIcon,
  CheckCircle2,
  X,
  Upload,
  Filter,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useDemo } from '../../context/DemoContext.tsx';
import { SmartReport, SmartReportCategory, SmartReportStatus } from '../../types/index.ts';

const CATEGORIES: SmartReportCategory[] = [
  'IT',
  'Internet',
  'Texnik qurilmalar',
  'Maktab infratuzilmasi',
  'Boshqa',
];

const STATUSES: SmartReportStatus[] = [
  'Yuborildi',
  "Ko'rib chiqilmoqda",
  'Jarayonda',
  'Hal qilindi',
  'Rad etildi',
];

export const SmartReportPage: React.FC<{ openLoginModal: () => void }> = ({ openLoginModal }) => {
  const { isAuthenticated, isAdmin, authFetch } = useAuth();
  const { isDemoMode, demoReports, addDemoReport } = useDemo();

  const [reports, setReports] = useState<SmartReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('Hammasi');
  const [filterCategory, setFilterCategory] = useState<string>('Hammasi');
  const [selectedReport, setSelectedReport] = useState<SmartReport | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SmartReportCategory>('IT');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = () => {
    if (isDemoMode) {
      setReports(demoReports);
      setLoading(false);
      return;
    }
    if (!isAuthenticated) {
      setReports([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    authFetch('/api/reports')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setReports(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchReports();
  }, [isAuthenticated, isDemoMode, demoReports]);

  const handleImageUpload = async (file: File) => {
    if (isDemoMode) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await authFetch('/api/upload/report-image', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Rasm yuklashda xatolik');
      setImageUrl(data.url);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isDemoMode) {
      addDemoReport({ title, category, location, description, imageUrl: imageUrl || undefined });
      setShowForm(false);
      setTitle('');
      setLocation('');
      setDescription('');
      setImageUrl('');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authFetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, category, location, description, imageUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Murojaat yuborishda xatolik');
      setShowForm(false);
      setTitle('');
      setLocation('');
      setDescription('');
      setImageUrl('');
      fetchReports();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminStatusUpdate = async (id: string, status: SmartReportStatus, adminComment: string) => {
    if (isDemoMode || !isAdmin) return;
    const res = await authFetch(`/api/reports/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, adminComment }),
    });
    if (res.ok) {
      const updated = await res.json();
      setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
      setSelectedReport(updated);
    }
  };

  const filtered = reports.filter((r) => {
    if (filterStatus !== 'Hammasi' && r.status !== filterStatus) return false;
    if (filterCategory !== 'Hammasi' && r.category !== filterCategory) return false;
    return true;
  });

  if (!isAuthenticated && !isDemoMode) {
    return (
      <div className="glass-panel rounded-3xl p-8 text-center max-w-xl mx-auto space-y-4 my-8">
        <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
        <h1 className="text-xl font-extrabold text-white">Smart School Report</h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          Maktabdagi texnik muammolar, internet yoki infratuzilma bo‘yicha tezkor murojaat yuborish va ijrosini kuzatish uchun tizimga kiring.
        </p>
        <button
          type="button"
          onClick={openLoginModal}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white transition-colors"
        >
          Tizimga kirish
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-amber-400">
            TEXNIK VA INFRATUZILMA MONITORINGI
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2.5">
            <AlertTriangle className="w-7 h-7 text-amber-400" />
            <span>Smart School Report</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {isAdmin && !isDemoMode
              ? 'Barcha o‘quvchilar murojaatlarini boshqarish va bajarilish statusini yangilash.'
              : 'Maktab hududidagi muammolarni surat va joylashuv bilan yuboring va natijasini kuzating.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-2 self-start shadow-lg shadow-amber-900/20"
        >
          <Plus className="w-4 h-4" />
          <span>Yangi report yuborish</span>
        </button>
      </div>

      {/* Filters */}
      <div className="glass-surface-subtle rounded-2xl p-3.5 flex flex-wrap items-center gap-3 text-xs">
        <div className="flex items-center gap-1.5 text-slate-400 font-semibold">
          <Filter className="w-3.5 h-3.5" />
          <span>Saralash:</span>
        </div>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="bg-[#080F24] border border-white/10 rounded-xl px-3 py-1.5 text-white"
        >
          <option value="Hammasi">Barcha toifalar</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="bg-[#080F24] border border-white/10 rounded-xl px-3 py-1.5 text-white"
        >
          <option value="Hammasi">Barcha holatlar</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Submit Report Modal/Card */}
      {showForm && (
        <form onSubmit={handleCreateSubmit} className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-base font-bold text-white">Yangi texnik murojaat</h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Muammo sarlavhasi *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Masalan: 204-xona proyektori ishlamayapti"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Toifa *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SmartReportCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Joylashuv (Xona / Hudud) *</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Masalan: 2-qavat, 204-xona"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
              />
            </div>
            {!isDemoMode && (
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Surat biriktirish (ixtiyoriy)</label>
                <label className="flex items-center justify-center gap-2 w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-dashed border-white/20 text-slate-300 hover:border-cyan-400 cursor-pointer">
                  <Upload className="w-4 h-4 text-cyan-400" />
                  <span>{uploading ? 'Yuklanmoqda...' : imageUrl ? 'Surat yuklandi' : 'Rasm tanlash (JPG/PNG)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageUpload(file);
                    }}
                  />
                </label>
              </div>
            )}
          </div>

          <div className="text-xs">
            <label className="block text-slate-300 font-semibold mb-1">Batafsil tavsif *</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Muammo qachondan beri kuzatilayotgani va tafsilotlarni yozing..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={submitting || uploading}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white"
            >
              {submitting ? 'Yuborilmoqda...' : 'Murojaatni yuborish'}
            </button>
          </div>
        </form>
      )}

      {/* Reports List */}
      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Yuklanmoqda...</div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
          <div className="text-sm font-bold text-white">Murojaatlar topilmadi</div>
          <p className="text-xs text-slate-400">
            Tanlangan filtr bo‘yicha murojaatlar yo‘q yoki yangi report yuborishingiz mumkin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((rep) => (
            <button
              key={rep.id}
              type="button"
              onClick={() => setSelectedReport(rep)}
              className="glass-card glass-card-hover rounded-2xl p-5 text-left space-y-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-slate-400">{rep.category}</span>
                <span
                  className={`font-bold ${
                    rep.status === 'Hal qilindi'
                      ? 'text-emerald-400'
                      : rep.status === 'Rad etildi'
                      ? 'text-rose-400'
                      : 'text-cyan-300'
                  }`}
                >
                  {rep.status}
                </span>
              </div>
              <h3 className="text-base font-bold text-white">{rep.title}</h3>
              <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">{rep.description}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                  {rep.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {new Date(rep.createdAt).toLocaleDateString('uz-UZ')}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Detail Drawer / Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-[#040814]/80 backdrop-blur-md" onClick={() => setSelectedReport(null)} />
          <div className="relative max-w-xl w-full glass-panel rounded-3xl p-6 z-10 space-y-4 my-auto text-xs">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
              <div>
                <div className="text-cyan-400 font-mono">
                  {selectedReport.category} · {selectedReport.status}
                </div>
                <h3 className="text-lg font-extrabold text-white mt-1">{selectedReport.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">{selectedReport.description}</p>

            <div className="flex flex-wrap gap-4 text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-cyan-400" />
                {selectedReport.location}
              </span>
              <span>Yuboruvchi: {selectedReport.authorName}</span>
            </div>

            {selectedReport.imageUrl && (
              <div className="rounded-2xl overflow-hidden border border-white/10">
                <img
                  src={selectedReport.imageUrl}
                  alt={selectedReport.title}
                  className="w-full max-h-64 object-cover"
                />
              </div>
            )}

            {selectedReport.adminComment && (
              <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/25 text-slate-200">
                <div className="font-bold text-blue-300 mb-0.5">Ma’muriyat izohi:</div>
                <div>{selectedReport.adminComment}</div>
              </div>
            )}

            {/* Status History */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="font-bold text-white">Holat tarixi</div>
              {selectedReport.statusHistory.map((h, idx) => (
                <div key={idx} className="flex items-start justify-between gap-3 text-[11px] text-slate-300">
                  <div>
                    <span className="font-bold text-cyan-300">{h.status}</span> — {h.changedBy}
                    {h.note ? <div className="text-slate-400">{h.note}</div> : null}
                  </div>
                  <span className="text-slate-500 shrink-0 tabular-nums">
                    {new Date(h.changedAt).toLocaleString('uz-UZ')}
                  </span>
                </div>
              ))}
            </div>

            {/* Admin Inline Status Control */}
            {isAdmin && !isDemoMode && (
              <div className="pt-3 border-t border-white/10 space-y-2">
                <div className="font-bold text-amber-300">Admin holatni yangilash</div>
                <div className="flex flex-wrap gap-2">
                  {STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleAdminStatusUpdate(selectedReport.id, st, selectedReport.adminComment || '')}
                      className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                        selectedReport.status === st
                          ? 'bg-blue-600 text-white'
                          : 'bg-white/[0.05] hover:bg-white/[0.1] text-slate-300'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
