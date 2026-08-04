// Labeled form control with inline error text. Errors state what to fix, in the app voice.
export default function Field({ label, id, error, children, hint }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p className="mt-1 text-xs text-weak">{error}</p>}
    </div>
  );
}
export function Input({ className = '', ...rest }) {
  return (
    <input
      className={`h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm outline-none placeholder:text-muted focus:border-brand ${className}`}
      {...rest}
    />
  );
}
