import { cn } from '@/lib/utils'
import { AlertCircle } from 'lucide-react'

interface EmptyProps {
  title?: string
  description?: string
  className?: string
}

export default function Empty({
  title = '暂无数据',
  description,
  className,
}: EmptyProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-12', className)}>
      <div className="w-16 h-16 mb-4 rounded-full bg-orange-50 flex items-center justify-center">
        <AlertCircle className="w-7 h-7 text-orange-300" />
      </div>
      <h3 className="text-lg font-semibold text-gray-700 mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-gray-500 text-center max-w-xs">{description}</p>
      )}
    </div>
  )
}
