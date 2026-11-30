import React, { useState, useEffect } from 'react';
import { MapPin, Send, CheckCircle2, AlertCircle, Building2, User, ExternalLink } from 'lucide-react';
import { TelegramIcon } from '../components/TelegramIcon.tsx';
import { formatTelegramUrl, formatTelegramHandle } from '../utils/telegram.ts';

export const ContactPage: React.FC = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    subject: '',
    message: '',
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [school, setSchool] = useState<any>(null);

  useEffect(() => {
    fetch('/api/school')
      .then((res) => res.json())
      .then((data) => {
        if (data.school) setSchool(data.school);
      })
      .catch((err) => console.error(err));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(null);
    setError(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Xatolik yuz berdi');

      setSuccess(
        data.message || "Murojaatingiz muvaffaqiyatli qabul qilindi! Maktab ma'muriyati tez orada ko‘rib chiqadi."
      );
      setFormData({
        fullName: '',
        phone: '',
        email: '',
        subject: '',
        message: '',
      });
    } catch (err: any) {
      setError(err.message || 'Xabar yuborishda xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="glass-panel rounded-3xl p-8 sm:p-12 text-white">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-bold bg-blue-500/15 text-cyan-300 border border-blue-400/25">
            <Building2 className="w-3.5 h-3.5" />
            <span>Rasmiy aloqa bo‘limi</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">Aloqa va murojaat</h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
            Maktabimiz ma‘muriyatiga savol, taklif yoki murojaatlaringiz bo‘lsa, quyidagi shakl orqali to‘g‘ridan-to‘g‘ri xabar yuborishingiz mumkin.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <div className="glass-card rounded-3xl p-8 space-y-6">
            <h3 className="text-xl font-extrabold text-white">Maktab ma‘lumotlari</h3>

            <div className="space-y-5 text-sm">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-400 border border-blue-400/25 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-white">Maktab manzili:</div>
                  <div className="text-slate-300 mt-0.5 leading-relaxed">
                    88GG+522, Katput qishlog‘i, Farg‘ona viloyati, O‘zbekiston
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-400/25 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-white">Maktab direktori:</div>
                  <div className="text-slate-200 mt-0.5 font-semibold">Sheraliyev Axrorbek</div>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-400 border border-violet-400/25 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-white">Direktor o‘rinbosari:</div>
                  <div className="text-slate-200 mt-0.5 font-semibold">Boymatov To‘lqinjon</div>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-400/25 flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-white">Loyiha yaratuvchisi:</div>
                  <div className="text-amber-300 mt-0.5 font-bold">Karimjonov Shuhratjon</div>
                </div>
              </div>

              <div className="flex items-start gap-4 pt-3 border-t border-white/10">
                <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 border border-sky-400/25 flex items-center justify-center shrink-0">
                  <TelegramIcon className="w-5 h-5 text-sky-400" />
                </div>
                <div className="flex-1">
                  <div className="font-bold text-white">Rasmiy Telegram kanal:</div>
                  <div className="mt-1">
                    <a
                      href={formatTelegramUrl(school?.telegramChannel)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 font-bold text-xs border border-sky-400/25 transition-all"
                    >
                      <span>{formatTelegramHandle(school?.telegramChannel)}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 text-xs text-slate-400 leading-relaxed">
              Maktab yangiliklari va tezkor xabarlarni kuzatish uchun rasmiy Telegram kanalimizga a‘zo bo‘ling. Shaxsiy murojaat va savollar uchun onlayn shakldan foydalaning.
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 glass-panel rounded-3xl p-8 sm:p-10 space-y-6">
          <div>
            <h3 className="text-2xl font-extrabold text-white">Murojaat yuborish</h3>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Barcha yuborilgan murojaatlar maktab ma‘muriyati administrator paneliga to‘g‘ridan-to‘g‘ri yetib boradi.
            </p>
          </div>

          {success && (
            <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-sm flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
              <span>{success}</span>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-sm flex items-center gap-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Ism va familiyangiz *
                </label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="Ismingizni kiriting"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#070D1F]/80 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Telefon raqamingiz *
                </label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+998 90 123 45 67"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#070D1F]/80 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Elektron pochta (ixtiyoriy)
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="email@misol.uz"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#070D1F]/80 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Mavzu
                </label>
                <input
                  type="text"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="Dars jadvali, taklif..."
                  className="w-full px-4 py-2.5 rounded-xl bg-[#070D1F]/80 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Murojaat matni *
              </label>
              <textarea
                required
                rows={5}
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="Savol yoki taklifingizni bayon eting..."
                className="w-full px-4 py-2.5 rounded-xl bg-[#070D1F]/80 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 ${
                loading ? 'opacity-70 cursor-not-allowed' : ''
              }`}
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Murojaatni yuborish</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
