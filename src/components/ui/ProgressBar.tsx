import { cn } from '../../utils/cn';
import { motion } from 'framer-motion';

interface ProgressBarProps {
  value: number; // 0–100
  className?: string;
  color?: 'accent' | 'success' | 'warning' | 'error' | 'teal';
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  label?: string;
}

export function ProgressBar({
  value,
  className,
  color = 'accent',
  size = 'md',
  animated = true,
  label,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));

  const colors = {
    accent: 'bg-accent',
    success: 'bg-success',
    warning: 'bg-warning',
    error: 'bg-error',
    teal: 'bg-accent-teal',
  };

  const sizes = {
    sm: 'h-1',
    md: 'h-1.5',
    lg: 'h-2',
  };

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <div className="flex justify-between items-center mb-1.5">
          <span className="text-xs text-text-secondary">{label}</span>
          <span className="text-xs font-medium text-text-primary">{Math.round(clamped)}%</span>
        </div>
      )}
      <div className={cn('w-full bg-white/8 rounded-full overflow-hidden', sizes[size])}>
        <motion.div
          className={cn('h-full rounded-full', colors[color])}
          initial={animated ? { width: 0 } : false}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.6, ease: [0.34, 1.56, 0.64, 1] }}
        />
      </div>
    </div>
  );
}
