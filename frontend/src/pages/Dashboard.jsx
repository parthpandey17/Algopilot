import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { profileApi } from '../services/api';
import { StatCard, EmptyState, LoadingSpinner, PageHeader } from '../components/ui';
import { Code2, Zap, Trophy, Target, RefreshCw, Settings, TrendingUp, AlertCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-white border border-gray-100 rounded-xl shadow-card p-3 text-xs">
        <p className="font-medium text-gray-700 mb-1">{label}</p>
        {payload.map(p => (
          <p key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => profileApi.getDashboard(),
    select: r => r.data,
  });

  const syncMutation = useMutation({
    mutationFn: () => profileApi.sync(),
    onSuccess: () => {
      toast.success('Profile synced!');
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => toast.error(err.message || 'Sync failed'),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Failed to load dashboard"
        description="Please try refreshing the page."
      />
    );
  }

  const { profile, progressChart, weakTopics, strongTopics, recentContests } = data;
  const hasProfile = profile?.leetcodeUsername || profile?.codeforcesUsername;

  if (!hasProfile) {
    return (
      <div>
        <PageHeader title="Dashboard" description="Welcome to AlgoPilot AI" />
        <div className="card text-center py-16">
          <div className="w-16 h-16 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Code2 className="w-8 h-8 text-primary-500" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Link your profiles to get started</h2>
          <p className="text-gray-500 mb-6">Connect your LeetCode and Codeforces accounts to unlock all features.</p>
          <Link to="/settings" className="btn-primary inline-flex items-center gap-2">
            <Settings className="w-4 h-4" /> Link profiles
          </Link>
        </div>
      </div>
    );
  }

  const chartData = (progressChart || []).slice(-14).map(s => ({
    date: new Date(s.date).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
    Easy: s.easy,
    Medium: s.medium,
    Hard: s.hard,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={profile?.lastSyncedAt ? `Last synced ${formatDistanceToNow(new Date(profile.lastSyncedAt), { addSuffix: true })}` : 'Sync your profile for latest stats'}
        action={
          <button
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <RefreshCw className={`w-4 h-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
            {syncMutation.isPending ? 'Syncing...' : 'Sync now'}
          </button>
        }
      />

      {/* LeetCode Stats */}
      {profile.leetcodeUsername && (
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">LeetCode — @{profile.leetcodeUsername}</p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Solved" value={profile.lcTotalSolved} icon={Code2} color="blue" subtitle="problems" />
            <StatCard title="Easy" value={profile.lcEasySolved} icon={Target} color="green" />
            <StatCard title="Medium" value={profile.lcMediumSolved} icon={Zap} color="orange" />
            <StatCard title="Hard" value={profile.lcHardSolved} icon={Trophy} color="red" />
          </div>
          {profile.lcContestRating && (
            <div className="mt-3">
              <StatCard title="Contest Rating" value={Math.round(profile.lcContestRating)} icon={Trophy} color="purple" subtitle={profile.lcTopPercentage ? `Top ${profile.lcTopPercentage.toFixed(1)}%` : ''} />
            </div>
          )}
        </div>
      )}

      {/* Codeforces Stats */}
      {profile.codeforcesUsername && (
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Codeforces — @{profile.codeforcesUsername}</p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Current Rating" value={profile.cfRating || '—'} icon={TrendingUp} color="purple" subtitle={profile.cfRank} />
            <StatCard title="Max Rating" value={profile.cfMaxRating || '—'} icon={Trophy} color="blue" subtitle={profile.cfMaxRank} />
            <StatCard title="Contests" value={profile.cfContestsCount} icon={Target} color="green" />
          </div>
        </div>
      )}

      {/* Progress Chart */}
      {chartData.length > 1 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Problem Progress</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="gradEasy" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradMed" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradHard" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="Easy" stroke="#22c55e" strokeWidth={2} fill="url(#gradEasy)" />
              <Area type="monotone" dataKey="Medium" stroke="#f97316" strokeWidth={2} fill="url(#gradMed)" />
              <Area type="monotone" dataKey="Hard" stroke="#ef4444" strokeWidth={2} fill="url(#gradHard)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Weak + Strong topics */}
      <div className="grid lg:grid-cols-2 gap-4">
        {weakTopics?.length > 0 && (
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Topics to improve</h3>
            <div className="space-y-2">
              {weakTopics.slice(0, 5).map((t, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700 capitalize">{t.topic || t}</span>
                  <span className="badge badge-red">{t.reason || 'Weak'}</span>
                </div>
              ))}
            </div>
            <Link to="/recommendations" className="text-xs text-primary-600 font-medium mt-3 inline-block hover:underline">
              View recommendations →
            </Link>
          </div>
        )}

        {strongTopics?.length > 0 && (
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Strong topics</h3>
            <div className="space-y-2">
              {strongTopics.slice(0, 5).map((t, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-sm text-gray-700 capitalize">{t.topic || t}</span>
                  <span className="badge badge-green">{t.count} solved</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Recent Contests */}
      {recentContests?.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Recent Contests</h3>
            <Link to="/contests" className="text-xs text-primary-600 font-medium hover:underline">View all →</Link>
          </div>
          <div className="space-y-2">
            {recentContests.slice(0, 4).map((c, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-900">{c.contestName}</p>
                  <p className="text-xs text-gray-400">{c.platform} · {new Date(c.contestDate).toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                  {c.rank && <p className="text-sm font-semibold text-gray-900">#{c.rank}</p>}
                  {c.ratingChange != null && (
                    <p className={`text-xs font-medium ${c.ratingChange >= 0 ? 'text-mint-600' : 'text-red-500'}`}>
                      {c.ratingChange >= 0 ? '+' : ''}{c.ratingChange}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { to: '/roadmap', label: 'Generate Roadmap', icon: '🗺️', color: 'bg-primary-50 text-primary-700 border-primary-100' },
          { to: '/coach', label: 'Ask AI Coach', icon: '🤖', color: 'bg-lavender-50 text-lavender-700 border-lavender-100' },
          { to: '/recommendations', label: 'Problem Picks', icon: '💡', color: 'bg-mint-50 text-mint-700 border-mint-100' },
        ].map(a => (
          <Link key={a.to} to={a.to} className={`card-hover flex items-center gap-3 border ${a.color}`}>
            <span className="text-2xl">{a.icon}</span>
            <span className="font-medium text-sm">{a.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
