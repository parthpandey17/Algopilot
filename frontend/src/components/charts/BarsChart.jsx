import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { themeColors } from '../../lib/themeColors.js';
// Vertical bars. `colorBy` can map a datum -> color (e.g. confidence band per bar).
export default function BarsChart({ data, xKey = 'label', yKey = 'value', color, colorBy, xInterval = 0 }) {
  const c = themeColors();
  return (
    <BarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -12 }}>
      <CartesianGrid stroke={c.line} strokeDasharray="3 3" vertical={false} />
      <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: c.muted }} tickLine={false} axisLine={{ stroke: c.line }} interval={xInterval} />
      <YAxis tick={{ fontSize: 11, fill: c.muted }} tickLine={false} axisLine={false} width={40} />
      <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: 10, border: `1px solid ${c.line}`, fontSize: 12 }} />
      <Bar dataKey={yKey} radius={[4, 4, 0, 0]} fill={color || c.brand}>
        {colorBy && data.map((d, i) => <Cell key={i} fill={colorBy(d)} />)}
      </Bar>
    </BarChart>
  );
}
