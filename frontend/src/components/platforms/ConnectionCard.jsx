import { Link } from 'react-router-dom';
import { Card, CardBody } from '../ui/Card.jsx';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import PlatformMark from './PlatformMark.jsx';
import SyncProgress from './SyncProgress.jsx';
import { useSyncStatus } from '../../lib/hooks/useSyncStatus.js';
import { useRefreshConnection, useDisconnect } from '../../lib/hooks/useConnections.js';

const STATUS = {
  connected: { tone: 'strong', label: 'connected' },
  syncing: { tone: 'brand', label: 'syncing' },
  error: { tone: 'weak', label: 'needs attention' },
  stale: { tone: 'stretch', label: 'stale' },
};

export default function ConnectionCard({ connection }) {
  const { platform, identifier, status, lastSyncedAt, lastError } = connection;
  const isSyncing = status === 'syncing';
  const sync = useSyncStatus(platform, isSyncing);
  const refresh = useRefreshConnection();
  const disconnect = useDisconnect();

  const meta = STATUS[status] ?? STATUS.stale;
  const syncedLabel = lastSyncedAt ? new Date(lastSyncedAt).toLocaleDateString() : '—';

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <PlatformMark platformKey={platform} name={platform === 'leetcode' ? 'LeetCode' : platform === 'codeforces' ? 'Codeforces' : platform} />
            <p className="tabular mt-2 text-xs text-muted">@{identifier}</p>
          </div>
          <Badge tone={meta.tone}>{meta.label}</Badge>
        </div>

        {isSyncing ? (
          <SyncProgress progress={sync.data?.progress} />
        ) : status === 'error' ? (
          <p className="text-xs text-weak">{lastError?.message || 'The last sync didn’t finish. Try again.'}</p>
        ) : (
          <p className="text-xs text-muted">Last synced {syncedLabel}</p>
        )}

        <div className="flex flex-wrap gap-2">
          {status === 'connected' && (
            <Link to={`/platforms/${platform}`} className="inline-flex h-8 items-center rounded-lg bg-brand px-3 text-sm font-semibold text-white hover:opacity-90">
              View analytics
            </Link>
          )}
          {status !== 'syncing' && (
            <Button variant="secondary" size="sm" loading={refresh.isPending} onClick={() => refresh.mutate(platform)}>
              {status === 'error' ? 'Retry sync' : 'Refresh'}
            </Button>
          )}
          <Button variant="ghost" size="sm" loading={disconnect.isPending} onClick={() => { if (confirm(`Disconnect ${platform}? This removes its analytics.`)) disconnect.mutate(platform); }}>
            Disconnect
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
