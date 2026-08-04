const tones = {
  neutral: 'bg-subtle text-muted',
  brand: 'bg-brand-soft text-brand',
  strong: 'text-strong',
  stretch: 'text-stretch',
  weak: 'text-weak',
};
export default function Badge({ tone = 'neutral', className = '', children }) {
  const ring = ['strong', 'stretch', 'weak'].includes(tone) ? 'bg-subtle' : '';
  return (
    <span className={`tabular inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${tones[tone]} ${ring} ${className}`}>
      {children}
    </span>
  );
}
