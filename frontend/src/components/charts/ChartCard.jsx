import { ResponsiveContainer } from 'recharts';
import { Card, CardHeader, CardBody } from '../ui/Card.jsx';
// Frame + responsive sizing for any chart. Keeps a consistent height + header style.
export default function ChartCard({ title, subtitle, right, height = 260, children }) {
  return (
    <Card>
      <CardHeader title={title} subtitle={subtitle} right={right} />
      <CardBody>
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer>{children}</ResponsiveContainer>
        </div>
      </CardBody>
    </Card>
  );
}
