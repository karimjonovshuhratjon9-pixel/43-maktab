import React, { useState } from 'react';
import { Bell, Send, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { NotificationType } from '../../types/index.ts';

export const AdminNotifications: React.FC = () => {
  const { authFetch } = useAuth();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<NotificationType>('announcement');
  const [linkModule, setLinkModule] = useState('dashboard');
  const [sending, setSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setSentSuccess(false);
    try {
      const res = await authFetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, message, type, linkModule }),
      });
      if (res.ok) {
        setSentSuccess(true);
        setTitle('');
        setMessage('');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
          <Bell className="w-6 h-6 text-cyan-400" />
          <span>Bildirishnoma Yuborish</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Barcha o‘quvchilar va platforma foydalanuvchilariga tezkor bildirishnoma yuboring
        </p>
      </div>

      <form onSubmit={handleSubmit} className="glass-panel rounded-3xl p-6 space-y-4 text-xs">
        {sentSuccess && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Bildirishnoma barcha foydalanuvchilarga yuborildi.</span>
          </div>
        )}

        <div>
          <label className="block text-slate-300 font-semibold mb-1">Sarlavha *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Masalan: Ertaga Zakovat musobaqasi bo‘lib o‘tadi"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Turi</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as NotificationType)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
            >
              <option value="announcement">E’lon</option>
              <option value="event">Tadbir</option>
              <option value="library">Kutubxona</option>
              <option value="report">Report</option>
              <option value="voice">Student Voice</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Havola bo‘limi</label>
            <select
              value={linkModule}
              onChange={(e) => setLinkModule(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
            >
              <option value="dashboard">Dashboard</option>
              <option value="events">Event Center</option>
              <option value="library">Digital Library</option>
              <option value="reports">Smart Report</option>
              <option value="voice">Student Voice</option>
              <option value="digital-reports">Digital Report</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-slate-300 font-semibold mb-1">Xabar matni *</label>
          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#080F24] border border-white/10 text-white"
          />
        </div>

        <button
          type="submit"
          disabled={sending}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold inline-flex items-center gap-2"
        >
          <Send className="w-4 h-4" />
          <span>{sending ? 'Yuborilmoqda...' : 'Bildirishnomani yuborish'}</span>
        </button>
      </form>
    </div>
  );
};
