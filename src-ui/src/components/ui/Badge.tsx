import React from 'react';
import { cn } from '../../lib/utils';

export type BadgeVariant = 'safe' | 'warning' | 'risky' | 'score' | 'neutral';

export interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  safe: 'bg-safe/15 text-safe border-safe/30',
  warning: 'bg-warning/15 text-warning border-warning/30',
  risky: 'bg-risky/15 text-risky border-risky/30',
  score: 'bg-accent/15 text-accent border-accent/30',
  neutral: 'bg-surface-3 text-primary border-surface-3',
};

const Badge: React.FC<BadgeProps> = ({ variant = 'neutral', children, className }) => {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium',
        variantClasses[variant],
        className,
      )}
    >
      {children}
    </span>
  );
};

/** Helper to convert a risk badge string to a Badge variant. */
export function riskToVariant(risk: 'SAFE' | 'WARNING' | 'RISKY'): BadgeVariant {
  const map: Record<string, BadgeVariant> = { SAFE: 'safe', WARNING: 'warning', RISKY: 'risky' };
  return map[risk] ?? 'neutral';
}

export default Badge;
