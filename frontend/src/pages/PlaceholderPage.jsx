// Temporary placeholder for routes built in later Phase-9 stages.
export default function PlaceholderPage({ title, note }) {
  return (
    <div className="mx-auto max-w-lg py-16 text-center animate-fade-in">
      <h1 className="font-display text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted">{note ?? 'Coming in a later stage of the build.'}</p>
    </div>
  );
}
