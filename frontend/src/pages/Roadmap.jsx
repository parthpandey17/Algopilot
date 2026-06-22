import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { aiApi } from '../services/api';
import { PageHeader, LoadingSpinner, EmptyState } from '../components/ui';
import { Map, Plus, ChevronDown, ChevronRight, CheckCircle, ExternalLink, Loader } from 'lucide-react';
import toast from 'react-hot-toast';

const ROADMAP_TYPES = [
  { value: '30day', label: '30-Day Intensive', description: 'Fast-track your skills in 30 days', emoji: '🚀' },
  { value: '60day', label: '60-Day Mastery', description: 'Comprehensive 60-day plan', emoji: '📈' },
  { value: 'placement', label: 'Placement Prep', description: 'Get placement-ready for top companies', emoji: '🎯' },
  { value: 'competitive', label: 'Competitive CP', description: 'Reach your rating goals', emoji: '🏆' },
];

function RoadmapWeek({ week, weekIndex }) {
  const [open, setOpen] = useState(weekIndex === 0);

  return (
    <div className="border border-gray-100 rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 bg-gray-50/50 hover:bg-gray-50 text-left"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary-100 text-primary-700 rounded-xl flex items-center justify-center text-sm font-bold">
            {week.week}
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-sm">{week.theme}</p>
            <p className="text-xs text-gray-400">{week.goals?.length} goals · {week.milestone}</p>
          </div>
        </div>
        {open ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />}
      </button>

      {open && (
        <div className="p-4 space-y-4">
          {week.goals?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Goals</p>
              <ul className="space-y-1">
                {week.goals.map((g, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-3.5 h-3.5 text-mint-500 flex-shrink-0 mt-0.5" />
                    {g}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {week.topics?.map((topic, ti) => (
            <div key={ti} className="bg-gray-50 rounded-xl p-3">
              <div className="flex items-center justify-between mb-2">
                <p className="font-medium text-gray-900 text-sm">{topic.name}</p>
                <span className="text-xs text-gray-400">{topic.estimatedHours}h</span>
              </div>
              {topic.problems?.length > 0 && (
                <div className="space-y-1">
                  {topic.problems.map((p, pi) => (
                    <div key={pi} className="flex items-center gap-2">
                      <span className={`badge text-xs ${p.difficulty === 'easy' ? 'badge-green' : p.difficulty === 'medium' ? 'badge-orange' : 'badge-red'}`}>
                        {p.difficulty}
                      </span>
                      {p.url ? (
                        <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary-600 hover:underline flex items-center gap-1">
                          {p.name} <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      ) : (
                        <span className="text-xs text-gray-600">{p.name}</span>
                      )}
                      <span className="text-xs text-gray-400 ml-auto">{p.platform}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RoadmapCard({ roadmap, onClick, selected }) {
  const type = ROADMAP_TYPES.find(t => t.value === roadmap.type);
  return (
    <button
      onClick={onClick}
      className={`w-full text-left card transition-all duration-200 ${selected ? 'ring-2 ring-primary-400 shadow-glow' : 'hover:shadow-card-hover'}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-lg">{type?.emoji}</p>
          <p className="font-semibold text-gray-900 text-sm mt-1">{roadmap.title}</p>
          <p className="text-xs text-gray-400 mt-0.5">{new Date(roadmap.createdAt).toLocaleDateString()}</p>
        </div>
        <div className="text-right">
          <span className="badge badge-blue">{Math.round(roadmap.progress || 0)}%</span>
        </div>
      </div>
      {/* Progress bar */}
      <div className="mt-3 h-1 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full bg-primary-400 rounded-full" style={{ width: `${roadmap.progress || 0}%` }} />
      </div>
    </button>
  );
}

export default function Roadmap() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  const { data: roadmaps, isLoading } = useQuery({
    queryKey: ['roadmaps'],
    queryFn: () => aiApi.getRoadmaps(),
    select: r => r.data,
  });

  const createMutation = useMutation({
    mutationFn: (type) => aiApi.createRoadmap(type),
    onSuccess: (res) => {
      toast.success('Roadmap generated!');
      qc.invalidateQueries({ queryKey: ['roadmaps'] });
      setSelectedId(res.data.id);
      setShowCreate(false);
    },
    onError: (err) => toast.error(err.message || 'Generation failed'),
  });

  const selectedRoadmap = roadmaps?.find(r => r.id === selectedId) || roadmaps?.[0];
  const roadmapContent = selectedRoadmap?.content;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roadmaps"
        description="AI-personalized learning paths"
        action={
          <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2 text-sm">
            <Plus className="w-4 h-4" /> Generate new
          </button>
        }
      />

      {/* Create modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/20 z-50 flex items-center justify-center p-4" onClick={() => !createMutation.isPending && setShowCreate(false)}>
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-lg p-6" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Generate a roadmap</h2>
            <p className="text-sm text-gray-500 mb-6">Choose a type. AI will personalize it for your level.</p>

            {createMutation.isPending ? (
              <div className="flex flex-col items-center py-10 gap-4">
                <Loader className="w-8 h-8 text-primary-500 animate-spin" />
                <p className="text-gray-500 text-sm">Generating your personalized roadmap...</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {ROADMAP_TYPES.map(t => (
                  <button
                    key={t.value}
                    onClick={() => createMutation.mutate(t.value)}
                    className="card-hover text-left p-4 rounded-2xl"
                  >
                    <p className="text-2xl mb-2">{t.emoji}</p>
                    <p className="font-semibold text-gray-900 text-sm">{t.label}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{t.description}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center h-40"><LoadingSpinner size="lg" /></div>
      ) : roadmaps?.length === 0 ? (
        <EmptyState
          icon={Map}
          title="No roadmaps yet"
          description="Generate your first AI-personalized roadmap to get started."
          action={<button onClick={() => setShowCreate(true)} className="btn-primary text-sm">Generate roadmap</button>}
        />
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Sidebar list */}
          <div className="space-y-3">
            {roadmaps?.map(r => (
              <RoadmapCard
                key={r.id}
                roadmap={r}
                selected={r.id === (selectedRoadmap?.id)}
                onClick={() => setSelectedId(r.id)}
              />
            ))}
          </div>

          {/* Roadmap detail */}
          {selectedRoadmap && roadmapContent && (
            <div className="lg:col-span-2 space-y-4">
              <div className="card">
                <h2 className="text-xl font-bold text-gray-900">{roadmapContent.title}</h2>
                <p className="text-sm text-gray-500 mt-1">{roadmapContent.description}</p>
                {roadmapContent.expectedOutcome && (
                  <div className="mt-3 p-3 bg-mint-50 rounded-xl">
                    <p className="text-xs font-semibold text-mint-700 mb-1">Expected Outcome</p>
                    <p className="text-sm text-mint-800">{roadmapContent.expectedOutcome}</p>
                  </div>
                )}
              </div>

              {roadmapContent.weeks?.map((week, i) => (
                <RoadmapWeek key={i} week={week} weekIndex={i} />
              ))}

              {roadmapContent.tips?.length > 0 && (
                <div className="card">
                  <h3 className="font-semibold text-gray-900 mb-3">Tips for Success</h3>
                  <ul className="space-y-2">
                    {roadmapContent.tips.map((tip, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                        <span className="text-primary-500 font-bold flex-shrink-0">→</span> {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
