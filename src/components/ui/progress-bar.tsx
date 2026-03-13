'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface ProgressBarProps {
  value: number;
  max?: number;
  className?: string;
  barClassName?: string;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'warning' | 'danger' | 'gold';
}

export function ProgressBar({
  value,
  max = 100,
  className,
  barClassName,
  showLabel = false,
  size = 'md',
  variant = 'default',
}: ProgressBarProps) {
  const pct = Math.min(Math.max((value / max) * 100, 0), 100);

  const sizeMap = { sm: 'h-1.5', md: 'h-2.5', lg: 'h-4' };
  const colorMap = {
    default: 'bg-emerald-500',
    warning: 'bg-warning',
    danger: 'bg-danger',
    gold: 'bg-gold-400',
  };

  return (
    <div className={cn('w-full', className)}>
      <div
        className={cn(
          'w-full rounded-full bg-emerald-950/50 overflow-hidden',
          sizeMap[size]
        )}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className={cn(
            'h-full rounded-full',
            colorMap[variant],
            barClassName
          )}
        />
      </div>
      {showLabel && (
        <span className="text-xs text-muted mt-1 block">{Math.round(pct)}%</span>
      )}
    </div>
  );
}
