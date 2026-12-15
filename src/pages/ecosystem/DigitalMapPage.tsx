import React, { useState } from 'react';
import { MapPin, Search, Compass, Info } from 'lucide-react';

interface MapZone {
  id: string;
  name: string;
  category: 'IT & Media' | "Ta'lim" | 'Infratuzilma' | "Ma'muriyat";
  floor: string;
  roomCode: string;
  description: string;
  capacity: string;
  x: number;
  y: number;
  w: number;
  h: number;
  accent: string;
}

const SCHOOL_ZONES: MapZone[] = [
  {
    id: 'it-lab',
    name: 'Informatika va raqamli ta’lim xonasi',
    category: 'IT & Media',
    floor: '2-qavat',
    roomCode: '204-xona',
    description: 'Informatika darslari, elektron testlar va raqamli ta’lim mashg‘ulotlari o‘tkaziladigan zamonaviy sinf xonasi.',
    capacity: '24 ta ish o‘rni',
    x: 40,
    y: 45,
    w: 220,
    h: 110,
    accent: '#38BDF8',
  },
  {
    id: 'library',
    name: 'Raqamli Kutubxona',
    category: 'IT & Media',
    floor: '2-qavat',
    roomCode: '201-xona',
    description: 'Badiiy va ilmiy adabiyotlar hamda Digital Library terminallari joylashgan sokin o‘quv hududi.',
    capacity: '40 o‘rin',
    x: 280,
    y: 45,
    w: 200,
    h: 110,
    accent: '#10B981',
  },
  {
    id: 'assembly',
    name: 'Faollar zali',
    category: 'Infratuzilma',
    floor: '1-qavat',
    roomCode: '110-zal',
    description: 'Zakovat ligasi, ma’naviy tadbirlar, konferensiyalar va ota-onalar yig‘ilishlari zali.',
    capacity: '180 o‘rin',
    x: 500,
    y: 45,
    w: 220,
    h: 110,
    accent: '#8B5CF6',
  },
  {
    id: 'admin-wing',
    name: "Ma'muriyat va Direktorat",
    category: "Ma'muriyat",
    floor: '1-qavat',
    roomCode: '101–103',
    description: "Maktab direktori, Direktor o‘rinbosarlari va o‘quv bo‘limi qabulxonasi.",
    capacity: 'Ma’muriy blok',
    x: 40,
    y: 205,
    w: 190,
    h: 115,
    accent: '#F59E0B',
  },
  {
    id: 'classrooms',
    name: 'O‘quv sinf xonalari (1A–11A)',
    category: "Ta'lim",
    floor: '1–2-qavatlar',
    roomCode: '104–218',
    description: '23 ta sinf uchun matematika, fizika, ona tili, ingliz tili va tabiiy fanlar kabinetlari.',
    capacity: '23 ta sinf',
    x: 250,
    y: 205,
    w: 230,
    h: 115,
    accent: '#3B82F6',
  },
  {
    id: 'canteen',
    name: 'Oshxona',
    category: 'Infratuzilma',
    floor: '1-qavat',
    roomCode: 'G-blok',
    description: 'O‘quvchilar va pedagoglar uchun issiq ovqat va tanaffus hududi.',
    capacity: '80 o‘rin',
    x: 500,
    y: 205,
    w: 105,
    h: 115,
    accent: '#EC4899',
  },
  {
    id: 'sport-hall',
    name: 'Sport zali',
    category: 'Infratuzilma',
    floor: 'Sport bloki',
    roomCode: 'S-1',
    description: 'Voleybol, basketbol, mini-futbol va jismoniy tarbiya mashg‘ulotlari majmuasi.',
    capacity: 'Katta zal',
    x: 620,
    y: 205,
    w: 100,
    h: 115,
    accent: '#22C55E',
  },
];

