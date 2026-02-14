import React from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, id, ...rest }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label htmlFor={inputId} className="text-xs font-medium text-secondary">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'w-full rounded-md border border bg-surface-1 px-3 py-2 text-sm text-primary placeholder-muted',
            'focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/50',
            'transition-colors duration-150',
            error && 'border-risky focus:border-risky focus:ring-risky/50',
            className,
          )}
          {...rest}
        />
        {error && <p className="text-xs text-risky">{error}</p>}
      </div>
    );
  },
);

Input.displayName = 'Input';
export default Input;
