import StateBlock from './StateBlock.jsx';
export default function EmptyState({ title = 'Nothing here yet', message = 'Connect a profile and run a sync to see analytics.', action }) {
  return <StateBlock glyph="∅" title={title} message={message} action={action} />;
}
