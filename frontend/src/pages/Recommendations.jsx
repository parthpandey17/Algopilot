import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { aiApi } from '../services/api';
import { PageHeader, LoadingSpinner, EmptyState } from '../components/ui';
import { Lightbulb, ExternalLink, Check, SkipForward, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

const DIFFICULTY_COLORS = {
  easy: 'badge-green',
  medium: 'badge-orange',
  hard: 'badge-red',
};

export default function Recommendations() {
  const qc = useQueryClient();

  const { data: recs, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['recommendations'],
    queryFn: () => aiApi.getRecommendations(),
    select: r => r.data,
  });

  const markMutation = useMutation({
    mutationFn: ({ id, action }) => aiApi.markRecommendation(id, action),
    onSuccess: (_, { action }) => {
      toast.success(action === 'solved' ? 'Marked as solved!' : 'Skipped');
      qc.invalidateQueries({ queryKey: ['recommendations'] });
    },
    onError: () => toast.error('Update failed'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Problem Recommendations"
        description="AI-curated problems tailored to your weak areas"
        action={
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh picks
          </button>
        }
      />

      {isLoading || isFetching ? (
        <div className="flex items-center justify-center h-40"><LoadingSpinner size="lg" /></div>
      ) : !recs?.length ? (
        <EmptyState
          icon={Lightbulb}
          title="No recommendations yet"
          description="Link your profiles and sync to get personalized problem picks."
        />
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {recs.map(rec => (
            <div key={rec.id} className="card-hover group flex flex-col">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`badge ${DIFFICULTY_COLORS[rec.difficulty] || 'badge-blue'}`}>
                    {rec.difficulty}
                  </span>
                  <span className="badge badge-purple capitalize">{rec.topic}</span>
                  <span className="badge bg-gray-50 text-gray-500">{rec.platform}</span>
                </div>
                <span className={`text-xs font-semibold ${rec.priority >= 8 ? 'text-red-500' : rec.priority >= 5 ? 'text-orange-400' : 'text-gray-400'}`}>
                  P{rec.priority}
                </span>
              </div>

              <a
                href={rec.problemUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-gray-900 hover:text-primary-600 flex items-center gap-1 mb-2 group-hover:text-primary-500 transition-colors"
              >
                {rec.problemName}
                <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
              </a>

              <p className="text-xs text-gray-500 leading-relaxed mb-4 flex-1">{rec.reason}</p>

              <div className="flex gap-2 mt-auto">
                <button
                  onClick={() => markMutation.mutate({ id: rec.id, action: 'solved' })}
                  disabled={markMutation.isPending}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-mint-700 bg-mint-50 hover:bg-mint-100 rounded-xl transition-colors"
                >
                  <Check className="w-3.5 h-3.5" /> Solved
                </button>
                <button
                  onClick={() => markMutation.mutate({ id: rec.id, action: 'skip' })}
                  disabled={markMutation.isPending}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-gray-500 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <SkipForward className="w-3.5 h-3.5" /> Skip
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
