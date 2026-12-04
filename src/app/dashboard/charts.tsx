'use client';

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

/**
 * Graphes sobres du tableau de bord (Recharts). Palette catégorielle validée (daltonisme, contraste),
 * attribuée dans un ordre fixe ; couleurs portées par des variables CSS pour le mode sombre.
 */

const AXIS = { fontSize: 12, fill: 'var(--mute)' };
const TOOLTIP_STYLE = { background: 'var(--background)', border: '1px solid var(--line)', borderRadius: 6, color: 'var(--foreground)' };

export interface SeriesDef {
  key: string;
  label: string;
  /** Variable CSS de la couleur, ex. var(--chart-1) */
  color: string;
}

interface StackedMonthsProps {
  data: Record<string, string | number>[];
  series: SeriesDef[];
}

/** Barres empilées par mois, une couleur par série, avec légende. */
export function StackedMonthsChart({ data, series }: Readonly<StackedMonthsProps>) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="0" />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={{ stroke: 'var(--line)' }} />
        <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'var(--foam)' }} />
        <Legend
          wrapperStyle={{ fontSize: 12 }}
          itemSorter={(item) => series.findIndex((s) => s.key === item.dataKey)}
          formatter={(value) => <span style={{ color: 'var(--foreground)' }}>{value}</span>}
        />
        {series.map((s) => (
          <Bar key={s.key} dataKey={s.key} name={s.label} stackId="a" isAnimationActive={false} fill={s.color} stroke="var(--background)" strokeWidth={1} maxBarSize={36} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

interface RankedBarsProps {
  data: { label: string; value: number }[];
  unit: string;
}

/** Classement horizontal, une seule teinte : la longueur porte l'information. */
export function RankedBarsChart({ data, unit }: Readonly<RankedBarsProps>) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(120, data.length * 36 + 24)}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 36, left: 0, bottom: 0 }}>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="label" width={140} tick={AXIS} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'var(--foam)' }} formatter={(v) => [`${String(v)} ${unit}`, '']} />
        <Bar dataKey="value" isAnimationActive={false} fill="var(--chart-1)" radius={[0, 4, 4, 0]} maxBarSize={22} label={{ position: 'right', fontSize: 12, fill: 'var(--foreground)' }} />
      </BarChart>
    </ResponsiveContainer>
  );
}
