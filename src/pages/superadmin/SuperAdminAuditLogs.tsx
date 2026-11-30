import React, { useCallback, useEffect, useState } from 'react';
import { ScrollText, Search, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { AuditLogEntry } from '../../types/index.ts';

export const SuperAdminAuditLogs: React.FC = () => {
  const { authFetch } = useAuth();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [roleFilter, setRoleFilter] = useState('Hammasi');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter !== 'Hammasi') params.set('role', roleFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await authFetch(`/api/super-admin/audit-logs?${params.toString()}`);
      if (res.ok) setLogs(await res.json());
    } finally {
      setLoading(false);
    }
  }, [authFetch, roleFilter, search]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
            <ScrollText className="w-6 h-6 text-amber-400" />
            <span>Xavfsizlik Audit Jurnali</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Barcha muhim tizim amallari (rol o‘zgarishlari, admin tayinlash, davomat tahriri, hisobotlar) o‘zgarmas jurnalga yoziladi
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold self-start">
          <ShieldCheck className="w-4 h-4" />
          <span>O‘zgarmas (Immutable Ledger)</span>
        </span>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 text-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Foydalanuvchi, amal yoki tafsilot bo‘yicha qidirish..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white sm:w-48"
        >
          <option value="Hammasi">Barcha rollar</option>
          <option value="super_admin">super_admin</option>
          <option value="admin">admin</option>
          <option value="teacher">teacher</option>
          <option value="student">student</option>
          <option value="system">system</option>
        </select>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Audit yozuvlari yuklanmoqda...</div>
      ) : logs.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-xs text-slate-400">
          Mos keluvchi audit yozuvlari topilmadi.
        </div>
      ) : (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Vaqt</th>
                  <th className="py-3 px-4">Ijrochi</th>
                  <th className="py-3 px-4">Rol</th>
                  <th className="py-3 px-4">Harakat</th>
                  <th className="py-3 px-4">Tafsilotlar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('uz-UZ')}
                    </td>
                    <td className="py-3 px-4 font-bold text-white">@{log.actorUsername}</td>
                    <td className="py-3 px-4 font-mono text-cyan-300">{log.actorRole}</td>
                    <td className="py-3 px-4 font-mono text-amber-300">{log.action}</td>
                    <td className="py-3 px-4 text-slate-300">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
