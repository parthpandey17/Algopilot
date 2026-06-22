import { useQuery, useMutation } from '@tanstack/react-query';
import { profileApi, aiApi } from '../services/api';
import { PageHeader, LoadingSpinner, EmptyState } from '../components/ui';
import { Trophy, TrendingUp, TrendingDown, Minus, Loader, Brain } from 'lucide-react';
import toast from 'react-hot-toast';
import { useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-white border border-gray-100 rounded-xl shadow-card p-3 text-xs">
        <p className="font-medium mb-1">{label}</p>
        {payload.map(p => <p key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</p>)}
      </div>
    );
  }
  return null;
};

export default function Contests() {
  const [platform, setPlatform] = useState('all');
  const [analysis, setAnalysis] = useState(null);

  const { data: contests, isLoading } = useQuery({
    queryKey: ['contests', platform],
    queryFn: () => profileApi.getContests(platform === 'all' ? undefined : platform),
    select: r => r.data,
  });

  const analyzeMutation = useMutation({
    mutationFn: () => aiApi.analyzeContests(),
    onSuccess: (res) => setAnalysis(res.data),
    onError: (err) => toast.error(err.message || 'Analysis failed'),
  });

  const cfContests = (contests || []).filter(c => c.platform === 'codeforces');
  const ratingChartData = cfContests
    .slice().reverse()
    .map(c => ({
      name: c.contestName?.slice(0, 20),
      Rating: c.newRating,
      Change: c.ratingChange,
    }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contest History"
        description="Track your competition performance over time"
        action={
          <button
            onClick={() => analyzeMutation.mutate()}
            disabled={analyzeMutation.isPending}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            {analyzeMutation.isPending ? <Loader className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
            AI Analyze
          </button>
        }
      />

      {/* AI Analysis */}
      {analysis && (
        <div className="card border-primary-100 bg-gradient-to-br from-primary-50/50 to-lavender-50/30">
          <div className="flex items-center gap-2 mb-4">
            <Brain className="w-5 h-5 text-primary-500" />
            <h3 className="font-semibold text-gray-900">AI Contest Analysis</h3>
            <span className={`badge ml-auto ${analysis.overallTrend === 'improving' ? 'badge-green' : analysis.overallTrend === 'declining' ? 'badge-red' : 'badge-blue'}`}>
              {analysis.overallTrend}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {analysis.strongPoints?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-mint-700 uppercase tracking-wider mb-2">Strengths</p>
                <ul className="space-y-1">
                  {analysis.strongPoints.map((p, i) => (
                    <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                      <span className="text-mint-500 mt-0.5">✓</span> {p}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {analysis.weakPoints?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-red-500 uppercase tracking-wider mb-2">Areas to improve</p>
                <ul className="space-y-1">
                  {analysis.weakPoints.map((p, i) => (
                    <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                      <span className="text-red-400 mt-0.5">→</span> {p}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {analysis.suggestions?.length > 0 && (
            <div className="mt-4 pt-4 border-t border-primary-100">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Suggestions</p>
              <ul className="space-y-1">
                {analysis.suggestions.map((s, i) => (
                  <li key={i} className="text-sm text-gray-600">• {s}</li>
                ))}
              </ul>
            </div>
          )}

          {analysis.nextContestGoal && (
            <div className="mt-3 p-3 bg-white rounded-xl">
              <p className="text-xs font-semibold text-gray-500 mb-1">Next contest goal</p>
              <p className="text-sm font-medium text-gray-900">{analysis.nextContestGoal}</p>
            </div>
          )}
        </div>
      )}

      {/* Rating chart */}
      {ratingChartData.length > 1 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Codeforces Rating Trend</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={ratingChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} hide />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="Rating" stroke="#8b5cf6" strokeWidth={2.5} dot={{ fill: '#8b5cf6', r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Platform filter */}
      <div className="flex gap-2">
        {['all', 'leetcode', 'codeforces'].map(p => (
          <button
            key={p}
            onClick={() => setPlatform(p)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${platform === p ? 'bg-primary-500 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
          >
            {p.charAt(0).toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>

      {/* Contest list */}
      {isLoading ? (
        <div className="flex justify-center h-32 items-center"><LoadingSpinner /></div>
      ) : !contests?.length ? (
        <EmptyState icon={Trophy} title="No contests found" description="Participate in contests and sync your profile." />
      ) : (
        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Contest</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider hidden sm:table-cell">Platform</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider hidden md:table-cell">Date</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Rank</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Rating Δ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {contests.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{c.contestName}</td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <span className={`badge ${c.platform === 'codeforces' ? 'badge-purple' : 'badge-blue'}`}>
                      {c.platform}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs hidden md:table-cell">
                    {new Date(c.contestDate).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900">
                    {c.rank ? `#${c.rank}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {c.ratingChange != null ? (
                      <span className={`flex items-center justify-end gap-1 font-semibold text-xs ${c.ratingChange > 0 ? 'text-mint-600' : c.ratingChange < 0 ? 'text-red-500' : 'text-gray-400'}`}>
                        {c.ratingChange > 0 ? <TrendingUp className="w-3 h-3" /> : c.ratingChange < 0 ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                        {c.ratingChange > 0 ? '+' : ''}{c.ratingChange}
                      </span>
                    ) : (
                      c.problemsSolved != null ? (
                        <span className="text-gray-400">{c.problemsSolved}/{c.totalProblems}</span>
                      ) : '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
