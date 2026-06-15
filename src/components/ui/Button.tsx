import * as React from 'react'
import { cn } from '@/lib/utils'

type ButtonVariant = 'primary' | 'success' | 'warning' | 'danger' | 'ghost'
type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-white hover:bg-primary/90 shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30',
  success:
    'bg-success text-white hover:bg-success/90 shadow-lg shadow-success/25 hover:shadow-xl hover:shadow-success/30',
  warning:
    'bg-warning text-white hover:bg-warning/90 shadow-lg shadow-warning/25 hover:shadow-xl hover:shadow-warning/30',
  danger:
    'bg-danger text-white hover:bg-danger/90 shadow-lg shadow-danger/25 hover:shadow-xl hover:shadow-danger/30',
  ghost:
    'bg-transparent text-gray-700 hover:bg-orange-50 hover:text-primary',
}

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-sm rounded-xl gap-1.5',
  md: 'h-11 px-6 text-sm rounded-2xl gap-2',
  lg: 'h-14 px-8 text-base rounded-3xl gap-2.5',
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    return (
      <button
        className={cn(
          'inline-flex items-center justify-center font-display font-semibold',
          'transition-all duration-200 ease-out',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2',
          'disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = 'Button'

export { Button }
