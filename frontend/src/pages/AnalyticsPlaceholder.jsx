import { PageHeader, EmptyState } from '../components/ui';
import { BarChart2 } from 'lucide-react';

export default function Analytics() {
  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" description="Deep dive into your coding performance" />
      <EmptyState
        icon={BarChart2}
        title="Detailed analytics coming soon"
        description="Full analytics dashboard with all metrics and insights."
      />
    </div>
  );
}
