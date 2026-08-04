import { useState } from 'react';
import Modal from '../ui/Modal.jsx';
import Button from '../ui/Button.jsx';
import Field, { Input } from '../ui/Field.jsx';
import PlatformMark from './PlatformMark.jsx';
import { usePlatforms } from '../../lib/hooks/usePlatforms.js';
import { useConnect } from '../../lib/hooks/useConnections.js';
import { ApiError } from '../../lib/apiClient.js';

// Two-step: pick a live platform, then enter the public handle. Connect returns 202 and
// the dashboard takes over showing sync progress.
export default function AddPlatformModal({ open, onClose, existingKeys = [] }) {
  const platforms = usePlatforms();
  const connect = useConnect();
  const [picked, setPicked] = useState(null);
  const [handle, setHandle] = useState('');
  const [error, setError] = useState(null);

  const reset = () => { setPicked(null); setHandle(''); setError(null); };
  const close = () => { reset(); onClose(); };

  const live = (platforms.data ?? []).filter((p) => p.status === 'live');

  async function submit(e) {
    e.preventDefault();
    setError(null);
    try {
      await connect.mutateAsync({ platform: picked.key, identifier: handle.trim() });
      close();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not connect. Check the handle and try again.');
    }
  }

  return (
    <Modal open={open} onClose={close} title={picked ? `Connect ${picked.displayName}` : 'Add a platform'}>
      {!picked ? (
        <div className="space-y-2">
          {platforms.isLoading && <p className="text-sm text-muted">Loading platforms…</p>}
          {(platforms.data ?? []).map((p) => {
            const already = existingKeys.includes(p.key);
            const disabled = p.status !== 'live' || already;
            return (
              <button
                key={p.key}
                disabled={disabled}
                onClick={() => setPicked(p)}
                className={`flex w-full items-center justify-between rounded-lg border border-line px-3 py-3 text-left transition-colors ${
                  disabled ? 'cursor-not-allowed opacity-60' : 'hover:bg-subtle'
                }`}
              >
                <PlatformMark platformKey={p.key} name={p.displayName} />
                <span className="tabular text-[11px] text-muted">
                  {already ? 'connected' : p.status === 'live' ? 'connect →' : 'coming soon'}
                </span>
              </button>
            );
          })}
          {!platforms.isLoading && live.length === 0 && <p className="text-sm text-muted">No platforms available yet.</p>}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="flex items-center gap-2 rounded-lg bg-subtle px-3 py-2">
            <PlatformMark platformKey={picked.key} name={picked.displayName} />
          </div>
          <Field label="Public username / handle" id="handle" hint="We only use public profile data — no passwords.">
            <Input id="handle" value={handle} onChange={(e) => setHandle(e.target.value)} placeholder={picked.key === 'codeforces' ? 'e.g. tourist' : 'e.g. lee215'} autoFocus required />
          </Field>
          {error && <p className="text-sm text-weak" role="alert">{error}</p>}
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={reset}>Back</Button>
            <Button type="submit" className="flex-1" loading={connect.isPending} disabled={!handle.trim()}>Connect</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
