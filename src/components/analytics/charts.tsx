"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

/** Single-series charts: one hue that reads on both themes, recessive grid, hover tooltips. */
const SERIES = "#338ced";
const AXIS = { stroke: "var(--chart-axis)", fontSize: 12 };
const GRID = "var(--chart-grid)";

function Tip({ active, payload, label, unit }: { active?: boolean; payload?: { value: number }[]; label?: string; unit: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-white/10 bg-night-900/95 px-3 py-2 text-xs shadow-xl">
      <p className="text-slate-400">{label}</p>
      <p className="font-semibold text-white">
        {payload[0]!.value} {unit}
      </p>
    </div>
  );
}

export function ActivityOverTime({ data }: { data: { hour: string; count: number }[] }) {
  return (
    <div className="h-64" role="img" aria-label="Events recorded per hour">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={SERIES} stopOpacity={0.35} />
              <stop offset="1" stopColor={SERIES} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="hour" tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
          <Tooltip content={<Tip unit="events" />} cursor={{ stroke: "var(--chart-cursor)" }} />
          <Area type="monotone" dataKey="count" stroke={SERIES} strokeWidth={2} fill="url(#area)" activeDot={{ r: 5, stroke: "var(--color-night-950)", strokeWidth: 2 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HorizontalBars({ data, unit, label }: { data: { name: string; count: number }[]; unit: string; label: string }) {
  const height = Math.max(120, data.length * 34 + 20);
  return (
    <div style={{ height }} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 24, left: 8, bottom: 0 }} barCategoryGap={6}>
          <CartesianGrid stroke={GRID} horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="name" width={130} tick={{ ...AXIS, fill: "var(--chart-label)" }} tickLine={false} axisLine={false} />
          <Tooltip content={<Tip unit={unit} />} cursor={{ fill: "var(--chart-band)" }} />
          <Bar dataKey="count" fill={SERIES} radius={[0, 4, 4, 0]} maxBarSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
