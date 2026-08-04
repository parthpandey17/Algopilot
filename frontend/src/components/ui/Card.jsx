export function Card({ className = '', children, ...rest }) {
  return <div className={`rounded-xl2 border border-line bg-panel shadow-card ${className}`} {...rest}>{children}</div>;
}
export function CardHeader({ title, subtitle, right, className = '' }) {
  return (
    <div className={`flex items-start justify-between gap-3 border-b border-line px-5 py-4 ${className}`}>
      <div>
        <h3 className="font-display text-sm font-semibold tracking-tight">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}
export function CardBody({ className = '', children }) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}
export default Card;
