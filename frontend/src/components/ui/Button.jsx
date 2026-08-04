import Spinner from './Spinner.jsx';

const variants = {
  primary: 'bg-brand text-white hover:opacity-90',
  secondary: 'border border-line bg-panel text-ink hover:bg-subtle',
  ghost: 'text-muted hover:text-ink hover:bg-subtle',
  danger: 'bg-weak text-white hover:opacity-90',
};
const sizes = { sm: 'h-8 px-3 text-sm', md: 'h-10 px-4 text-sm', lg: 'h-11 px-5 text-[15px]' };

export default function Button({ variant = 'primary', size = 'md', loading = false, disabled, className = '', children, ...rest }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Spinner size={16} />}
      {children}
    </button>
  );
}
