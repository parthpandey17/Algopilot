import StateBlock from './StateBlock.jsx';
import Button from '../ui/Button.jsx';
import { ApiError } from '../../lib/apiClient.js';

// Errors explain what happened + how to proceed, in the interface voice — no apologies.
export default function ErrorState({ error, onRetry }) {
  const isApi = error instanceof ApiError;
  const message = isApi ? error.message : 'The request didn’t go through. Check your connection and try again.';
  return (
    <StateBlock
      glyph="!"
      tone="error"
      title="Something didn’t load"
      message={message}
      action={onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Try again</Button>}
    />
  );
}
