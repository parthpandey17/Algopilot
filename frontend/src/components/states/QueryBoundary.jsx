import Loading from './Loading.jsx';
import ErrorState from './ErrorState.jsx';
import EmptyState from './EmptyState.jsx';
import InsufficientData from './InsufficientData.jsx';

// One place that maps a TanStack Query result to the 5 UI states, so every data view
// handles loading/error/empty/insufficient consistently and only renders content on
// success. `isEmpty` / `isInsufficient` are optional predicates over the data.
export default function QueryBoundary({ query, isEmpty, isInsufficient, loadingRows, empty, children }) {
  if (query.isLoading || query.isPending) return <Loading rows={loadingRows} />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  const data = query.data;
  if (isEmpty?.(data)) return empty ?? <EmptyState />;
  if (isInsufficient?.(data)) return <InsufficientData />;
  return children(data);
}
