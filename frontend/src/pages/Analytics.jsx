import { useQuery } from '@tanstack/react-query';
import { profileApi } from '../services/api';
import { PageHeader, LoadingSpinner, EmptyState } from '../components/ui';
import { BarChart2 } from 'lucide-react';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
  LineChart, Line, Legend
} from 'recharts';

const COLORS = ['#4169f5', '#8b5cf6', '#22c55e', '#f97316', '#ef4444', '#06b6d4', '#ec4899', '#84cc16'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-white border border-gray-100 rounded-xl shadow-card p-3 text-xs">
        <p className="font-medium text-gray-700 mb-1">{label}</p>
        {payload.map(p => <p key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</p>)}
      </div>
    );
  }
  return null;
};

export default function Analytics() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => profileApi.getDashboard(),
    select: r => r.data,
  });

  if (isLoading) return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>;
  if (!data) return <EmptyState icon={BarChart2} title="No data" description="Link your profiles first." />;

  const { profile, topicDistribution, cfRatingHistory, lcRatingHistory, progressChart } = data;

  // Topic distribution for bar chart
  const topicData = Object.entries(topicDistribution || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([topic, count]) => ({ topic: topic.slice(0, 15), count }));

  // Difficulty donut data
  const diffData = [
    { name: 'Easy', value: profile.lcEasySolved, color: '#22c55e' },
    { name: 'Medium', value: profile.lcMediumSolved, color: '#f97316' },
    { name: 'Hard', value: profile.lcHardSolved, color: '#ef4444' },
  ].filter(d => d.value > 0);

  // CF rating history
  const cfHistory = (cfRatingHistory || []).slice(-20).map(r => ({
    date: new Date(r.date).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
    rating: r.rating,
  }));

  // Progress over time
  const progress = (progressChart || []).slice(-30).map(s => ({
    date: new Date(s.date).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
    Total: s.total,
  }));

  // Radar for topic coverage
  const topTopics = Object.entries(topicDistribution || {}).slice(0, 8).map(([topic, count]) => ({
    topic: topic.slice(0, 12),
    count,
  }));

  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" description="Deep dive into your coding performance" />

      {/* Topic distribution */}
      {topicData.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Top Topics Practiced</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={topicData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <YAxis dataKey="topic" type="category" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} width={90} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                {topicData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Difficulty breakdown */}
        {diffData.length > 0 && (
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Difficulty Breakdown</h3>
            <div className="space-y-3">
              {diffData.map(d => (
                <div key={d.name}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="font-medium" style={{ color: d.color }}>{d.name}</span>
                    <span className="text-gray-600">{d.value}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${(d.value / profile.lcTotalSolved) * 100}%`, background: d.color }} />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-4">Total: {profile.lcTotalSolved} problems</p>
          </div>
        )}

        {/* Topic Radar */}
        {topTopics.length > 0 && (
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Topic Coverage Radar</h3>
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={topTopics}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="topic" tick={{ fontSize: 10, fill: '#64748b' }} />
                <Radar name="Solved" dataKey="count" stroke="#4169f5" fill="#4169f5" fillOpacity={0.15} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* CF Rating History */}
      {cfHistory.length > 1 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Codeforces Rating History</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={cfHistory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="rating" stroke="#8b5cf6" strokeWidth={2.5} dot={{ fill: '#8b5cf6', r: 3 }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Progress over time */}
      {progress.length > 1 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">LeetCode Problems Over Time</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={progress}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="Total" stroke="#4169f5" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {!cfHistory.length && !topicData.length && (
        <EmptyState
          icon={BarChart2}
          title="No analytics yet"
          description="Sync your profile to see detailed analytics."
        />
      )}
    </div>
  );
}
