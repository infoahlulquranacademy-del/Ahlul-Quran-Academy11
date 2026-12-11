import React from 'react';

interface BarChartProps {
  values: number[];
  labels: string[];
  color: string;
  formatValue?: (v: number) => string;
}

export const BarChart: React.FC<BarChartProps> = ({
  values,
  labels,
  color,
  formatValue = (v) => String(v),
}) => {
  const max = Math.max(...values, 1);
  const slotW = 320 / Math.max(values.length, 1);

  return (
    <svg viewBox="0 0 320 150" className="w-full">
      {values.map((val, i) => {
        const h = (val / max) * 95;
        const x = i * slotW + 10;
        const w = Math.max(slotW - 20, 8);
        const cx = i * slotW + slotW / 2;
        return (
          <g key={`${labels[i]}-${i}`}>
            <rect x={x} y={115 - h} width={w} height={h} rx={6} fill={color} />
            <text
              x={cx}
              y={108 - h}
              textAnchor="middle"
              fontSize="10"
              fill="#5b6b8f"
              className="tabular-nums"
            >
              {formatValue(val)}
            </text>
            <text x={cx} y={135} textAnchor="middle" fontSize="11" fill="#5b6b8f">
              {labels[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

interface DonutChartProps {
  items: Array<[string, number]>;
}

const DONUT_COLORS = ['#0b1b3d', '#d4a437', '#3a63c9', '#16905f', '#8b5cf6'];

export const DonutChart: React.FC<DonutChartProps> = ({ items }) => {
  const total = items.reduce((sum, [, count]) => sum + count, 0) || 1;
  let offset = 0;

  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg viewBox="0 0 42 42" width="130" height="130" className="shrink-0">
        <circle cx="21" cy="21" r="15.9" fill="none" stroke="#e4e8f0" strokeWidth="6" />
        {items.map(([label, count], idx) => {
          const pct = (count / total) * 100;
          const dashOffset = 25 - offset;
          offset += pct;
          return (
            <circle
              key={label}
              cx="21"
              cy="21"
              r="15.9"
              fill="none"
              stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
              strokeWidth="6"
              strokeDasharray={`${pct} ${100 - pct}`}
              strokeDashoffset={dashOffset}
            />
          );
        })}
      </svg>
      <div className="grid gap-1.5 text-sm">
        {items.map(([label, count], idx) => (
          <div key={label} className="flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]"
              style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
            />
            <span className="text-[#1d2b53]">{label}</span>
            <b className="tabular-nums text-[#0b1b3d]">{count}</b>
          </div>
        ))}
      </div>
    </div>
  );
};