export const DigitalMapPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('Hammasi');
  const [selectedZone, setSelectedZone] = useState<MapZone>(SCHOOL_ZONES[0]);

  const categories = ['Hammasi', 'IT & Media', "Ta'lim", 'Infratuzilma', "Ma'muriyat"];

  const filteredZones = SCHOOL_ZONES.filter((z) => {
    if (category !== 'Hammasi' && z.category !== category) return false;
    const q = search.trim().toLowerCase();
    if (
      q &&
      !z.name.toLowerCase().includes(q) &&
      !z.roomCode.toLowerCase().includes(q) &&
      !z.description.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-cyan-400">
            INTERAKTIV MAKTAB SXEMASI VA JOYLASHUV
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2.5">
            <MapPin className="w-7 h-7 text-cyan-400" />
            <span>Digital Map</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            43-maktab hududidagi asosiy o‘quv va raqamli zonalarning interaktiv yo‘riqnomasi.
          </p>
        </div>

        <div className="glass-surface-subtle rounded-2xl px-4 py-2.5 text-xs text-slate-300 flex items-center gap-2 self-start">
          <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>88GG+522, Katput qishlog‘i, Farg‘ona viloyati</span>
        </div>
      </div>

      {/* Honest Illustrative Notice */}
      <div className="glass-surface-subtle rounded-2xl px-4 py-3 text-xs text-slate-300 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <span>
          Quyidagi xarita o‘quvchilar va mehmonlarga qulaylik yaratish uchun tayyorlangan{' '}
          <strong className="text-white">tasavvuriy / namunaviy ichki bino sxemasi</strong>dir. Maktabning rasmiy geografik manzili: Katput qishlog‘i, 88GG+522.
        </span>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Xona yoki bo‘limni qidiring..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#080F24] border border-white/10 text-xs sm:text-sm text-white placeholder-slate-500"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                category === c ? 'bg-cyan-600 text-white' : 'glass-surface-subtle text-slate-300 hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive SVG Schematic */}
        <div className="lg:col-span-8 glass-panel rounded-3xl p-4 sm:p-6">
          <div className="text-[11px] font-mono text-slate-400 mb-3 flex items-center justify-between">
            <span>NAMUNAVIY KAMPUS SXEMASI · BOSIB KO‘RING</span>
            <span>43-MAKTAB</span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 760 365" className="w-full min-w-[540px] h-auto rounded-2xl bg-[#050A18] border border-white/10">
              {/* Central Corridor */}
              <rect x="28" y="170" width="704" height="22" rx="6" fill="rgba(255,255,255,0.04)" />
              <text x="380" y="185" textAnchor="middle" fill="#64748B" fontSize="10" fontFamily="monospace">
                ASOSIY YO‘LAK VA QAVATLAR O‘TISH HUDUDI
              </text>

              {SCHOOL_ZONES.map((zone) => {
                const isMatched = filteredZones.some((fz) => fz.id === zone.id);
                const isSelected = selectedZone.id === zone.id;
                return (
                  <g
                    key={zone.id}
                    onClick={() => setSelectedZone(zone)}
                    className="cursor-pointer transition-opacity"
                    opacity={isMatched ? 1 : 0.25}
                  >
                    <rect
                      x={zone.x}
                      y={zone.y}
                      width={zone.w}
                      height={zone.h}
                      rx="14"
                      fill={isSelected ? `${zone.accent}28` : 'rgba(15, 23, 46, 0.8)'}
                      stroke={isSelected ? zone.accent : 'rgba(255,255,255,0.14)'}
                      strokeWidth={isSelected ? '2.5' : '1.2'}
                    />
                    <text
                      x={zone.x + 14}
                      y={zone.y + 28}
                      fill={zone.accent}
                      fontSize="11"
                      fontFamily="monospace"
                      fontWeight="700"
                    >
                      {zone.roomCode}
                    </text>
                    <text
                      x={zone.x + 14}
                      y={zone.y + 54}
                      fill="#FFFFFF"
                      fontSize="12"
                      fontWeight="700"
                    >
                      {zone.name.length > 22 ? zone.name.slice(0, 21) + '…' : zone.name}
                    </text>
                    <text
                      x={zone.x + 14}
                      y={zone.y + 82}
                      fill="#94A3B8"
                      fontSize="10"
                    >
                      {zone.floor}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Selected Zone Details + Quick Directory */}
        <div className="lg:col-span-4 space-y-4">
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="text-xs font-mono" style={{ color: selectedZone.accent }}>
              {selectedZone.category} · {selectedZone.floor} · {selectedZone.roomCode}
            </div>
            <h2 className="text-lg font-extrabold text-white">{selectedZone.name}</h2>
            <p className="text-xs text-slate-300 leading-relaxed">{selectedZone.description}</p>
            <div className="pt-2 border-t border-white/10 text-xs text-slate-400">
              Sig‘imi / Turi: <span className="text-white font-semibold">{selectedZone.capacity}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4 space-y-2 max-h-64 overflow-y-auto">
            <div className="text-xs font-bold text-slate-300 px-1">Hududlar ro‘yxati</div>
            {filteredZones.map((zone) => (
              <button
                key={zone.id}
                type="button"
                onClick={() => setSelectedZone(zone)}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors flex items-center justify-between ${
                  selectedZone.id === zone.id
                    ? 'bg-cyan-500/15 border border-cyan-500/30 text-white'
                    : 'hover:bg-white/[0.04] text-slate-300'
                }`}
              >
                <span className="truncate font-semibold">{zone.name}</span>
                <span className="font-mono text-[11px] text-slate-400 shrink-0 ml-2">{zone.roomCode}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
