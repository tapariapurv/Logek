import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, fullWidth, className, children, disabled, ...props }, ref) => {
    const base = 'inline-flex items-center justify-center gap-2 font-semibold rounded-[100px] transition-all duration-200 cursor-pointer select-none active:scale-[0.96] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100';

    const variants = {
      primary: 'bg-accent text-[#0b0c10] font-semibold hover:bg-accent-hover shadow-btn',
      secondary: 'bg-bg-elevated text-ink border border-[rgba(244,245,247,0.13)] hover:border-[rgba(244,245,247,0.22)]',
      ghost: 'text-muted hover:text-ink hover:bg-[rgba(244,245,247,0.07)]',
      danger: 'bg-[rgba(248,113,113,0.1)] text-error border border-[rgba(248,113,113,0.2)] hover:bg-[rgba(248,113,113,0.18)]',
    };

    const sizes = {
      sm: 'px-4 py-2 text-xs',
      md: 'px-6 py-[11px] text-sm',
      lg: 'px-8 py-[13px] text-[15px]',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(base, variants[variant], sizes[size], fullWidth && 'w-full', className)}
        {...props}
      >
        {loading ? (
          <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="32" strokeDashoffset="12" />
          </svg>
        ) : null}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
