import * as React from 'react'
import { cn } from '@/lib/utils'

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'pending'

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

const variantStyles: Record<BadgeVariant, string> = {
  success:
    'bg-success/10 text-success border-success/20',
  warning:
    'bg-warning/10 text-warning border-warning/20',
  danger:
    'bg-danger/10 text-danger border-danger/20',
  info:
    'bg-info/10 text-info border-info/20',
  pending:
    'bg-amber-50 text-amber-600 border-amber-200',
}

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'info', ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center gap-1.5 px-3 py-1',
          'text-xs font-semibold font-display rounded-full border',
          'transition-colors duration-200',
          variantStyles[variant],
          className
        )}
        {...props}
      />
    )
  }
)
Badge.displayName = 'Badge'

export { Badge }
