import { useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { usePlatforms } from '../lib/hooks/usePlatforms.js';
import { PlatformModeProvider } from '../context/PlatformMode.jsx';
import Tabs from '../components/ui/Tabs.jsx';
import PlatformMark from '../components/platforms/PlatformMark.jsx';
import Badge from '../components/ui/Badge.jsx';
import { leetcodeViews } from '../components/analytics/leetcode/index.jsx';
import { codeforcesViews } from '../components/analytics/codeforces/index.jsx';

const VIEWS = { leetcode: leetcodeViews, codeforces: codeforcesViews };
const NAMES = { leetcode: 'LeetCode', codeforces: 'Codeforces' };

// Tabs come from platform capabilities. Coaching is live-only (no demo AI endpoint).
function tabsFor(caps, mode) {
  const t = [{ value: 'overview', label: 'Overview' }, { value: 'topics', label: 'Topics' }, { value: 'weak', label: 'Weak areas' }];
  if (caps?.hasRatingSystem) t.splice(1, 0, { value: 'rating', label: 'Rating' });
  if (caps?.hasContests) t.push({ value: 'contests', label: 'Contests' });
  // AI features are live-only (they need the authenticated, analyzed profile).
  if (mode !== 'demo') {
    t.push({ value: 'coaching', label: 'Coaching' });
    t.push({ value: 'plan', label: 'Plan' });
    t.push({ value: 'mentor', label: 'Mentor' });
  }
  t.push({ value: 'history', label: 'History' });
  return t;
}

export default function PlatformPage({ mode = 'live' }) {
  const { platform } = useParams();
  const platforms = usePlatforms();
  const meta = (platforms.data ?? []).find((p) => p.key === platform);
  const caps = meta?.capabilities;
  const tabs = useMemo(() => tabsFor(caps, mode), [caps, mode]);
  const [tab, setTab] = useState('overview');

  const views = VIEWS[platform];
  const ActiveView = views?.[tab];
  const backTo = mode === 'demo' ? '/explore' : '/dashboard';

  return (
    <PlatformModeProvider mode={mode}>
      <div className="animate-fade-in">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <PlatformMark platformKey={platform} name={NAMES[platform] ?? platform} size="lg" />
            {mode === 'demo' && <Badge tone="neutral">demo</Badge>}
          </div>
          <Link to={backTo} className="text-sm text-muted hover:text-ink">← {mode === 'demo' ? 'All demos' : 'All platforms'}</Link>
        </div>

        <Tabs tabs={tabs} value={tab} onChange={setTab} className="mb-6" />

        {views && ActiveView ? (
          <ActiveView platform={platform} />
        ) : (
          <p className="py-10 text-sm text-muted">This section isn’t available for {NAMES[platform] ?? platform}.</p>
        )}
      </div>
    </PlatformModeProvider>
  );
}
