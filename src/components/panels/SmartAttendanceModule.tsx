import React, { useEffect, useState, useCallback } from 'react';
import {
  ClipboardCheck,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Download,
  Users,
  CheckCheck,
  Edit3,
  BookOpen,
  History,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import {
  AttendanceDashboardStats,
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  SchoolClass,
  StudentRecord,
} from '../../types/index.ts';

interface SmartAttendanceModuleProps {
  mode: 'teacher' | 'admin' | 'super_admin';
}

const STATUS_OPTIONS: { value: AttendanceStatus; label: string; badgeClass: string; activeClass: string }[] = [
  {
    value: 'present',
    label: 'Kelgan',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    activeClass: 'bg-emerald-600 text-white border-emerald-400 shadow-sm',
  },
  {
    value: 'excused',
    label: 'Sababli',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    activeClass: 'bg-amber-500 text-slate-950 border-amber-300 shadow-sm',
  },
  {
    value: 'unexcused',
    label: 'Sababsiz',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    activeClass: 'bg-rose-600 text-white border-rose-400 shadow-sm',
  },
  {
    value: 'late',
    label: 'Kechikdi',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    activeClass: 'bg-cyan-600 text-white border-cyan-400 shadow-sm',
  },
];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const SmartAttendanceModule: React.FC<SmartAttendanceModuleProps> = ({ mode }) => {
  const { authFetch } = useAuth();

  const [activeView, setActiveView] = useState<'mark' | 'history'>('mark');
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [dashboard, setDashboard] = useState<AttendanceDashboardStats | null>(null);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);

  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [lessonNumber, setLessonNumber] = useState<number>(1);
  const [subjectInput, setSubjectInput] = useState('');
  const [notesInput, setNotesInput] = useState('');

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [existingSessionId, setExistingSessionId] = useState<string | null>(null);
  const [marks, setMarks] = useState<Record<string, { status: AttendanceStatus; note: string }>>({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [clsRes, dashRes, sesRes] = await Promise.all([
        authFetch('/api/attendance/classes'),
        authFetch(`/api/attendance/dashboard?date=${encodeURIComponent(selectedDate)}`),
        authFetch('/api/attendance/sessions'),
      ]);
      if (clsRes.ok) {
        const clsData: SchoolClass[] = await clsRes.json();
        setClasses(clsData);
        if (clsData.length > 0 && !selectedClass) {
          setSelectedClass(clsData[0].name);
        }
      }
      if (dashRes.ok) setDashboard(await dashRes.json());
      if (sesRes.ok) setSessions(await sesRes.json());
    } finally {
      setLoading(false);
    }
  }, [authFetch, selectedDate, selectedClass]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const loadRosterAndExisting = useCallback(async () => {
    if (!selectedClass) {
      setStudents([]);
      setExistingSessionId(null);
      return;
    }
    try {
      const [stuRes, sesRes] = await Promise.all([
        authFetch(`/api/attendance/students?className=${encodeURIComponent(selectedClass)}`),
        authFetch(
          `/api/attendance/sessions?className=${encodeURIComponent(selectedClass)}&date=${encodeURIComponent(
            selectedDate
          )}&lessonNumber=${lessonNumber}`
        ),
      ]);

      const stuList: StudentRecord[] = stuRes.ok ? await stuRes.json() : [];
      setStudents(stuList);

      const matchedSessions: AttendanceSession[] = sesRes.ok ? await sesRes.json() : [];
      if (matchedSessions.length > 0) {
        const found = matchedSessions[0];
        setExistingSessionId(found.id);
        setSubjectInput(found.subject || '');
        setNotesInput(found.notes || '');
        const detailRes = await authFetch(`/api/attendance/sessions/${found.id}`);
        if (detailRes.ok) {
          const detailData = await detailRes.json();
          const records: AttendanceRecord[] = detailData.records || [];
          const nextMarks: Record<string, { status: AttendanceStatus; note: string }> = {};
          stuList.forEach((s) => {
            const rec = records.find((r) => r.studentId === s.id);
            nextMarks[s.id] = {
              status: rec ? rec.status : 'present',
              note: rec?.note || '',
            };
          });
          setMarks(nextMarks);
          return;
        }
      }

      setExistingSessionId(null);
      const freshMarks: Record<string, { status: AttendanceStatus; note: string }> = {};
      stuList.forEach((s) => {
        freshMarks[s.id] = { status: 'present', note: '' };
      });
      setMarks(freshMarks);
    } catch {
      // handled gracefully
    }
  }, [authFetch, selectedClass, selectedDate, lessonNumber]);

  useEffect(() => {
    loadRosterAndExisting();
  }, [loadRosterAndExisting]);

  const markAllPresent = () => {
    const next: Record<string, { status: AttendanceStatus; note: string }> = {};
    students.forEach((s) => {
      next[s.id] = { status: 'present', note: marks[s.id]?.note || '' };
    });
    setMarks(next);
  };

  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setMarks((prev) => ({
      ...prev,
      [studentId]: { status, note: prev[studentId]?.note || '' },
    }));
  };

  const setStudentNote = (studentId: string, note: string) => {
    setMarks((prev) => ({
      ...prev,
      [studentId]: { status: prev[studentId]?.status || 'present', note },
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass || students.length === 0) return;

    setSaving(true);
    setToast(null);
    const entries = students.map((s) => ({
      studentId: s.id,
      status: marks[s.id]?.status || 'present',
      note: marks[s.id]?.note?.trim() || undefined,
    }));

    try {
      const url = existingSessionId
        ? `/api/attendance/sessions/${existingSessionId}`
        : '/api/attendance/sessions';
      const method = existingSessionId ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          className: selectedClass,
          sessionDate: selectedDate,
          lessonNumber,
          subject: subjectInput.trim() || undefined,
          notes: notesInput.trim() || undefined,
          entries,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast({ type: 'err', text: data.error || 'Davomatni saqlashda xatolik yuz berdi.' });
        return;
      }
      if (data.session?.id) {
        setExistingSessionId(data.session.id);
      }
      setToast({
        type: 'ok',
        text: existingSessionId
          ? `${selectedClass} sinfi (${lessonNumber}-dars) davomati muvaffaqiyatli yangilandi va audit logga yozildi.`
          : `${selectedClass} sinfi (${lessonNumber}-dars) davomati saqlandi!`,
      });
      await loadOverview();
    } catch (err: any) {
      setToast({ type: 'err', text: err.message || 'Server bilan ulanishda xatolik.' });
    } finally {
      setSaving(false);
    }
  };

  const handleExportExcel = async () => {
    const res = await authFetch(
      `/api/attendance/export/excel${selectedDate ? `?date=${encodeURIComponent(selectedDate)}` : ''}`
    );
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `43-maktab-davomat-${selectedDate || 'barcha'}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const liveCounts = students.reduce(
    (acc, s) => {
      const st = marks[s.id]?.status || 'present';
      acc[st] += 1;
      return acc;
    },
    { present: 0, excused: 0, unexcused: 0, late: 0 }
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest text-cyan-400">
            SMART ATTENDANCE MVP
          </div>
          <h2 className="text-2xl font-extrabold text-white flex items-center gap-2.5 mt-0.5">
            <ClipboardCheck className="w-6 h-6 text-emerald-400" />
            <span>Aqlli Davomat Boshqaruvi</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {mode === 'teacher'
              ? 'Sizga biriktirilgan sinflar bo‘yicha dars davomatini belgilash va tarixni ko‘rish'
              : 'Barcha sinflar bo‘yicha kunlik davomat monitoringi, statistika va eksport'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveView('mark')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeView === 'mark'
                ? 'bg-blue-600 text-white shadow-md'
                : 'glass-surface-subtle text-slate-300 hover:text-white'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>Davomat belgilash</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('history')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeView === 'history'
                ? 'bg-blue-600 text-white shadow-md'
                : 'glass-surface-subtle text-slate-300 hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Tarix ({sessions.length})</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {/* Dashboard KPI Cards */}
      {dashboard && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-card rounded-2xl p-4">
            <div className="text-xs text-slate-400">Bugungi davomat ({dashboard.date})</div>
            <div className="text-2xl font-extrabold text-emerald-400 tabular-nums mt-1">
              {dashboard.attendanceRate}%
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {dashboard.todayTotals.present} kelgan / {dashboard.todayTotals.total} jami belgi
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4">
            <div className="text-xs text-slate-400">Belgilangan sinflar</div>
            <div className="text-2xl font-extrabold text-white tabular-nums mt-1">
              {dashboard.markedCount} / {dashboard.totalClasses}
            </div>
            <div className="text-[11px] text-cyan-300 mt-1 truncate">
              {dashboard.markedClasses.slice(0, 5).join(', ') || 'Hali belgilanmagan'}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4">
            <div className="text-xs text-slate-400">Belgilanmagan sinflar</div>
            <div className="text-2xl font-extrabold text-amber-300 tabular-nums mt-1">
              {dashboard.unmarkedCount}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 truncate">
              {dashboard.unmarkedClasses.slice(0, 4).join(', ') || 'Barcha sinflar belgilangan'}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4">
            <div className="text-xs text-slate-400">Sababsiz / Kechikdi (bugun)</div>
            <div className="text-2xl font-extrabold text-rose-400 tabular-nums mt-1">
              {dashboard.todayTotals.unexcused} / {dashboard.todayTotals.late}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Sababli: {dashboard.todayTotals.excused} · Sessiyalar: {dashboard.totalSessionsCount}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          className={`p-3.5 rounded-2xl border text-xs flex items-center gap-2.5 ${
            toast.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {toast.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {loading ? (
        <div className="glass-card rounded-2xl p-12 text-center text-xs text-slate-400">
          Davomat ma’lumotlari yuklanmoqda...
        </div>
      ) : classes.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-amber-400 mx-auto" />
          <h3 className="text-base font-bold text-white">Sizga hali sinf biriktirilmagan</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            Davomat belgilash uchun Maktab ma’muriyati (Admin yoki Super Admin) tomonidan sizning hisobingizga sinf biriktirilishi kerak.
          </p>
        </div>
      ) : activeView === 'mark' ? (
        <form onSubmit={handleSave} className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
          {/* Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block text-slate-400 font-semibold mb-1.5">Sinf *</label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name} sinfi
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                <span>Sana *</span>
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-violet-400" />
                <span>Dars soati *</span>
              </label>
              <select
                value={lessonNumber}
                onChange={(e) => setLessonNumber(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                  <option key={num} value={num}>
                    {num}-dars
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1.5">Fan nomi (ixtiyoriy)</label>
              <input
                type="text"
                value={subjectInput}
                onChange={(e) => setSubjectInput(e.target.value)}
                placeholder="Masalan: Informatika"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>
          </div>

          {/* Session Mode Banner + Quick Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {existingSessionId ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Tahrirlash rejimi (Mavjud davomat)</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                  <Users className="w-3.5 h-3.5" />
                  <span>Yangi davomat kiritish</span>
                </span>
              )}
              <span className="text-slate-300">
                Jami: <strong>{students.length}</strong> · Kelgan:{' '}
                <strong className="text-emerald-400">{liveCounts.present}</strong> · Sababli:{' '}
                <strong className="text-amber-300">{liveCounts.excused}</strong> · Sababsiz:{' '}
                <strong className="text-rose-400">{liveCounts.unexcused}</strong> · Kechikdi:{' '}
                <strong className="text-cyan-300">{liveCounts.late}</strong>
              </span>
            </div>

            <button
              type="button"
              onClick={markAllPresent}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 font-bold shrink-0"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Barchasini Kelgan belgilash</span>
            </button>
          </div>

          {/* Student List */}
          {students.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 border border-white/10 rounded-2xl">
              {selectedClass} sinfida faol o‘quvchilar ro‘yxati bo‘sh.
            </div>
          ) : (
            <div className="space-y-2.5">
              {students.map((student, idx) => {
                const current = marks[student.id] || { status: 'present' as AttendanceStatus, note: '' };
                return (
                  <div
                    key={student.id}
                    className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-white/5 text-slate-300 font-mono text-xs flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">{student.fullName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {student.className} {student.studentCode ? `· ${student.studentCode}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <div className="grid grid-cols-4 gap-1.5">
                        {STATUS_OPTIONS.map((opt) => {
                          const isSelected = current.status === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setStudentStatus(student.id, opt.value)}
                              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                                isSelected ? opt.activeClass : 'bg-[#080F24] border-white/10 text-slate-300 hover:bg-white/5'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>

                      <input
                        type="text"
                        value={current.note}
                        onChange={(e) => setStudentNote(student.id, e.target.value)}
                        placeholder="Izoh..."
                        className="px-2.5 py-1.5 rounded-xl bg-[#080F24] border border-white/10 text-xs text-white placeholder-slate-500 sm:w-36"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <input
              type="text"
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
              placeholder="Umumiy dars davomati izohi (ixtiyoriy)..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-xs text-white placeholder-slate-500"
            />
            <button
              type="submit"
              disabled={saving || students.length === 0}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white text-xs font-extrabold shadow-lg transition-all disabled:opacity-60"
            >
              {saving
                ? 'Saqlanmoqda...'
                : existingSessionId
                ? 'Davomatni yangilash'
                : 'Davomatni saqlash'}
            </button>
          </div>
        </form>
      ) : (
        /* History View */
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-bold text-white">Saqlangan davomat sessiyalari</h3>
          {sessions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">Hozircha davomat tarixi mavjud emas.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-3">Sana</th>
                    <th className="py-3 px-3">Sinf</th>
                    <th className="py-3 px-3">Dars</th>
                    <th className="py-3 px-3">O‘qituvchi</th>
                    <th className="py-3 px-3">Holat (K / S / SS / Kch)</th>
                    <th className="py-3 px-3 text-right">Amal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-200">
                  {sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-white/[0.03]">
                      <td className="py-3 px-3 font-mono whitespace-nowrap">{s.sessionDate}</td>
                      <td className="py-3 px-3 font-bold text-cyan-300">{s.className}</td>
                      <td className="py-3 px-3">{s.lessonNumber}-dars {s.subject ? `· ${s.subject}` : ''}</td>
                      <td className="py-3 px-3 text-slate-300">{s.teacherName}</td>
                      <td className="py-3 px-3 font-mono">
                        <span className="text-emerald-400">{s.summary?.present ?? 0}</span> /{' '}
                        <span className="text-amber-300">{s.summary?.excused ?? 0}</span> /{' '}
                        <span className="text-rose-400">{s.summary?.unexcused ?? 0}</span> /{' '}
                        <span className="text-cyan-300">{s.summary?.late ?? 0}</span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedClass(s.className);
                            setSelectedDate(s.sessionDate);
                            setLessonNumber(s.lessonNumber);
                            setActiveView('mark');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/35 border border-blue-500/30 text-blue-300 font-bold"
                        >
                          Ko‘rish / Tahrirlash
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
