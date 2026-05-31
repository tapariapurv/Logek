import { type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'accent' | 'success' | 'warning' | 'error' | 'teal';
}

export function Badge({ variant = 'default', className, children, ...props }: BadgeProps) {
  const variants = {
    default: 'bg-[rgba(244,245,247,0.08)] text-muted',
    accent:  'bg-[rgba(185,242,74,0.12)] text-accent border border-[rgba(185,242,74,0.2)]',
    success: 'bg-[rgba(74,222,128,0.12)] text-success border border-[rgba(74,222,128,0.2)]',
    warning: 'bg-[rgba(251,191,36,0.12)] text-warning border border-[rgba(251,191,36,0.2)]',
    error:   'bg-[rgba(248,113,113,0.12)] text-error border border-[rgba(248,113,113,0.2)]',
    teal:    'bg-[rgba(74,222,128,0.12)] text-success border border-[rgba(74,222,128,0.2)]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-[3px] rounded-[100px] text-xs font-medium',
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
