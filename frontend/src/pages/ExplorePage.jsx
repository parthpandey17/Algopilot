import { Link } from 'react-router-dom';
import { usePlatforms } from '../lib/hooks/usePlatforms.js';
import { Card, CardBody } from '../components/ui/Card.jsx';
import PlatformMark from '../components/platforms/PlatformMark.jsx';

// Public guest landing. Explore a fully-worked demo profile per platform — same views as
// the real thing, powered by the backend's demo data source. No account needed.
export default function ExplorePage() {
  const platforms = usePlatforms();
  const live = (platforms.data ?? []).filter((p) => p.status === 'live');
  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold">Explore the demo</h1>
        <p className="mt-1 text-sm text-muted">See exactly what you’ll get — a full analysis of a sample profile. No sign-in needed.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {live.map((p) => (
          <Link key={p.key} to={`/explore/${p.key}`} className="group">
            <Card className="transition-colors group-hover:border-brand">
              <CardBody className="flex items-center justify-between">
                <PlatformMark platformKey={p.key} name={p.displayName} size="lg" />
                <span className="text-sm font-medium text-brand">Open demo →</span>
              </CardBody>
            </Card>
          </Link>
        ))}
        {live.length === 0 && <p className="text-sm text-muted">No demo platforms available.</p>}
      </div>
      <p className="mt-6 text-sm text-muted">
        Ready to analyze your own? <Link to="/register" className="font-medium text-brand">Create an account</Link>.
      </p>
    </div>
  );
}
