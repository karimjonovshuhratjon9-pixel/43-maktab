import React, { useState } from 'react';
import { BarChart3 } from 'lucide-react';

export interface ChartDatum {
  label: string;
  value: number;
  color?: string;
}

const DEFAULT_PALETTE = ['#3B82F6', '#8B5CF6', '#06B6D4', '#10B981', '#F59E0B', '#EC4899'];

interface BaseChartProps {
  title: string;
  subtitle?: string;
  data: ChartDatum[];
  emptyMessage?: string;
}

const EmptyChartState: React.FC<{ message: string }> = ({ message }) => (
  <div className="h-52 flex flex-col items-center justify-center text-center px-4 rounded-2xl bg-white/[0.02] border border-dashed border-white/10">
    <BarChart3 className="w-7 h-7 text-slate-500 mb-2" />
    <p className="text-xs text-slate-400 max-w-xs leading-relaxed">{message}</p>
  </div>
);

export const PulseBarChart: React.FC<BaseChartProps> = ({
  title,
  subtitle,
  data,
  emptyMessage = "Hozircha grafik uchun ma'lumotlar kiritilmagan.",
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const maxValue = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-bold text-white">{title}</h3>
          {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="text-right text-xs font-mono tabular-nums text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-2.5 py-1 rounded-lg">
            {data[hoveredIdx].label}: {data[hoveredIdx].value}
          </div>
        )}
      </div>

      {data.length === 0 || total === 0 ? (
        <EmptyChartState message={emptyMessage} />
      ) : (
        <div className="space-y-4">
          <div className="h-52 flex items-end gap-3 pt-4 px-1" role="img" aria-label={title}>
            {data.map((item, idx) => {
              const pct = Math.max(6, Math.round((item.value / maxValue) * 100));
              const color = item.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];
              const isHovered = hoveredIdx === idx;
              return (
                <button
                  key={item.label}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  className="flex-1 h-full flex flex-col justify-end items-center group focus:outline-none min-w-0"
                >
                  <span className="text-[11px] font-mono tabular-nums text-slate-300 mb-1.5">
                    {item.value}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end bg-white/[0.03] rounded-t-xl overflow-hidden border border-white/5">
                    <div
                      className="w-full rounded-t-lg transition-all duration-300"
                      style={{
                        height: `${pct}%`,
                        background: `linear-gradient(180deg, ${color}, ${color}99)`,
                        opacity: hoveredIdx === null || isHovered ? 1 : 0.45,
                      }}
                    />
                  </div>
                  <span
                    className="mt-2 text-[11px] text-slate-400 group-hover:text-white truncate max-w-full"
                    title={item.label}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-2 border-t border-white/5 text-[11px] text-slate-400">
            {data.map((item, idx) => (
              <div key={item.label} className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: item.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length] }}
                />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const PulseDonutChart: React.FC<BaseChartProps & { centerLabel?: string }> = ({
  title,
  subtitle,
  data,
  centerLabel = 'Jami',
  emptyMessage = "Hozircha taqsimot ma'lumotlari mavjud emas.",
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const nonZero = data.filter((d) => d.value > 0);
  const total = nonZero.reduce((sum, d) => sum + d.value, 0);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-white">{title}</h3>
        {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
      </div>

      {total === 0 ? (
        <EmptyChartState message={emptyMessage} />
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 144 144" className="w-full h-full -rotate-90" role="img" aria-label={title}>
              <circle
                cx="72"
                cy="72"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="16"
              />
              {nonZero.map((item, idx) => {
                const fraction = item.value / total;
                const strokeLength = fraction * circumference;
                const offset = -cumulative * circumference;
                cumulative += fraction;
                const color = item.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];
                return (
                  <circle
                    key={item.label}
                    cx="72"
                    cy="72"
                    r={radius}
                    fill="none"
                    stroke={color}
                    strokeWidth={hoveredIdx === idx ? '19' : '16'}
                    strokeDasharray={`${strokeLength} ${circumference}`}
                    strokeDashoffset={offset}
                    className="transition-all duration-200 cursor-pointer"
                    opacity={hoveredIdx === null || hoveredIdx === idx ? 1 : 0.4}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-2xl font-extrabold text-white tabular-nums">
                {hoveredIdx !== null && nonZero[hoveredIdx] ? nonZero[hoveredIdx].value : total}
              </span>
              <span className="text-[11px] text-slate-400 max-w-[84px] truncate">
                {hoveredIdx !== null && nonZero[hoveredIdx] ? nonZero[hoveredIdx].label : centerLabel}
              </span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-2">
            {nonZero.map((item, idx) => {
              const color = item.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];
              const pct = Math.round((item.value / total) * 100);
              return (
                <div
                  key={item.label}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-white/[0.02] hover:bg-white/[0.05] transition-colors cursor-default"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                    <span className="text-slate-300 truncate">{item.label}</span>
                  </div>
                  <span className="font-mono tabular-nums text-white ml-3 shrink-0">
                    {item.value} <span className="text-slate-500">({pct}%)</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const PulseLineChart: React.FC<BaseChartProps> = ({
  title,
  subtitle,
  data,
  emptyMessage = "Hozircha dinamik ko'rsatkichlar mavjud emas.",
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  const width = 460;
  const height = 160;
  const padX = 24;
  const padY = 18;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const points = data.map((d, idx) => {
    const x = data.length === 1 ? width / 2 : padX + (idx / (data.length - 1)) * plotW;
    const y = padY + plotH - (d.value / maxVal) * plotH;
    return { x, y, ...d };
  });

  const linePath = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${height - padY} L ${points[0].x} ${height - padY} Z`
      : '';

  return (
    <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-bold text-white">{title}</h3>
          {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        {hoveredIdx !== null && points[hoveredIdx] && (
          <div className="text-xs font-mono tabular-nums text-violet-300 bg-violet-500/10 border border-violet-500/20 px-2.5 py-1 rounded-lg">
            {points[hoveredIdx].label}: {points[hoveredIdx].value}
          </div>
        )}
      </div>

      {data.length === 0 || total === 0 ? (
        <EmptyChartState message={emptyMessage} />
      ) : (
        <div className="space-y-3">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible" role="img" aria-label={title}>
            <defs>
              <linearGradient id="pulseLineFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.0" />
              </linearGradient>
            </defs>
            {[0, 0.5, 1].map((ratio) => {
              const y = padY + plotH * ratio;
              return (
                <line
                  key={ratio}
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray="4 4"
                />
              );
            })}
            {areaPath && <path d={areaPath} fill="url(#pulseLineFill)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {points.map((p, idx) => (
              <g key={p.label}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={hoveredIdx === idx ? 6 : 4}
                  fill="#0B132B"
                  stroke="#38BDF8"
                  strokeWidth="2.5"
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            ))}
          </svg>
          <div className="flex items-center justify-between text-[11px] text-slate-400 px-2">
            {data.map((d) => (
              <span key={d.label} className="truncate max-w-[72px] text-center" title={d.label}>
                {d.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
