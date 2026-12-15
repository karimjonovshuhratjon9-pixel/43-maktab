import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  MapPin,
  Trash2,
  CheckCircle2,
  X,
  Download,
  Printer,
  Plus,
  Edit3,
  Search,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { SmartReport, SmartReportCategory, SmartReportStatus } from '../../types/index.ts';

interface ReportsCenterModuleProps {
  mode: 'teacher' | 'admin' | 'super_admin';
}

const STATUSES: SmartReportStatus[] = [
  'Yuborildi',
  "Ko'rib chiqilmoqda",
  'Jarayonda',
  'Hal qilindi',
  'Rad etildi',
];

const CATEGORIES: SmartReportCategory[] = [
  'IT',
  'Internet',
  'Texnik qurilmalar',
  'Maktab infratuzilmasi',
  'Boshqa',
];

export const ReportsCenterModule: React.FC<ReportsCenterModuleProps> = ({ mode }) => {
  const { authFetch } = useAuth();
  const isLeadership = mode === 'admin' || mode === 'super_admin';

  const [reports, setReports] = useState<SmartReport[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters (for Admin / Super Admin & Teacher)
  const [statusFilter, setStatusFilter] = useState('Hammasi');
  const [categoryFilter, setCategoryFilter] = useState('Hammasi');
  const [authorFilter, setAuthorFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Status moderation modal (Leadership)
  const [selected, setSelected] = useState<SmartReport | null>(null);
  const [statusInput, setStatusInput] = useState<SmartReportStatus>("Ko'rib chiqilmoqda");
  const [commentInput, setCommentInput] = useState('');
  const [saving, setSaving] = useState(false);

  // Create/Edit modal (Teacher / Staff)
  const [formOpen, setFormOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<SmartReport | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [catInput, setCatInput] = useState<SmartReportCategory>('IT');
  const [locInput, setLocInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams();
    if (statusFilter !== 'Hammasi') params.set('status', statusFilter);
    if (categoryFilter !== 'Hammasi') params.set('category', categoryFilter);
    if (authorFilter.trim()) params.set('author', authorFilter.trim());
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    return params.toString();
  }, [statusFilter, categoryFilter, authorFilter, dateFrom, dateTo]);

  const loadReports = useCallback(() => {
    setLoading(true);
    const qs = buildQueryString();
    authFetch(`/api/reports${qs ? `?${qs}` : ''}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => Array.isArray(data) && setReports(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [authFetch, buildQueryString]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await authFetch(`/api/reports/${selected.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: statusInput, adminComment: commentInput }),
      });
      if (res.ok) {
        setSelected(null);
        loadReports();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveReportForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const url = editingReport ? `/api/reports/${editingReport.id}` : '/api/reports';
      const method = editingReport ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: titleInput,
          description: descInput,
          category: catInput,
          location: locInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Hisobotni saqlashda xatolik.');
        return;
      }
      setFormOpen(false);
      setEditingReport(null);
      setTitleInput('');
      setDescInput('');
      setLocInput('');
      loadReports();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await authFetch(`/api/reports/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setReports((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const handleExportExcel = async () => {
    const qs = buildQueryString();
    const res = await authFetch(`/api/reports/export/excel${qs ? `?${qs}` : ''}`);
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '43-maktab-hisobotlar.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const openCreateForm = () => {
    setEditingReport(null);
    setTitleInput('');
    setDescInput('');
    setCatInput('IT');
    setLocInput('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (rep: SmartReport) => {
    setEditingReport(rep);
    setTitleInput(rep.title);
    setDescInput(rep.description);
    setCatInput(rep.category);
    setLocInput(rep.location);
    setFormError(null);
    setFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
            <AlertTriangle className="w-6 h-6 text-amber-400" />
            <span>{isLeadership ? 'Hisobotlar Boshqaruvi va Eksport' : 'Mening Hisobotlarim'}</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {isLeadership
              ? 'O‘qituvchi va o‘quvchilar hisobotlarini filtrlash, ko‘rib chiqish hamda PDF / Excel formatda yuklab olish'
              : 'Maktab bo‘yicha texnik va tashkiliy hisobot yuborish (“Yuborildi” holatida tahrirlash mumkin)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={openCreateForm}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Yangi hisobot</span>
          </button>
          {isLeadership && (
            <>
              <button
                type="button"
                onClick={handleExportExcel}
                className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Excel</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-300 text-xs font-bold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>PDF / Chop etish</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="glass-panel rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs no-print">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={authorFilter}
            onChange={(e) => setAuthorFilter(e.target.value)}
            placeholder="Muallif / O‘qituvchi..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white placeholder-slate-500"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
        >
          <option value="Hammasi">Barcha toifalar</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
        >
          <option value="Hammasi">Barcha holatlar</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          aria-label="Dan"
          className="px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          aria-label="Gacha"
          className="px-3 py-2 rounded-xl bg-[#080F24] border border-white/10 text-white"
        />
      </div>

      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Yuklanmoqda...</div>
      ) : reports.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
          <div className="text-sm font-bold text-white">Hisobotlar mavjud emas</div>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((rep) => {
            const canEditOwn = rep.status === 'Yuborildi';
            return (
              <div
                key={rep.id}
                className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="text-[11px] font-mono text-slate-400 flex flex-wrap gap-2">
                    <span className="text-amber-300">{rep.category}</span>
                    <span>·</span>
                    <span className="text-cyan-300 font-bold">{rep.status}</span>
                    <span>·</span>
                    <span>{rep.authorName} ({rep.className || 'Xodim'})</span>
                    <span>·</span>
                    <span>{rep.createdAt.slice(0, 10)}</span>
                  </div>
                  <h3 className="text-base font-bold text-white">{rep.title}</h3>
                  <p className="text-xs text-slate-300 line-clamp-2">{rep.description}</p>
                  <div className="text-[11px] text-slate-400 flex items-center gap-1 pt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{rep.location}</span>
                  </div>
                  {rep.adminComment && (
                    <div className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2.5 py-1 inline-block">
                      Izoh: {rep.adminComment}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 no-print">
                  {isLeadership ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(rep);
                          setStatusInput(rep.status);
                          setCommentInput(rep.adminComment || '');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                      >
                        Holatni boshqarish
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(rep.id)}
                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                        title="O'chirish"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  ) : canEditOwn ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditForm(rep)}
                        className="px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white text-xs font-bold flex items-center gap-1.5"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Tahrirlash</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(rep.id)}
                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                        title="O'chirish"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/5 text-slate-400 text-[11px]">
                      <Lock className="w-3 h-3" />
                      <span>Tahrir yopiq</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Leadership Status Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-[#040814]/80 backdrop-blur-md" onClick={() => setSelected(null)} />
          <form onSubmit={handleStatusUpdate} className="relative max-w-lg w-full max-h-[90vh] overflow-y-auto my-auto glass-panel rounded-3xl p-6 z-10 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-extrabold text-white">Hisobot holatini yangilash</h3>
              <button type="button" onClick={() => setSelected(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-slate-300">
              <strong className="text-white">{selected.title}</strong> — {selected.location}
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Yangi holat</label>
              <select
                value={statusInput}
                onChange={(e) => setStatusInput(e.target.value as SmartReportStatus)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Ma’muriyat izohi</label>
              <textarea
                rows={3}
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Bajarilgan ishlar yoki sabab haqida izoh..."
                className="w-full px-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold"
            >
              {saving ? 'Saqlanmoqda...' : 'Saqlash'}
            </button>
          </form>
        </div>
      )}

      {/* Create / Edit Report Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-[#040814]/80 backdrop-blur-md" onClick={() => setFormOpen(false)} />
          <form onSubmit={handleSaveReportForm} className="relative max-w-lg w-full max-h-[90vh] overflow-y-auto my-auto glass-panel rounded-3xl p-6 z-10 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-extrabold text-white">
                {editingReport ? 'Hisobotni tahrirlash' : 'Yangi hisobot yuborish'}
              </h3>
              <button type="button" onClick={() => setFormOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300">
                {formError}
              </div>
            )}

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Sarlavha *</label>
              <input
                type="text"
                required
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="Masalan: 204-xona kompyuter tarmog‘i"
                className="w-full px-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Toifa *</label>
                <select
                  value={catInput}
                  onChange={(e) => setCatInput(e.target.value as SmartReportCategory)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Joylashuv *</label>
                <input
                  type="text"
                  required
                  value={locInput}
                  onChange={(e) => setLocInput(e.target.value)}
                  placeholder="204-xona / Sport zal"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Batafsil tavsif *</label>
              <textarea
                rows={4}
                required
                value={descInput}
                onChange={(e) => setDescInput(e.target.value)}
                placeholder="Muammo yoki hisobot tafsilotlarini yozing (kamida 10 belgi)..."
                className="w-full px-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold"
            >
              {saving ? 'Yuborilmoqda...' : editingReport ? 'O‘zgarishlarni saqlash' : 'Hisobotni yuborish'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
