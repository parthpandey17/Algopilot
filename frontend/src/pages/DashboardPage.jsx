import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useConnections } from '../lib/hooks/useConnections.js';
import QueryBoundary from '../components/states/QueryBoundary.jsx';
import EmptyState from '../components/states/EmptyState.jsx';
import ConnectionCard from '../components/platforms/ConnectionCard.jsx';
import AddPlatformModal from '../components/platforms/AddPlatformModal.jsx';
import Button from '../components/ui/Button.jsx';

// Authed home: the list of connected platforms + the add-platform flow. Each card polls
// its own sync while syncing and exposes view / refresh / disconnect.
export default function DashboardPage() {
  const { user } = useAuth();
  const connections = useConnections();
  const [adding, setAdding] = useState(false);
  const existingKeys = (connections.data ?? []).map((c) => c.platform);

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">Welcome{user?.name ? `, ${user.name}` : ''}</h1>
          <p className="mt-1 text-sm text-muted">Your connected platforms and analytics.</p>
        </div>
        <Button onClick={() => setAdding(true)}>Add platform</Button>
      </div>

      <QueryBoundary
        query={connections}
        isEmpty={(d) => !d || d.length === 0}
        empty={
          <EmptyState
            title="No platforms connected yet"
            message="Connect a LeetCode or Codeforces handle to start analyzing your profile."
            action={<Button onClick={() => setAdding(true)}>Add your first platform</Button>}
          />
        }
      >
        {(list) => (
          <div className="grid gap-4 sm:grid-cols-2">
            {list.map((c) => <ConnectionCard key={c.id ?? c.platform} connection={c} />)}
          </div>
        )}
      </QueryBoundary>

      <AddPlatformModal open={adding} onClose={() => setAdding(false)} existingKeys={existingKeys} />
    </div>
  );
}
