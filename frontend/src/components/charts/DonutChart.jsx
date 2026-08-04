import { PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { themeColors } from '../../lib/themeColors.js';
// Donut for a small categorical split (e.g. easy/medium/hard).
export default function DonutChart({ data, nameKey = 'name', valueKey = 'value', colors }) {
  const c = themeColors();
  const palette = colors || [c.strong, c.stretch, c.weak, c.brand];
  return (
    <PieChart>
      <Pie data={data} dataKey={valueKey} nameKey={nameKey} innerRadius="58%" outerRadius="85%" paddingAngle={2} stroke="none">
        {data.map((_, i) => <Cell key={i} fill={palette[i % palette.length]} />)}
      </Pie>
      <Tooltip contentStyle={{ borderRadius: 10, border: `1px solid ${c.line}`, fontSize: 12 }} />
      <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
    </PieChart>
  );
}
