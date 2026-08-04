export default function Skeleton({ className = '' }) {
  return (
    <div className={`relative overflow-hidden rounded-md bg-subtle ${className}`}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-black/5 to-transparent" />
    </div>
  );
}
