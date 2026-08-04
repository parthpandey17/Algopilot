import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { themeColors } from '../../lib/themeColors.js';
// Line trend (e.g. rating over contests, monthly submissions).
export default function TrendLineChart({ data, xKey = 'bucket', yKey = 'count', color }) {
  const c = themeColors();
  return (
    <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -12 }}>
      <CartesianGrid stroke={c.line} strokeDasharray="3 3" vertical={false} />
      <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: c.muted }} tickLine={false} axisLine={{ stroke: c.line }} minTickGap={24} />
      <YAxis tick={{ fontSize: 11, fill: c.muted }} tickLine={false} axisLine={false} width={40} />
      <Tooltip contentStyle={{ borderRadius: 10, border: `1px solid ${c.line}`, fontSize: 12 }} />
      <Line type="monotone" dataKey={yKey} stroke={color || c.brand} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
    </LineChart>
  );
}
