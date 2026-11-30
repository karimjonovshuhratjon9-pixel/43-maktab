import React, { useEffect, useState } from 'react';
import { FileBarChart2, Printer, ExternalLink, X, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useDemo } from '../../context/DemoContext.tsx';
import { DigitalReport } from '../../types/index.ts';

const REPORT_TYPES = ['Hammasi', 'IT faoliyati', 'AI faoliyati', 'Tadbirlar', 'Digital initiatives'];
const PERIOD_TYPES = ['Hammasi', 'Oylik', 'Choraklik'];

export const DigitalReportPage: React.FC = () => {
  const { authFetch } = useAuth();
  const { isDemoMode, demoDigitalReports } = useDemo();

  const [reports, setReports] = useState<DigitalReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('Hammasi');
  const [periodFilter, setPeriodFilter] = useState('Hammasi');
  const [selected, setSelected] = useState<DigitalReport | null>(null);

  useEffect(() => {
    if (isDemoMode) {
      setReports(demoDigitalReports);
      setLoading(false);
      return;
    }
    setLoading(true);
    authFetch('/api/digital-reports')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setReports(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isDemoMode, demoDigitalReports, authFetch]);

  const filtered = reports.filter((r) => {
    if (typeFilter !== 'Hammasi' && r.reportType !== typeFilter) return false;
    if (periodFilter !== 'Hammasi' && r.periodType !== periodFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-blue-400">
            IT, AI VA RAQAMLI TASHABBUSLAR HISOBOTI
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2.5">
            <FileBarChart2 className="w-7 h-7 text-blue-400" />
            <span>Digital Report</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Maktabning oylik va choraklik raqamli rivojlanish, IT va AI faoliyati bo‘yicha rasmiy hisobotlari.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 py-2 rounded-xl glass-surface-subtle hover:bg-white/[0.08] text-xs font-bold text-white inline-flex items-center gap-2 self-start"
        >
          <Printer className="w-4 h-4 text-cyan-400" />
          <span>Chop etish / PDF</span>
        </button>
      </div>

      {/* Filters */}
      <div className="no-print flex flex-wrap gap-3 items-center">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="bg-[#080F24] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white"
        >
          {REPORT_TYPES.map((t) => (
            <option key={t} value={t}>{t === 'Hammasi' ? 'Barcha yo‘nalishlar' : t}</option>
          ))}
        </select>

        <select
          value={periodFilter}
          onChange={(e) => setPeriodFilter(e.target.value)}
          className="bg-[#080F24] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white"
        >
          {PERIOD_TYPES.map((p) => (
            <option key={p} value={p}>{p === 'Hammasi' ? 'Barcha davrlar' : p}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Yuklanmoqda...</div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center space-y-2">
          <FileBarChart2 className="w-8 h-8 text-slate-500 mx-auto" />
          <div className="text-sm font-bold text-white">Nashr qilingan hisobotlar mavjud emas</div>
          <p className="text-xs text-slate-400">
            Admin panel orqali yangi oylik yoki choraklik raqamli hisobot kiritilgach shu yerda ko‘rinadi.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((rep) => (
            <article
              key={rep.id}
              onClick={() => setSelected(rep)}
              className="print-surface glass-card glass-card-hover rounded-2xl p-6 cursor-pointer space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="text-cyan-400">{rep.reportType} · {rep.periodType} ({rep.periodLabel})</span>
                <span className="text-slate-400">{new Date(rep.createdAt).toLocaleDateString('uz-UZ')}</span>
              </div>
              <h2 className="text-lg font-extrabold text-white">{rep.title}</h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{rep.summary}</p>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10 text-xs text-slate-400">
                <span>Mas’ul: {rep.authorName}</span>
                <span className="text-cyan-400 font-semibold">Batafsil ko‘rish</span>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Printable Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="no-print fixed inset-0 bg-[#040814]/85 backdrop-blur-md" onClick={() => setSelected(null)} />
          <div className="print-surface relative max-w-2xl w-full glass-panel rounded-3xl p-6 sm:p-8 z-10 space-y-5 my-auto text-xs">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="font-mono text-cyan-400">
                  43-MAKTAB · {selected.reportType} · {selected.periodLabel}
                </div>
                <h3 className="text-xl font-extrabold text-white mt-1">{selected.title}</h3>
                <div className="text-slate-400 mt-1">Mas’ul: {selected.authorName}</div>
              </div>
              <div className="no-print flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-cyan-300"
                  title="Chop etish / PDF"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <h4 className="font-bold text-white text-sm">Umumiy mazmun</h4>
              <p className="text-sm text-slate-200 leading-relaxed">{selected.summary}</p>
            </div>

            {selected.activities.length > 0 && (
              <div className="space-y-1.5">
                <h4 className="font-bold text-cyan-300">Amalga oshirilgan ishlar</h4>
                <ul className="space-y-1 text-slate-200 list-disc pl-5">
                  {selected.activities.map((a, idx) => <li key={idx}>{a}</li>)}
                </ul>
              </div>
            )}

            {selected.achievements.length > 0 && (
              <div className="space-y-1.5">
                <h4 className="font-bold text-emerald-300">Erishilgan natijalar</h4>
                <ul className="space-y-1 text-slate-200">
                  {selected.achievements.map((a, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selected.challenges.length > 0 && (
              <div className="space-y-1.5">
                <h4 className="font-bold text-amber-300">Aniqlangan muammolar va ehtiyojlar</h4>
                <ul className="space-y-1 text-slate-200 list-disc pl-5">
                  {selected.challenges.map((c, idx) => <li key={idx}>{c}</li>)}
                </ul>
              </div>
            )}

            {selected.nextSteps.length > 0 && (
              <div className="space-y-1.5">
                <h4 className="font-bold text-violet-300">Keyingi rejalar</h4>
                <ul className="space-y-1 text-slate-200 list-disc pl-5">
                  {selected.nextSteps.map((n, idx) => <li key={idx}>{n}</li>)}
                </ul>
              </div>
            )}

            {selected.supportingUrl && (
              <a
                href={selected.supportingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 font-semibold"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Ilova hujjatni ochish</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
