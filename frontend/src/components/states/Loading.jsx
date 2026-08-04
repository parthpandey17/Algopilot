import Skeleton from '../ui/Skeleton.jsx';
// Content-shaped skeletons > a spinner: the layout doesn't jump when data arrives.
export default function Loading({ rows = 3 }) {
  return (
    <div className="animate-fade-in space-y-4" aria-busy="true" aria-live="polite">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20" />)}
      </div>
      <Skeleton className="h-52" />
      {Array.from({ length: rows }).map((_, i) => <Skeleton key={i} className="h-6 w-full" />)}
    </div>
  );
}
