import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { profileApi } from '../services/api';
import { PageHeader, LoadingSpinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { Settings as SettingsIcon, RefreshCw, CheckCircle, User, Code2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Settings() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: () => profileApi.get(),
    select: r => r.data,
  });

  const [form, setForm] = useState({ leetcodeUsername: '', codeforcesUsername: '' });

  useEffect(() => {
    if (profile) {
      setForm({
        leetcodeUsername: profile.leetcodeUsername || '',
        codeforcesUsername: profile.codeforcesUsername || '',
      });
    }
  }, [profile]);

  const updateMutation = useMutation({
    mutationFn: (data) => profileApi.update(data),
    onSuccess: () => {
      toast.success('Profile updated!');
      qc.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (err) => toast.error(err.message || 'Update failed'),
  });

  const syncMutation = useMutation({
    mutationFn: () => profileApi.sync(),
    onSuccess: () => {
      toast.success('Profile synced successfully!');
      qc.invalidateQueries({ queryKey: ['profile'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => toast.error(err.message || 'Sync failed. Check your usernames.'),
  });

  const handleSave = (e) => {
    e.preventDefault();
    updateMutation.mutate(form);
  };

  if (isLoading) return <div className="flex justify-center h-32 items-center"><LoadingSpinner /></div>;

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader title="Settings" description="Manage your profile and coding accounts" />

      {/* Account info */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <User className="w-4 h-4 text-gray-400" />
          <h3 className="font-semibold text-gray-900">Account</h3>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-400 to-lavender-400 flex items-center justify-center text-white font-bold text-lg">
            {user?.avatar
              ? <img src={user.avatar} className="w-12 h-12 rounded-2xl" alt="" />
              : user?.name?.[0]?.toUpperCase()
            }
          </div>
          <div>
            <p className="font-semibold text-gray-900">{user?.name}</p>
            <p className="text-sm text-gray-400">{user?.email}</p>
          </div>
        </div>
      </div>

      {/* Coding profiles */}
      <div className="card">
        <div className="flex items-center gap-3 mb-1">
          <Code2 className="w-4 h-4 text-gray-400" />
          <h3 className="font-semibold text-gray-900">Coding Profiles</h3>
        </div>
        <p className="text-sm text-gray-400 mb-5">Link your accounts to enable AI analysis and personalization.</p>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              LeetCode Username
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">@</span>
              <input
                type="text"
                placeholder="your_leetcode_handle"
                className="input pl-7"
                value={form.leetcodeUsername}
                onChange={e => setForm(p => ({ ...p, leetcodeUsername: e.target.value }))}
              />
            </div>
            {profile?.leetcodeUsername && (
              <a
                href={`https://leetcode.com/${profile.leetcodeUsername}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary-500 mt-1 inline-flex items-center gap-1 hover:underline"
              >
                <CheckCircle className="w-3 h-3" /> Linked · View profile
              </a>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Codeforces Handle
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">@</span>
              <input
                type="text"
                placeholder="your_cf_handle"
                className="input pl-7"
                value={form.codeforcesUsername}
                onChange={e => setForm(p => ({ ...p, codeforcesUsername: e.target.value }))}
              />
            </div>
            {profile?.codeforcesUsername && (
              <a
                href={`https://codeforces.com/profile/${profile.codeforcesUsername}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary-500 mt-1 inline-flex items-center gap-1 hover:underline"
              >
                <CheckCircle className="w-3 h-3" /> Linked · View profile
              </a>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="btn-primary flex items-center gap-2 text-sm"
            >
              <SettingsIcon className="w-4 h-4" />
              {updateMutation.isPending ? 'Saving...' : 'Save profiles'}
            </button>

            <button
              type="button"
              onClick={() => syncMutation.mutate()}
              disabled={syncMutation.isPending || (!profile?.leetcodeUsername && !profile?.codeforcesUsername)}
              className="btn-secondary flex items-center gap-2 text-sm"
            >
              <RefreshCw className={`w-4 h-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
              {syncMutation.isPending ? 'Syncing...' : 'Sync now'}
            </button>
          </div>
        </form>

        {profile?.lastSyncedAt && (
          <p className="text-xs text-gray-400 mt-3">
            Last synced: {new Date(profile.lastSyncedAt).toLocaleString()}
          </p>
        )}
      </div>

      {/* Stats summary */}
      {profile && (profile.lcTotalSolved > 0 || profile.cfRating) && (
        <div className="card bg-gradient-to-br from-primary-50/50 to-lavender-50/30 border-primary-100">
          <h3 className="font-semibold text-gray-900 mb-3">Current Stats</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            {profile.lcTotalSolved > 0 && (
              <>
                <div>
                  <p className="text-xl font-bold text-gray-900">{profile.lcTotalSolved}</p>
                  <p className="text-xs text-gray-400">LC Solved</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-900">{profile.lcContestRating ? Math.round(profile.lcContestRating) : '—'}</p>
                  <p className="text-xs text-gray-400">LC Rating</p>
                </div>
              </>
            )}
            {profile.cfRating > 0 && (
              <>
                <div>
                  <p className="text-xl font-bold text-gray-900">{profile.cfRating}</p>
                  <p className="text-xs text-gray-400">CF Rating</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-900">{profile.cfMaxRating}</p>
                  <p className="text-xs text-gray-400">CF Max</p>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
